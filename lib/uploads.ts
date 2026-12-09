import 'server-only';
import path from 'path';
import AdmZip from 'adm-zip';
import { getSupabase } from './supabase';

// Storage bucket name (must match what was created in Supabase dashboard)
const STORAGE_BUCKET = 'Prototypes';

// Allowed file extensions for prototype uploads
const ALLOWED_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.svg',
  '.webp',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.eot',
  '.mp4',
  '.webm',
  '.mp3',
  '.wav',
  '.ogg',
]);

// MIME types for common file extensions
const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.htm': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

// Maximum file size (50MB)
const MAX_FILE_SIZE = 50 * 1024 * 1024;
// A ZIP can expand far beyond its own size; cap what we unpack so one upload
// cannot exhaust the function's memory.
const MAX_UNPACKED_SIZE = 300 * 1024 * 1024;
const MAX_FILE_COUNT = 5000;

/**
 * Get MIME type for a file
 */
function getMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

/**
 * Validate file extension
 */
function isAllowedFile(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  // Allow files without extensions (might be directories)
  if (!ext) return true;
  return ALLOWED_EXTENSIONS.has(ext);
}

/**
 * Sanitize path to prevent directory traversal
 */
function sanitizePath(filePath: string): string {
  // Normalise separators, then rebuild the path from its safe segments only.
  // Segments with "%", "?", "#" or control characters are refused outright: the
  // storage client puts the path into a URL as plain text, so "%2e%2e" would be
  // read as ".." and could write outside this version's folder.
  const segments = filePath.replace(/\\/g, '/').split('/');
  const safe: string[] = [];
  for (const segment of segments) {
    if (!segment || segment === '.' || segment === '..') continue;
    if (/[%?#\u0000-\u001f\u007f]/.test(segment)) return '';
    safe.push(segment);
  }
  return safe.join('/');
}

/** Encode each path segment so a file name cannot change the storage request URL */
function encodeStoragePath(storagePath: string): string {
  return storagePath.split('/').map(encodeURIComponent).join('/');
}

/**
 * Get the proxy URL for a file (serves from same origin to enable script injection)
 */
function getProxyUrl(storagePath: string): string {
  return `/api/prototypes/${storagePath}`;
}

/**
 * Extract a ZIP buffer and upload to Supabase Storage
 */
export async function extractPrototype(
  zipBuffer: Buffer,
  projectId: string,
  versionId: string
): Promise<{ url: string; fileCount: number }> {
  const supabase = getSupabase();
  const basePath = `${projectId}/${versionId}`;

  let fileCount = 0;
  let entryHtmlFile: string | null = null;
  const htmlFiles: string[] = [];
  const uploadedFiles: string[] = [];

  validateFileSize(zipBuffer.length);

  try {
    const zip = new AdmZip(zipBuffer);
    const entries = zip.getEntries();

    if (entries.length > MAX_FILE_COUNT) {
      throw new Error(`The ZIP holds ${entries.length} files. PinUp accepts up to ${MAX_FILE_COUNT}.`);
    }
    const unpackedSize = entries.reduce((total, entry) => total + (entry.header.size || 0), 0);
    if (unpackedSize > MAX_UNPACKED_SIZE) {
      throw new Error(`The ZIP unpacks to more than ${MAX_UNPACKED_SIZE / 1024 / 1024}MB. Remove large media and try again.`);
    }

    // Process all entries
    for (const entry of entries) {
      const entryPath = sanitizePath(entry.entryName);

      // Skip empty paths, directories, macOS metadata, or disallowed files
      if (
        !entryPath ||
        entry.isDirectory ||
        entryPath.startsWith('__MACOSX/') ||
        entryPath.split('/').some(part => part.startsWith('._')) ||
        path.basename(entryPath) === '.DS_Store' ||
        !isAllowedFile(entryPath)
      ) {
        continue;
      }

      // Track HTML files for entry point detection
      const ext = path.extname(entryPath).toLowerCase();
      if (ext === '.html' || ext === '.htm') {
        if (entryPath === 'index.html' || entryPath.endsWith('/index.html')) {
          entryHtmlFile = entryPath;
        }
        htmlFiles.push(entryPath);
      }

      // Get file data and upload to Supabase Storage
      const data = entry.getData();
      const storagePath = `${basePath}/${entryPath}`;
      const mimeType = getMimeType(entryPath);

      const { error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(encodeStoragePath(storagePath), data, {
          contentType: mimeType,
          upsert: true,
        });

      if (error) {
        console.error(`Failed to upload ${storagePath}:`, error);
        throw new Error(`Failed to upload file: ${entryPath} (${error.message})`);
      }

      uploadedFiles.push(storagePath);
      fileCount++;
    }

    // If no index.html, use the shallowest HTML file as entry point
    if (!entryHtmlFile && htmlFiles.length > 0) {
      entryHtmlFile = htmlFiles.sort(
        (a, b) => a.split('/').length - b.split('/').length
      )[0];
    }

    // Verify we have at least one HTML file
    if (!entryHtmlFile) {
      await deleteVersionFiles(projectId, versionId);
      throw new Error('ZIP must contain at least one HTML file');
    }

    // Get the proxy URL for the entry HTML file
    const indexPath = `${basePath}/${entryHtmlFile}`;
    const proxyUrl = getProxyUrl(indexPath);

    return {
      url: proxyUrl,
      fileCount,
    };
  } catch (error) {
    // Clean up on error (if any files were uploaded)
    if (uploadedFiles.length > 0) {
      try {
        await deleteVersionFiles(projectId, versionId);
      } catch {
        // Ignore cleanup errors
      }
    }
    throw error;
  }
}

/**
 * Recursively list all files in a storage path
 */
async function listAllFiles(
  basePath: string,
  supabase: ReturnType<typeof getSupabase>
): Promise<string[]> {
  const allFiles: string[] = [];

  const { data: items, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list(basePath, { limit: 1000 });

  if (error || !items) {
    return allFiles;
  }

  for (const item of items) {
    const itemPath = basePath ? `${basePath}/${item.name}` : item.name;
    
    if (item.id === null) {
      // It's a folder - recurse into it
      const nestedFiles = await listAllFiles(itemPath, supabase);
      allFiles.push(...nestedFiles);
    } else {
      // It's a file
      allFiles.push(itemPath);
    }
  }

  return allFiles;
}

/**
 * Delete a version's files from Supabase Storage
 */
export async function deleteVersionFiles(
  projectId: string,
  versionId: string
): Promise<void> {
  const supabase = getSupabase();
  const basePath = `${projectId}/${versionId}`;

  // List all files recursively
  const allFiles = await listAllFiles(basePath, supabase);

  if (allFiles.length === 0) {
    return;
  }

  // Delete all files (Supabase allows batch delete up to 1000 files)
  const { error: deleteError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove(allFiles);

  if (deleteError) {
    console.error('Failed to delete files:', deleteError);
  }
}

/**
 * Delete all files for a project from Supabase Storage
 */
export async function deleteProjectFiles(projectId: string): Promise<void> {
  const supabase = getSupabase();

  // List all files recursively under the project folder
  const allFiles = await listAllFiles(projectId, supabase);

  if (allFiles.length === 0) {
    return;
  }

  // Delete all files (Supabase allows batch delete up to 1000 files)
  const { error: deleteError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove(allFiles);

  if (deleteError) {
    console.error('Failed to delete project files:', deleteError);
  }
}

/**
 * Validate upload file size
 */
export function validateFileSize(size: number): void {
  if (size > MAX_FILE_SIZE) {
    throw new Error(
      `File size exceeds maximum allowed size of ${MAX_FILE_SIZE / 1024 / 1024}MB`
    );
  }
}

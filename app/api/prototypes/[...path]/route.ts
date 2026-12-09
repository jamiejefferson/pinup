import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

const STORAGE_BUCKET = 'Prototypes';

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

function getMimeType(filename: string): string {
  const ext = filename.toLowerCase().match(/\.[^.]+$/)?.[0] || '';
  return MIME_TYPES[ext] || 'application/octet-stream';
}

// Storage layout is <projectId>/<versionId>/<file path>. Anything else is refused.
const PROJECT_SEGMENT = /^[a-z0-9-]+$/;
const VERSION_SEGMENT = /^v\d+$/;
// File and folder names inside a prototype build. Blocks traversal ("." and ".."),
// percent signs (which the storage client would decode again into "../"),
// query and fragment characters, backslashes and control characters.
const UNSAFE_SEGMENT = /[%?#\\\u0000-\u001f\u007f]/;

function isSafePath(segments: string[]): boolean {
  if (segments.length < 3) return false;
  const [projectId, versionId, ...fileSegments] = segments;
  if (!PROJECT_SEGMENT.test(projectId) || !VERSION_SEGMENT.test(versionId)) return false;
  return fileSegments.every(
    (segment) =>
      segment.length > 0 &&
      segment.length <= 255 &&
      segment !== '.' &&
      segment !== '..' &&
      !UNSAFE_SEGMENT.test(segment)
  );
}

function notFound() {
  return NextResponse.json(
    { error: 'File not found' },
    { status: 404, headers: { 'X-Content-Type-Options': 'nosniff' } }
  );
}

/**
 * GET /api/prototypes/[projectId]/[versionId]/[...filepath]
 * Proxies prototype files from Supabase Storage to maintain same-origin
 * This allows script injection for comment dots and click detection
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: pathSegments } = await params;

    // The storage client builds its request URL from this path as plain text, and
    // the URL parser then resolves "%2e%2e" as "..". An unchecked path could climb
    // out of the bucket and reach the database with the service role key.
    if (!pathSegments || !isSafePath(pathSegments)) {
      return notFound();
    }

    // Encode each segment so nothing in a file name can change the request URL
    const storagePath = pathSegments.map(encodeURIComponent).join('/');

    const supabase = getSupabase();

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(storagePath);

    if (error) {
      console.error(`Failed to fetch prototype file [${pathSegments.join('/')}]:`, error.message);
      return notFound();
    }

    const arrayBuffer = await data.arrayBuffer();
    const filename = pathSegments[pathSegments.length - 1];
    const contentType = getMimeType(filename);

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Error proxying prototype file:', error);
    return NextResponse.json(
      { error: 'Failed to fetch file' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/**
 * POST /api/admin/upload - Generate a signed upload URL for direct browser upload
 * Accepts JSON with:
 * - filename: Original filename (used for temp path)
 */
export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { filename } = await request.json();
    if (!filename || typeof filename !== 'string') {
      return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
    }

    // Keep only a plain base name; anything with a path or odd characters becomes upload.zip
    const baseName = filename.split(/[\\/]/).pop() || '';
    const safeName = /^[A-Za-z0-9._-]{1,200}\.zip$/i.test(baseName) && !baseName.includes('..')
      ? baseName
      : 'upload.zip';
    const tempPath = `temp-uploads/${crypto.randomUUID()}/${safeName}`;
    const supabase = getSupabase();

    const { data, error } = await supabase.storage
      .from('Prototypes')
      .createSignedUploadUrl(tempPath);

    if (error) {
      console.error('Failed to create signed upload URL:', error);
      return NextResponse.json(
        { error: 'Failed to create upload URL' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      signedUrl: data.signedUrl,
      token: data.token,
      path: data.path,
    });
  } catch (error) {
    console.error('Upload URL error:', error);
    return NextResponse.json(
      { error: 'Failed to create upload URL' },
      { status: 500 }
    );
  }
}

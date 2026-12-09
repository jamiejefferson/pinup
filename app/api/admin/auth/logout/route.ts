import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_AUTH_COOKIE_NAME } from '@/types';
import { getAdminSession } from '@/lib/auth';
import { logAdminActivity } from '@/lib/admins';

export async function POST(request: Request) {
  // A plain HTML form post (the header's Sign out button) expects a page, not JSON.
  const wantsPage = (request.headers.get('accept') || '').includes('text/html');

  try {
    const session = await getAdminSession();
    if (session) {
      await logAdminActivity(session.adminId, 'logout');
    }
  } catch (error) {
    // Logging must not stop the sign-out.
    console.error('Admin logout logging error:', error);
  }

  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_AUTH_COOKIE_NAME);

  if (wantsPage) {
    return NextResponse.redirect(new URL('/admin/login', request.url), 303);
  }
  return NextResponse.json({ success: true });
}

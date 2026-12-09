import { cookies } from 'next/headers';
import {
  AuthSession,
  AdminSession,
  AUTH_COOKIE_NAME,
  ADMIN_AUTH_COOKIE_NAME,
  SESSION_DURATION_MS,
  UserType,
} from '@/types';
import { getProject } from '@/lib/projects';
import {
  getAdminByEmail,
  verifyPassword,
  updateAdminLastLogin,
  logAdminActivity,
} from '@/lib/admins';
import { signSessionToken, verifySessionToken } from '@/lib/session-token';

/**
 * Compare two strings in constant time, so response timing does not leak how
 * much of a guessed password was right.
 */
function safeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Validate a password for a project's client link.
 * The shared PINUP_ADMIN_PASSWORD still signs in as admin so nobody loses access;
 * it opens every project, so retire it once everyone uses /admin/login.
 */
export async function validatePassword(
  projectId: string,
  password: string
): Promise<UserType | null> {
  const sharedAdminPassword = process.env.PINUP_ADMIN_PASSWORD;
  if (sharedAdminPassword && safeEqual(password, sharedAdminPassword)) {
    return 'admin';
  }

  const project = await getProject(projectId);
  if (project && safeEqual(password, project.clientPassword)) {
    return 'client';
  }
  return null;
}

/**
 * Create an auth session
 */
export function createSession(
  projectId: string,
  userName: string,
  userType: UserType
): AuthSession {
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();
  return {
    projectId,
    userName,
    userType,
    expiresAt,
  };
}

/**
 * Sign session for cookie storage
 */
export async function encodeSession(session: AuthSession): Promise<string> {
  return signSessionToken('client', session);
}

/**
 * Verify and read a session cookie. Returns null if the signature is invalid.
 */
export async function decodeSession(encoded: string): Promise<AuthSession | null> {
  return verifySessionToken<AuthSession>('client', encoded);
}

/**
 * Check if session is expired
 */
export function isSessionExpired(session: AuthSession): boolean {
  return new Date(session.expiresAt) < new Date();
}

/**
 * Get the current session from cookies (for use in Server Components/Route Handlers)
 */
export async function getSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(AUTH_COOKIE_NAME);
  
  if (!sessionCookie?.value) {
    return null;
  }

  const session = await decodeSession(sessionCookie.value);
  if (!session || isSessionExpired(session)) {
    return null;
  }

  return session;
}

/**
 * Get session for a specific project
 * Returns null if no session or session is for a different project
 * Also checks for admin sessions - admins can view projects they own (or all for super admins)
 */
export async function getProjectSession(projectId: string): Promise<AuthSession | null> {
  // Check for admin session first - admins always get admin features
  const adminSession = await getAdminSession();
  if (adminSession) {
    // Import dynamically to avoid circular dependency
    const { getProjectById } = await import('@/lib/projects-db');
    const project = await getProjectById(projectId);

    if (project) {
      // Super admins can view any project
      // Regular admins can view their own projects
      if (adminSession.isSuperAdmin || project.ownerId === adminSession.adminId) {
        // Create a synthetic session for the admin
        return {
          projectId,
          userName: adminSession.name,
          userType: 'admin',
          expiresAt: adminSession.expiresAt,
        };
      }
    }
  }

  // Fall back to regular client session
  const session = await getSession();
  if (session && session.projectId === projectId) {
    return session;
  }

  return null;
}

/**
 * Check if user can delete a comment
 * Admin can delete any, client can only delete their own
 */
export function canDeleteComment(
  session: AuthSession,
  commentAuthorName: string
): boolean {
  if (session.userType === 'admin') {
    return true;
  }
  return session.userName === commentAuthorName;
}

// ============================================
// ADMIN AUTHENTICATION
// ============================================

/**
 * Authenticate an admin by email and password
 * Returns the admin data if valid, null if invalid
 */
export async function authenticateAdmin(
  email: string,
  password: string
): Promise<{ id: string; email: string; name: string; isSuperAdmin: boolean } | null> {
  const admin = await getAdminByEmail(email);

  if (!admin) {
    return null;
  }

  if (!admin.isActive) {
    return null;
  }

  const isValid = await verifyPassword(password, admin.passwordHash);
  if (!isValid) {
    return null;
  }

  // Update last login time
  await updateAdminLastLogin(admin.id);

  // Log the login
  await logAdminActivity(admin.id, 'login');

  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    isSuperAdmin: admin.isSuperAdmin,
  };
}

/**
 * Create an admin session
 */
export function createAdminSession(admin: {
  id: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
}): AdminSession {
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();
  return {
    adminId: admin.id,
    email: admin.email,
    name: admin.name,
    isSuperAdmin: admin.isSuperAdmin,
    expiresAt,
  };
}

/**
 * Sign admin session for cookie storage
 */
export async function encodeAdminSession(session: AdminSession): Promise<string> {
  return signSessionToken('admin', session);
}

/**
 * Verify and read an admin session cookie. Returns null if the signature is invalid.
 */
export async function decodeAdminSession(encoded: string): Promise<AdminSession | null> {
  return verifySessionToken<AdminSession>('admin', encoded);
}

/**
 * Check if admin session is expired
 */
export function isAdminSessionExpired(session: AdminSession): boolean {
  return new Date(session.expiresAt) < new Date();
}

/**
 * Get the current admin session from cookies
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(ADMIN_AUTH_COOKIE_NAME);

  if (!sessionCookie?.value) {
    return null;
  }

  const session = await decodeAdminSession(sessionCookie.value);
  if (!session || isAdminSessionExpired(session)) {
    return null;
  }

  return session;
}

/**
 * Check if the current admin session is for a super admin
 */
export async function isSuperAdmin(): Promise<boolean> {
  const session = await getAdminSession();
  return session?.isSuperAdmin ?? false;
}

/**
 * Require admin session - throws if not authenticated
 */
export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error('Admin authentication required');
  }
  return session;
}

/**
 * Require super admin session - throws if not super admin
 */
export async function requireSuperAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error('Admin authentication required');
  }
  if (!session.isSuperAdmin) {
    throw new Error('Super admin access required');
  }
  return session;
}

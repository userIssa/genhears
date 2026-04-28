import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import type { UserRole } from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET!;

export interface TokenPayload {
  userId: string;
  username: string;
  role: UserRole;
  business?: string;
  location?: string;
  name: string;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

export function getTokenFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) return authHeader.slice(7);
  const cookie = req.cookies.get('admin_token');
  return cookie?.value ?? null;
}

export function requireAuth(req: NextRequest): TokenPayload | null {
  const token = getTokenFromRequest(req);
  if (!token) return null;
  return verifyToken(token);
}

export function requireRole(req: NextRequest, ...roles: UserRole[]): TokenPayload | null {
  const payload = requireAuth(req);
  if (!payload) return null;
  if (!roles.includes(payload.role)) return null;
  return payload;
}

// Build a MongoDB filter scope based on user role
export function buildScope(user: TokenPayload): {
  business?: string;
  location?: string;
} {
  if (user.role === 'superadmin' || user.role === 'admin') return {};
  if (user.role === 'business_head') return { business: user.business };
  if (user.role === 'branch_manager') return { business: user.business, location: user.location };
  return {};
}

export function canManageUsers(role: UserRole): boolean {
  return role === 'superadmin';
}

export function canManageLocations(role: UserRole): boolean {
  return role === 'superadmin';
}

export function canUpdateComplaints(role: UserRole): boolean {
  return ['superadmin', 'admin', 'business_head', 'branch_manager'].includes(role);
}

import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const JWT_SECRET = process.env.JWT_SECRET || "erp-system-secret-key-38d9f1bc8c91a72d1f86";
const COOKIE_NAME = "erp_session";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string; // "SUPER_ADMIN", "ADMIN", "ACCOUNTANT", "EMPLOYEE"
  status: string;
}

export function signJWT(payload: SessionUser): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "1d" });
}

export function verifyJWT(token: string): SessionUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionUser;
  } catch (error) {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return verifyJWT(token);
  } catch (e) {
    return null;
  }
}

export async function loginSession(user: SessionUser) {
  const token = signJWT(user);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 60 * 60 * 24, // 1 day in seconds
    path: "/",
  });
}

export async function logoutSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

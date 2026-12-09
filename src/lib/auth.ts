import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { STORAGE_DIR } from "./store";

// Signing key for cookies: SESSION_SECRET if set, otherwise generated once and kept in storage/.secret
let cachedSecret: string | null = null;
function secret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (cachedSecret) return cachedSecret;
  const file = path.join(STORAGE_DIR, ".secret");
  try {
    cachedSecret = fs.readFileSync(file, "utf8").trim();
  } catch {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
    cachedSecret = randomBytes(32).toString("hex");
    fs.writeFileSync(file, cachedSecret, { mode: 0o600 });
  }
  return cachedSecret;
}

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("hex");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------- Admin (upload page) ---------- */

export const ADMIN_COOKIE = "zpz_admin";
const ADMIN_DAYS = 7;

export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

export function checkAdminPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  // Compare hashes so the check takes the same time whatever the length.
  return Boolean(expected) && safeEqual(sign(`pw:${input}`), sign(`pw:${expected}`));
}

export function createAdminToken() {
  const expires = Date.now() + ADMIN_DAYS * 86_400_000;
  return `${expires}.${sign(`admin:${expires}`)}`;
}

function validAdminToken(token?: string) {
  if (!token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  return safeEqual(signature, sign(`admin:${expires}`));
}

export async function isAdmin() {
  return validAdminToken((await cookies()).get(ADMIN_COOKIE)?.value);
}

export async function requireAdmin(): Promise<NextResponse | null> {
  return (await isAdmin()) ? null : NextResponse.json({ error: "Please log in again." }, { status: 401 });
}

/* ---------- Gallery passwords ---------- */

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  return safeEqual(scryptSync(password, salt, 32).toString("hex"), hash);
}

export const galleryCookieName = (slug: string) => `zpz_g_${slug}`;
export const GALLERY_DAYS = 30;

// Tied to the password hash, so changing the password signs everyone out.
export const createGalleryToken = (slug: string, passwordHash: string) =>
  sign(`gallery:${slug}:${passwordHash}`);

export async function hasGalleryAccess(slug: string, passwordHash?: string) {
  if (!passwordHash) return true;
  if (await isAdmin()) return true;
  const token = (await cookies()).get(galleryCookieName(slug))?.value;
  return Boolean(token) && safeEqual(token as string, createGalleryToken(slug, passwordHash));
}

export function cookieOptions(req: Request, days: number) {
  const secure =
    new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  return { httpOnly: true, sameSite: "lax" as const, secure, path: "/", maxAge: days * 86_400 };
}

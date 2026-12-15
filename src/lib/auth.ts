import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { verifyPassword } from "./password";

/**
 * Autenticação da administradora — tudo no servidor.
 * - A senha é comparada com ADMIN_PASSWORD_HASH (hash scrypt, nunca a senha em texto).
 * - Em caso de sucesso, gravamos um cookie HttpOnly assinado (JWT HS256) com ADMIN_SESSION_SECRET.
 * - Toda operação de escrita chama requireAdmin() antes de tocar no banco.
 */

const COOKIE = "rp_admin";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 dias

function secretKey(): Uint8Array {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("ADMIN_SESSION_SECRET ausente ou curto demais (mínimo 32 caracteres).");
  return new TextEncoder().encode(s);
}

export function isAuthConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD_HASH && (process.env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32);
}

// Limite simples de tentativas por instância do servidor (proteção contra força bruta).
const attempts = new Map<string, { count: number; until: number }>();

export async function checkPassword(password: string, clientKey: string): Promise<"ok" | "invalid" | "blocked" | "unconfigured"> {
  if (!isAuthConfigured()) return "unconfigured";
  const now = Date.now();
  const entry = attempts.get(clientKey);
  if (entry && entry.count >= 5 && entry.until > now) return "blocked";

  const ok = await verifyPassword(password, process.env.ADMIN_PASSWORD_HASH as string);
  if (ok) {
    attempts.delete(clientKey);
    return "ok";
  }
  const count = (entry && entry.until > now ? entry.count : 0) + 1;
  attempts.set(clientKey, { count, until: now + 15 * 60 * 1000 });
  await new Promise((r) => setTimeout(r, 600)); // atraso proposital
  return "invalid";
}

export async function createSession(): Promise<void> {
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  if (!isAuthConfigured()) return false;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export class UnauthorizedError extends Error {
  constructor() {
    super("Acesso negado: entre na área administrativa para editar.");
  }
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new UnauthorizedError();
}

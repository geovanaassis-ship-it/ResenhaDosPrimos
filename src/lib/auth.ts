import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { verifyPassword } from "./password";

/**
 * Autenticação da administradora — tudo no servidor.
 * - A senha fica numa variável de ambiente do servidor (nunca no código):
 *   ADMIN_PASSWORD (marcada como "Sensitive" na Vercel) ou ADMIN_PASSWORD_HASH (hash scrypt).
 * - Em caso de sucesso, gravamos um cookie HttpOnly assinado (JWT HS256).
 *   A chave de assinatura é ADMIN_SESSION_SECRET ou, se ausente, é derivada da senha e da
 *   URL secreta do banco (trocar a senha encerra todas as sessões).
 * - Toda operação de escrita chama requireAdmin() antes de tocar no banco.
 */

const COOKIE = "rp_admin";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 dias

function passwordMaterial(): string | null {
  return process.env.ADMIN_PASSWORD_HASH?.trim() || process.env.ADMIN_PASSWORD || null;
}

function secretKey(): Uint8Array {
  const explicit = process.env.ADMIN_SESSION_SECRET;
  if (explicit && explicit.length >= 32) return new TextEncoder().encode(explicit);
  const material = passwordMaterial();
  const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!material || !dbUrl) throw new Error("Autenticação não configurada.");
  return new Uint8Array(createHmac("sha256", dbUrl).update(`resenha-sessao:${material}`).digest());
}

export function isAuthConfigured(): boolean {
  const material = passwordMaterial();
  if (!material) return false;
  if (!process.env.ADMIN_PASSWORD_HASH && material.length < 8) return false;
  return Boolean((process.env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32 || process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

async function passwordMatches(password: string): Promise<boolean> {
  const hash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (hash) return verifyPassword(password, hash);
  const plain = process.env.ADMIN_PASSWORD ?? "";
  // Compara resumos de tamanho fixo em tempo constante.
  const a = createHash("sha256").update(password).digest();
  const b = createHash("sha256").update(plain).digest();
  return plain.length > 0 && timingSafeEqual(a, b);
}

// Limite simples de tentativas por instância do servidor (proteção contra força bruta).
const attempts = new Map<string, { count: number; until: number }>();

export async function checkPassword(password: string, clientKey: string): Promise<"ok" | "invalid" | "blocked" | "unconfigured"> {
  if (!isAuthConfigured()) return "unconfigured";
  const now = Date.now();
  const entry = attempts.get(clientKey);
  if (entry && entry.count >= 5 && entry.until > now) return "blocked";

  const ok = await passwordMatches(password);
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

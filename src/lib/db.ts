import "server-only";
import { Pool, types, type PoolClient } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { SCHEMA_SQL, SEED_SQL } from "./schema-sql";

// Conversões: bigint/numeric viram number; datas ficam como texto "AAAA-MM-DD";
// timestamps viram texto ISO.
types.setTypeParser(20, (v) => Number(v)); // int8 (centavos)
types.setTypeParser(1700, (v) => Number(v)); // numeric
types.setTypeParser(1082, (v) => v); // date
types.setTypeParser(1114, (v) => new Date(`${v.replace(" ", "T")}Z`).toISOString()); // timestamp
types.setTypeParser(1184, (v) => new Date(v).toISOString()); // timestamptz

export function databaseUrl(): string | undefined {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(databaseUrl());
}

// Um único pool por instância (Fluid Compute reaproveita instâncias entre requisições).
let pool: Pool | null = null;

function getPool(): Pool {
  if (!pool) {
    const url = databaseUrl();
    if (!url) throw new Error("Banco de dados não configurado (DATABASE_URL). Veja o README.");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    pool = new Pool({
      connectionString: url,
      max: 5,
      ssl: local || /sslmode=disable/.test(url) ? undefined : { rejectUnauthorized: true },
    });
    attachDatabasePool(pool);
  }
  return pool;
}

let schemaReady: Promise<void> | null = null;

/**
 * Cria as tabelas e os dados iniciais na primeira vez que o site é acessado.
 * Usa um "advisory lock" de transação para que duas instâncias não façam isso ao mesmo tempo.
 */
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const client = await getPool().connect();
      try {
        const { rows } = await client.query<{ ok: string | null }>("select to_regclass('public.trip_settings')::text as ok");
        if (rows[0]?.ok) return;
        // Trava válida só durante a transação: funciona também com o pooler do Neon.
        await client.query("begin");
        try {
          await client.query("select pg_advisory_xact_lock(727001)");
          const again = await client.query<{ ok: string | null }>("select to_regclass('public.trip_settings')::text as ok");
          if (!again.rows[0]?.ok) {
            await client.query(SCHEMA_SQL);
            await client.query(SEED_SQL);
          }
          await client.query("commit");
        } catch (e) {
          await client.query("rollback").catch(() => {});
          throw e;
        }
      } finally {
        client.release();
      }
    })().catch((e) => {
      schemaReady = null; // tenta de novo na próxima requisição
      throw e;
    });
  }
  return schemaReady;
}

/** Executa uma consulta parametrizada ($1, $2…). Nunca concatene valores no SQL. */
export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  await ensureSchema();
  const { rows } = await getPool().query(text, params);
  return rows as T[];
}

export async function queryOne<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

// ---------------------------------------------------------------------
// Montagem segura de INSERT / UPDATE a partir de colunas da lista branca
// (lib/entities.ts). Os nomes de coluna nunca vêm do usuário.
// ---------------------------------------------------------------------

const IDENT = /^[a-z_][a-z0-9_]*$/;

function ident(name: string): string {
  if (!IDENT.test(name)) throw new Error(`Identificador inválido: ${name}`);
  return `"${name}"`;
}

export async function insertRow(table: string, values: Record<string, unknown>): Promise<void> {
  const cols = Object.keys(values);
  const sql = `insert into ${ident(table)} (${cols.map(ident).join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})`;
  await query(sql, cols.map((c) => values[c]));
}

export async function updateRow(table: string, keyCol: string, key: unknown, values: Record<string, unknown>): Promise<number> {
  const cols = Object.keys(values);
  if (cols.length === 0) return 0;
  const sets = cols.map((c, i) => `${ident(c)} = $${i + 1}`).join(", ");
  const rows = await query(`update ${ident(table)} set ${sets} where ${ident(keyCol)} = $${cols.length + 1} returning 1`, [
    ...cols.map((c) => values[c]),
    key,
  ]);
  return rows.length;
}

export async function upsertRow(table: string, keyCol: string, values: Record<string, unknown>): Promise<void> {
  const cols = Object.keys(values);
  const updates = cols.filter((c) => c !== keyCol).map((c) => `${ident(c)} = excluded.${ident(c)}`).join(", ");
  const sql = `insert into ${ident(table)} (${cols.map(ident).join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})
    on conflict (${ident(keyCol)}) do ${updates ? `update set ${updates}` : "nothing"}`;
  await query(sql, cols.map((c) => values[c]));
}

export async function deleteRow(table: string, keyCol: string, key: unknown): Promise<void> {
  await query(`delete from ${ident(table)} where ${ident(keyCol)} = $1`, [key]);
}

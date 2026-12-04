import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { PortalEnv } from '../../../functions/lib/env.ts';

const MIGRATION_SQL = readFileSync(
  resolve(process.cwd(), 'migrations/0001_init.sql'),
  'utf8'
);

function toSqlParams(params: readonly unknown[]): SQLInputValue[] {
  return params.map((value) => {
    if (value === undefined) {
      throw new Error('D1_TYPE_ERROR: undefined is not supported as a SQL bind parameter.');
    }
    if (value === null || typeof value === 'string' || typeof value === 'number') {
      return value;
    }
    if (typeof value === 'boolean') {
      return value ? 1 : 0;
    }
    if (value instanceof Uint8Array) {
      return value;
    }
    return String(value);
  });
}

function makeMeta(changes: number, lastRowId: number): D1Meta & Record<string, unknown> {
  return {
    duration: 0,
    size_after: 0,
    rows_read: 0,
    rows_written: changes,
    last_row_id: lastRowId,
    changed_db: changes > 0,
    changes,
  };
}

class SqliteD1PreparedStatement {
  private readonly db: DatabaseSync;
  private readonly sql: string;
  private readonly params: unknown[];

  constructor(db: DatabaseSync, sql: string, params: unknown[] = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...values: unknown[]): D1PreparedStatement {
    return new SqliteD1PreparedStatement(
      this.db,
      this.sql,
      values
    ) as unknown as D1PreparedStatement;
  }

  async first<T = unknown>(colName?: string): Promise<T | null> {
    const stmt = this.db.prepare(this.sql);
    const row = stmt.get(...toSqlParams(this.params)) as Record<string, unknown> | undefined;
    if (!row) return null;
    if (colName !== undefined) {
      return (row[colName] as T | undefined) ?? null;
    }
    return row as T;
  }

  async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const stmt = this.db.prepare(this.sql);
    const res = stmt.run(...toSqlParams(this.params));
    return {
      results: [],
      success: true,
      meta: makeMeta(Number(res.changes), Number(res.lastInsertRowid)),
    };
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const stmt = this.db.prepare(this.sql);
    const rows = stmt.all(...toSqlParams(this.params)) as T[];
    return {
      results: rows,
      success: true,
      meta: {
        ...makeMeta(0, 0),
        rows_read: rows.length,
      },
    };
  }

  async raw<T = unknown[]>(): Promise<T[]> {
    const stmt = this.db.prepare(this.sql);
    const rows = stmt.all(...toSqlParams(this.params)) as Record<string, unknown>[];
    return rows.map((row) => Object.values(row)) as T[];
  }

  _executeSync(): D1Result<Record<string, unknown>> {
    const stmt = this.db.prepare(this.sql);
    const trimmed = this.sql.trimStart().toUpperCase();
    if (trimmed.startsWith('SELECT') || trimmed.startsWith('WITH')) {
      const rows = stmt.all(...toSqlParams(this.params)) as Record<string, unknown>[];
      return {
        results: rows,
        success: true,
        meta: {
          ...makeMeta(0, 0),
          rows_read: rows.length,
        },
      };
    }
    const res = stmt.run(...toSqlParams(this.params));
    return {
      results: [],
      success: true,
      meta: makeMeta(Number(res.changes), Number(res.lastInsertRowid)),
    };
  }
}

export function createInMemoryD1(): { db: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(MIGRATION_SQL);
  sqlite.exec(readFileSync(resolve(process.cwd(),'migrations/0002_admin_login_limits.sql'),'utf8'));

  const d1 = {
    prepare(query: string): D1PreparedStatement {
      return new SqliteD1PreparedStatement(sqlite, query) as unknown as D1PreparedStatement;
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      sqlite.exec('BEGIN IMMEDIATE;');
      try {
        const results: D1Result<T>[] = [];
        for (const stmt of statements) {
          const internal = stmt as unknown as SqliteD1PreparedStatement;
          results.push(internal._executeSync() as unknown as D1Result<T>);
        }
        sqlite.exec('COMMIT;');
        return results;
      } catch (err) {
        try {
          sqlite.exec('ROLLBACK;');
        } catch {
          // ignore rollback error
        }
        throw err;
      }
    },
    async exec(query: string): Promise<D1ExecResult> {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
    async dump(): Promise<ArrayBuffer> {
      return new ArrayBuffer(0);
    },
    withSession(): D1DatabaseSession {
      return d1 as unknown as D1DatabaseSession;
    },
  };

  return { db: d1 as unknown as D1Database, sqlite };
}

export function createPagesContext<P extends string = string>(
  request: Request,
  env: PortalEnv,
  params: Record<string, string> = {}
): EventContext<PortalEnv, P, Record<string, unknown>> {
  return {
    request: request as unknown as Request<unknown, IncomingRequestCfProperties<unknown>>,
    functionPath: '',
    waitUntil: () => {},
    passThroughOnException: () => {},
    next: async () => new Response('Not found', { status: 404 }) as unknown as ReturnType<
      EventContext<PortalEnv, P, Record<string, unknown>>['next']
    >,
    env: {
      ...env,
      ASSETS: {
        fetch: async () => new Response('Not found', { status: 404 }),
      },
    } as unknown as EventContext<PortalEnv, P, Record<string, unknown>>['env'],
    params: params as Params<P>,
    data: {},
  };
}

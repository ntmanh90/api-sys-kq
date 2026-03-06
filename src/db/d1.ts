export type SqlValue = string | number | boolean | null | Uint8Array;
export type SqlParams = readonly SqlValue[];

type D1Meta = Record<string, unknown>;

type D1ExecResult = {
  success: boolean;
  meta: D1Meta;
};

type D1QueryResult<TRow> = D1ExecResult & {
  results: TRow[];
};

type D1PreparedStatement = {
  bind(...values: SqlValue[]): D1PreparedStatement;
  first<TRow = unknown>(column?: string): Promise<TRow | null>;
  all<TRow = unknown>(): Promise<D1QueryResult<TRow>>;
  run(): Promise<D1ExecResult>;
};

export type D1Database = {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
};

export type BatchQuery = {
  query: string;
  params?: SqlParams;
};

const bindStatement = (
  db: D1Database,
  query: string,
  params: SqlParams
): D1PreparedStatement => {
  const statement = db.prepare(query);
  return params.length > 0 ? statement.bind(...params) : statement;
};

export class D1Client {
  constructor(private readonly db: D1Database) {}

  async all<TRow = Record<string, unknown>>(
    query: string,
    params: SqlParams = []
  ): Promise<TRow[]> {
    const statement = bindStatement(this.db, query, params);
    const result = await statement.all<TRow>();
    return result.results;
  }

  async first<TRow = Record<string, unknown>>(
    query: string,
    params: SqlParams = []
  ): Promise<TRow | null> {
    const statement = bindStatement(this.db, query, params);
    return statement.first<TRow>();
  }

  async run(
    query: string,
    params: SqlParams = []
  ): Promise<{ success: boolean; meta: D1Meta }> {
    const statement = bindStatement(this.db, query, params);
    const result = await statement.run();
    return {
      success: result.success,
      meta: result.meta,
    };
  }

  async batch(
    queries: ReadonlyArray<BatchQuery>
  ): Promise<unknown[]> {
    const statements = queries.map(({ query, params = [] }) =>
      bindStatement(this.db, query, params)
    );

    return this.db.batch(statements);
  }
}

export const createD1Client = (db: D1Database): D1Client => {
  return new D1Client(db);
};

export const queryAll = <TRow = Record<string, unknown>>(
  db: D1Database,
  query: string,
  params: SqlParams = []
): Promise<TRow[]> => {
  return createD1Client(db).all<TRow>(query, params);
};

export const queryFirst = <TRow = Record<string, unknown>>(
  db: D1Database,
  query: string,
  params: SqlParams = []
): Promise<TRow | null> => {
  return createD1Client(db).first<TRow>(query, params);
};

export const execute = (
  db: D1Database,
  query: string,
  params: SqlParams = []
): Promise<{ success: boolean; meta: D1Meta }> => {
  return createD1Client(db).run(query, params);
};

export const executeBatch = (
  db: D1Database,
  queries: ReadonlyArray<BatchQuery>
): Promise<unknown[]> => {
  return createD1Client(db).batch(queries);
};

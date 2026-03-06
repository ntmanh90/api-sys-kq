import type { D1Client, SqlParams } from '../d1';

export abstract class BaseRepository {
  constructor(protected readonly db: D1Client) {}

  protected all<TRow>(
    query: string,
    params: SqlParams = []
  ): Promise<TRow[]> {
    return this.db.all<TRow>(query, params);
  }

  protected first<TRow>(
    query: string,
    params: SqlParams = []
  ): Promise<TRow | null> {
    return this.db.first<TRow>(query, params);
  }

  protected run(
    query: string,
    params: SqlParams = []
  ): Promise<{ success: boolean; meta: Record<string, unknown> }> {
    return this.db.run(query, params);
  }
}

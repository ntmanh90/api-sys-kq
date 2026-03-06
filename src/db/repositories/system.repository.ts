import { BaseRepository } from './base.repository';

export type DbNowRow = {
  now: string;
};

export class SystemRepository extends BaseRepository {
  getDatabaseNow(): Promise<DbNowRow | null> {
    const query = "SELECT datetime('now') AS now";
    return this.first<DbNowRow>(query);
  }
}

import type { SqlValue } from '../d1';
import { BaseRepository } from './base.repository';

export type SysUserRole = 'sys_admin' | 'sys_support';
export type StorePlanType = 'standard' | 'plus';
export type StoreStatus = 'active' | 'suspended';
export type LeadStatus = 'new' | 'contacted' | 'converted' | 'rejected';

export type SysUserRow = {
  id: string;
  email: string;
  password_hash: string;
  role: SysUserRole;
  status: 'active' | 'locked';
};

export type StoreSysRow = {
  id: string;
  name: string;
  slug: string;
  public_id: string;
  plan_type: StorePlanType;
  plus_start_date: string | null;
  plus_end_date: string | null;
  status: StoreStatus;
  logo_url: string | null;
  description: string | null;
  phone: string | null;
  address: string | null;
  google_map: string | null;
  zalo_qr_url: string | null;
  facebook_link: string | null;
  messenger_link: string | null;
  owner_email: string | null;
  created_at: string;
  updated_at: string;
};

export type StoreDuplicateCandidateRow = {
  id: string;
  name: string;
  owner_email: string | null;
  phone: string | null;
  facebook_link: string | null;
  messenger_link: string | null;
  zalo_qr_url: string | null;
};

type CountRow = {
  total: number | string;
};

export type LeadRow = {
  id: string;
  owner_name: string;
  shop_name: string;
  phone: string;
  email: string;
  desired_plan: StorePlanType;
  note: string | null;
  status: LeadStatus;
  created_at: string;
  updated_at: string;
};

export type CategoryRow = {
  id: string;
  store_id: string;
  name: string;
  is_visible: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ServiceRow = {
  id: string;
  store_id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_type: 'price' | 'contact';
  price_value: number | null;
  thumbnail_url: string | null;
  is_visible: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type PromotionRow = {
  store_id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  is_active: number;
  created_at: string;
  updated_at: string;
};

export type MessageTemplateRow = {
  store_id: string;
  template_text: string;
  created_at: string;
  updated_at: string;
};

export type StoreImageRow = {
  id: string;
  store_id: string;
  image_url: string;
  sort_order: number;
  created_at: string;
};

export type StoreListQuery = {
  page: number;
  pageSize: number;
  q?: string;
  sortBy: 'created_at' | 'name' | 'plus_end_date' | 'status' | 'plan_type';
  sortDir: 'asc' | 'desc';
  status?: StoreStatus;
  plan_type?: StorePlanType;
};

export type LeadListQuery = {
  page: number;
  pageSize: number;
  q?: string;
  status?: LeadStatus;
  desired_plan?: StorePlanType;
  sortBy: 'created_at' | 'owner_name' | 'shop_name' | 'status' | 'desired_plan';
  sortDir: 'asc' | 'desc';
};

export type CreateStoreRowInput = {
  id: string;
  name: string;
  slug: string;
  public_id: string;
  plan_type: StorePlanType;
  plus_start_date: string | null;
  plus_end_date: string | null;
  status: StoreStatus;
  logo_url: string | null;
  description: string | null;
  phone: string | null;
  address: string | null;
  google_map: string | null;
  zalo_qr_url: string | null;
  facebook_link: string | null;
  messenger_link: string | null;
  created_at: string;
  updated_at: string;
};

export type UpdateStoreRowInput = {
  id: string;
  name: string;
  plan_type: StorePlanType;
  plus_start_date: string | null;
  plus_end_date: string | null;
  status: StoreStatus;
  logo_url: string | null;
  description: string | null;
  phone: string | null;
  address: string | null;
  google_map: string | null;
  zalo_qr_url: string | null;
  facebook_link: string | null;
  messenger_link: string | null;
  updated_at: string;
};

export type CreateMerchantUserInput = {
  id: string;
  email: string;
  password_hash: string;
  status: 'active' | 'locked';
  created_at: string;
  updated_at: string;
};

export type CreateCategoryInput = {
  id: string;
  store_id: string;
  name: string;
  is_visible: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type UpdateCategoryInput = {
  id: string;
  store_id: string;
  name: string;
  is_visible: number;
  sort_order: number;
  updated_at: string;
};

export type CreateServiceInput = {
  id: string;
  store_id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_type: 'price' | 'contact';
  price_value: number | null;
  thumbnail_url: string | null;
  is_visible: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type UpdateServiceInput = {
  id: string;
  store_id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_type: 'price' | 'contact';
  price_value: number | null;
  thumbnail_url: string | null;
  is_visible: number;
  sort_order: number;
  updated_at: string;
};

export type UpsertPromotionInput = {
  store_id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  is_active: number;
  created_at: string;
  updated_at: string;
};

export type UpsertMessageTemplateInput = {
  store_id: string;
  template_text: string;
  created_at: string;
  updated_at: string;
};

export type CreateStoreImageInput = {
  id: string;
  store_id: string;
  image_url: string;
  sort_order: number;
  created_at: string;
};

const STORE_SORT_COLUMNS: Record<StoreListQuery['sortBy'], string> = {
  created_at: 's.created_at',
  name: 's.name',
  plus_end_date: 's.plus_end_date',
  status: 's.status',
  plan_type: 's.plan_type',
};

const LEAD_SORT_COLUMNS: Record<LeadListQuery['sortBy'], string> = {
  created_at: 'l.created_at',
  owner_name: 'l.owner_name',
  shop_name: 'l.shop_name',
  status: 'l.status',
  desired_plan: 'l.desired_plan',
};

const toPositiveInteger = (value: number | string | null | undefined): number => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === 'string') {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
};

const STORE_BASE_SELECT = `
SELECT
  s.id,
  s.name,
  s.slug,
  s.public_id,
  s.plan_type,
  s.plus_start_date,
  s.plus_end_date,
  s.status,
  s.logo_url,
  s.description,
  s.phone,
  s.address,
  s.google_map,
  s.zalo_qr_url,
  s.facebook_link,
  s.messenger_link,
  (
    SELECT mu.email
    FROM store_users su
    JOIN merchant_users mu ON mu.id = su.merchant_user_id
    WHERE su.store_id = s.id AND su.role = 'owner'
    ORDER BY su.created_at DESC
    LIMIT 1
  ) AS owner_email,
  s.created_at,
  s.updated_at
FROM stores s
`;

const buildStoreWhere = (query: StoreListQuery): { sql: string; params: SqlValue[] } => {
  const conditions: string[] = [];
  const params: SqlValue[] = [];

  if (query.status) {
    conditions.push('s.status = ?');
    params.push(query.status);
  }

  if (query.plan_type) {
    conditions.push('s.plan_type = ?');
    params.push(query.plan_type);
  }

  if (query.q) {
    const likeKeyword = `%${query.q}%`;
    conditions.push(`(
      s.name LIKE ?
      OR EXISTS (
        SELECT 1
        FROM store_users su
        JOIN merchant_users mu ON mu.id = su.merchant_user_id
        WHERE su.store_id = s.id
          AND su.role = 'owner'
          AND lower(mu.email) LIKE lower(?)
      )
    )`);
    params.push(likeKeyword, likeKeyword);
  }

  if (conditions.length === 0) {
    return { sql: '', params };
  }

  return {
    sql: `WHERE ${conditions.join(' AND ')}`,
    params,
  };
};

const buildLeadWhere = (query: LeadListQuery): { sql: string; params: SqlValue[] } => {
  const conditions: string[] = [];
  const params: SqlValue[] = [];

  if (query.status) {
    conditions.push('l.status = ?');
    params.push(query.status);
  }

  if (query.desired_plan) {
    conditions.push('l.desired_plan = ?');
    params.push(query.desired_plan);
  }

  if (query.q) {
    const likeKeyword = `%${query.q}%`;
    conditions.push(`(
      l.owner_name LIKE ?
      OR l.shop_name LIKE ?
      OR l.phone LIKE ?
      OR l.email LIKE ?
    )`);
    params.push(likeKeyword, likeKeyword, likeKeyword, likeKeyword);
  }

  if (conditions.length === 0) {
    return { sql: '', params };
  }

  return {
    sql: `WHERE ${conditions.join(' AND ')}`,
    params,
  };
};

export class SysApiRepository extends BaseRepository {
  findSysUserByEmail(email: string): Promise<SysUserRow | null> {
    const query = `
      SELECT id, email, password_hash, role, status
      FROM sys_users
      WHERE lower(email) = lower(?)
      LIMIT 1
    `;

    return this.first<SysUserRow>(query, [email]);
  }

  findActiveSysUserById(id: string): Promise<SysUserRow | null> {
    const query = `
      SELECT id, email, password_hash, role, status
      FROM sys_users
      WHERE id = ? AND status = 'active'
      LIMIT 1
    `;

    return this.first<SysUserRow>(query, [id]);
  }

  findMerchantUserByEmail(email: string): Promise<{ id: string; email: string } | null> {
    const query = `
      SELECT id, email
      FROM merchant_users
      WHERE lower(email) = lower(?)
      LIMIT 1
    `;

    return this.first<{ id: string; email: string }>(query, [email]);
  }

  async createMerchantUser(input: CreateMerchantUserInput): Promise<void> {
    const query = `
      INSERT INTO merchant_users (
        id, email, password_hash, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;

    await this.run(query, [
      input.id,
      input.email,
      input.password_hash,
      input.status,
      input.created_at,
      input.updated_at,
    ]);
  }

  async countStores(query: StoreListQuery): Promise<number> {
    const where = buildStoreWhere(query);
    const countQuery = `
      SELECT COUNT(1) AS total
      FROM stores s
      ${where.sql}
    `;

    const row = await this.first<CountRow>(countQuery, where.params);
    return toPositiveInteger(row?.total);
  }

  listStores(query: StoreListQuery): Promise<StoreSysRow[]> {
    const where = buildStoreWhere(query);
    const sortColumn = STORE_SORT_COLUMNS[query.sortBy];
    const sortDirection = query.sortDir.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const offset = (query.page - 1) * query.pageSize;

    const listQuery = `
      ${STORE_BASE_SELECT}
      ${where.sql}
      ORDER BY ${sortColumn} ${sortDirection}, s.id ASC
      LIMIT ? OFFSET ?
    `;

    return this.all<StoreSysRow>(listQuery, [...where.params, query.pageSize, offset]);
  }

  findStoreById(id: string): Promise<StoreSysRow | null> {
    const query = `
      ${STORE_BASE_SELECT}
      WHERE s.id = ?
      LIMIT 1
    `;

    return this.first<StoreSysRow>(query, [id]);
  }

  findStoreByPublicId(publicId: string): Promise<{ id: string } | null> {
    const query = `
      SELECT id
      FROM stores
      WHERE public_id = ?
      LIMIT 1
    `;

    return this.first<{ id: string }>(query, [publicId]);
  }

  listStoreDuplicateCandidates(
    name: string,
    excludeStoreId?: string
  ): Promise<StoreDuplicateCandidateRow[]> {
    const exclusionSql = excludeStoreId ? 'AND s.id <> ?' : '';
    const params: SqlValue[] = [name];

    if (excludeStoreId) {
      params.push(excludeStoreId);
    }

    const query = `
      SELECT
        s.id,
        s.name,
        (
          SELECT mu.email
          FROM store_users su
          JOIN merchant_users mu ON mu.id = su.merchant_user_id
          WHERE su.store_id = s.id AND su.role = 'owner'
          ORDER BY su.created_at DESC
          LIMIT 1
        ) AS owner_email,
        s.phone,
        s.facebook_link,
        s.messenger_link,
        s.zalo_qr_url
      FROM stores s
      WHERE lower(trim(s.name)) = lower(trim(?))
      ${exclusionSql}
      ORDER BY s.created_at ASC
    `;

    return this.all<StoreDuplicateCandidateRow>(query, params);
  }

  async createStore(input: CreateStoreRowInput): Promise<void> {
    const query = `
      INSERT INTO stores (
        id, name, slug, public_id, plan_type, plus_start_date, plus_end_date, status,
        logo_url, description, phone, address, google_map, zalo_qr_url, facebook_link, messenger_link,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await this.run(query, [
      input.id,
      input.name,
      input.slug,
      input.public_id,
      input.plan_type,
      input.plus_start_date,
      input.plus_end_date,
      input.status,
      input.logo_url,
      input.description,
      input.phone,
      input.address,
      input.google_map,
      input.zalo_qr_url,
      input.facebook_link,
      input.messenger_link,
      input.created_at,
      input.updated_at,
    ]);
  }

  async updateStore(input: UpdateStoreRowInput): Promise<void> {
    const query = `
      UPDATE stores
      SET
        name = ?,
        plan_type = ?,
        plus_start_date = ?,
        plus_end_date = ?,
        status = ?,
        logo_url = ?,
        description = ?,
        phone = ?,
        address = ?,
        google_map = ?,
        zalo_qr_url = ?,
        facebook_link = ?,
        messenger_link = ?,
        updated_at = ?
      WHERE id = ?
    `;

    await this.run(query, [
      input.name,
      input.plan_type,
      input.plus_start_date,
      input.plus_end_date,
      input.status,
      input.logo_url,
      input.description,
      input.phone,
      input.address,
      input.google_map,
      input.zalo_qr_url,
      input.facebook_link,
      input.messenger_link,
      input.updated_at,
      input.id,
    ]);
  }

  async updateStoreLogoUrl(
    storeId: string,
    logoUrl: string | null,
    updatedAt: string
  ): Promise<void> {
    const query = `
      UPDATE stores
      SET logo_url = ?, updated_at = ?
      WHERE id = ?
    `;

    await this.run(query, [logoUrl, updatedAt, storeId]);
  }

  async replaceStoreOwner(
    storeId: string,
    merchantUserId: string,
    createdAt: string
  ): Promise<void> {
    await this.db.batch([
      {
        query: `
          DELETE FROM store_users
          WHERE store_id = ? AND role = 'owner'
        `,
        params: [storeId],
      },
      {
        query: `
          INSERT INTO store_users (store_id, merchant_user_id, role, created_at)
          VALUES (?, ?, 'owner', ?)
        `,
        params: [storeId, merchantUserId, createdAt],
      },
    ]);
  }

  async storeExists(storeId: string): Promise<boolean> {
    const query = `
      SELECT id
      FROM stores
      WHERE id = ?
      LIMIT 1
    `;

    const row = await this.first<{ id: string }>(query, [storeId]);
    return row !== null;
  }

  listCategoriesByStoreId(storeId: string): Promise<CategoryRow[]> {
    const query = `
      SELECT
        id,
        store_id,
        name,
        is_visible,
        sort_order,
        created_at,
        updated_at
      FROM categories
      WHERE store_id = ?
      ORDER BY sort_order ASC, created_at ASC
    `;

    return this.all<CategoryRow>(query, [storeId]);
  }

  findCategoryById(storeId: string, categoryId: string): Promise<CategoryRow | null> {
    const query = `
      SELECT
        id,
        store_id,
        name,
        is_visible,
        sort_order,
        created_at,
        updated_at
      FROM categories
      WHERE store_id = ? AND id = ?
      LIMIT 1
    `;

    return this.first<CategoryRow>(query, [storeId, categoryId]);
  }

  async createCategory(input: CreateCategoryInput): Promise<void> {
    const query = `
      INSERT INTO categories (
        id, store_id, name, is_visible, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    await this.run(query, [
      input.id,
      input.store_id,
      input.name,
      input.is_visible,
      input.sort_order,
      input.created_at,
      input.updated_at,
    ]);
  }

  async updateCategory(input: UpdateCategoryInput): Promise<void> {
    const query = `
      UPDATE categories
      SET
        name = ?,
        is_visible = ?,
        sort_order = ?,
        updated_at = ?
      WHERE store_id = ? AND id = ?
    `;

    await this.run(query, [
      input.name,
      input.is_visible,
      input.sort_order,
      input.updated_at,
      input.store_id,
      input.id,
    ]);
  }

  listServicesByStoreId(storeId: string): Promise<ServiceRow[]> {
    const query = `
      SELECT
        id,
        store_id,
        category_id,
        name,
        description,
        price_type,
        price_value,
        thumbnail_url,
        is_visible,
        sort_order,
        created_at,
        updated_at
      FROM services
      WHERE store_id = ?
      ORDER BY category_id ASC, sort_order ASC, created_at ASC
    `;

    return this.all<ServiceRow>(query, [storeId]);
  }

  findServiceById(storeId: string, serviceId: string): Promise<ServiceRow | null> {
    const query = `
      SELECT
        id,
        store_id,
        category_id,
        name,
        description,
        price_type,
        price_value,
        thumbnail_url,
        is_visible,
        sort_order,
        created_at,
        updated_at
      FROM services
      WHERE store_id = ? AND id = ?
      LIMIT 1
    `;

    return this.first<ServiceRow>(query, [storeId, serviceId]);
  }

  findServicesByIds(storeId: string, ids: ReadonlyArray<string>): Promise<ServiceRow[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }

    const placeholders = ids.map(() => '?').join(', ');
    const query = `
      SELECT
        id,
        store_id,
        category_id,
        name,
        description,
        price_type,
        price_value,
        thumbnail_url,
        is_visible,
        sort_order,
        created_at,
        updated_at
      FROM services
      WHERE store_id = ? AND id IN (${placeholders})
      ORDER BY created_at ASC
    `;

    return this.all<ServiceRow>(query, [storeId, ...ids]);
  }

  async createServices(inputs: ReadonlyArray<CreateServiceInput>): Promise<void> {
    for (const input of inputs) {
      const query = `
        INSERT INTO services (
          id, store_id, category_id, name, description, price_type, price_value, thumbnail_url,
          is_visible, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      await this.run(query, [
        input.id,
        input.store_id,
        input.category_id,
        input.name,
        input.description,
        input.price_type,
        input.price_value,
        input.thumbnail_url,
        input.is_visible,
        input.sort_order,
        input.created_at,
        input.updated_at,
      ]);
    }
  }

  async updateService(input: UpdateServiceInput): Promise<void> {
    const query = `
      UPDATE services
      SET
        category_id = ?,
        name = ?,
        description = ?,
        price_type = ?,
        price_value = ?,
        thumbnail_url = ?,
        is_visible = ?,
        sort_order = ?,
        updated_at = ?
      WHERE store_id = ? AND id = ?
    `;

    await this.run(query, [
      input.category_id,
      input.name,
      input.description,
      input.price_type,
      input.price_value,
      input.thumbnail_url,
      input.is_visible,
      input.sort_order,
      input.updated_at,
      input.store_id,
      input.id,
    ]);
  }

  async updateServiceThumbnailUrl(
    storeId: string,
    serviceId: string,
    thumbnailUrl: string | null,
    updatedAt: string
  ): Promise<void> {
    const query = `
      UPDATE services
      SET thumbnail_url = ?, updated_at = ?
      WHERE store_id = ? AND id = ?
    `;

    await this.run(query, [thumbnailUrl, updatedAt, storeId, serviceId]);
  }

  findPromotionByStoreId(storeId: string): Promise<PromotionRow | null> {
    const query = `
      SELECT
        store_id,
        title,
        description,
        start_date,
        end_date,
        is_active,
        created_at,
        updated_at
      FROM promotions
      WHERE store_id = ?
      LIMIT 1
    `;

    return this.first<PromotionRow>(query, [storeId]);
  }

  async upsertPromotion(input: UpsertPromotionInput): Promise<void> {
    const query = `
      INSERT INTO promotions (
        store_id, title, description, start_date, end_date, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(store_id) DO UPDATE SET
        title = excluded.title,
        description = excluded.description,
        start_date = excluded.start_date,
        end_date = excluded.end_date,
        is_active = excluded.is_active,
        updated_at = excluded.updated_at
    `;

    await this.run(query, [
      input.store_id,
      input.title,
      input.description,
      input.start_date,
      input.end_date,
      input.is_active,
      input.created_at,
      input.updated_at,
    ]);
  }

  findMessageTemplateByStoreId(storeId: string): Promise<MessageTemplateRow | null> {
    const query = `
      SELECT
        store_id,
        template_text,
        created_at,
        updated_at
      FROM message_templates
      WHERE store_id = ?
      LIMIT 1
    `;

    return this.first<MessageTemplateRow>(query, [storeId]);
  }

  async upsertMessageTemplate(input: UpsertMessageTemplateInput): Promise<void> {
    const query = `
      INSERT INTO message_templates (
        store_id, template_text, created_at, updated_at
      ) VALUES (?, ?, ?, ?)
      ON CONFLICT(store_id) DO UPDATE SET
        template_text = excluded.template_text,
        updated_at = excluded.updated_at
    `;

    await this.run(query, [
      input.store_id,
      input.template_text,
      input.created_at,
      input.updated_at,
    ]);
  }

  async countStoreImages(storeId: string): Promise<number> {
    const query = `
      SELECT COUNT(1) AS total
      FROM store_images
      WHERE store_id = ?
    `;

    const row = await this.first<CountRow>(query, [storeId]);
    return toPositiveInteger(row?.total);
  }

  listStoreImages(storeId: string): Promise<StoreImageRow[]> {
    const query = `
      SELECT
        id,
        store_id,
        image_url,
        sort_order,
        created_at
      FROM store_images
      WHERE store_id = ?
      ORDER BY sort_order ASC, created_at ASC
    `;

    return this.all<StoreImageRow>(query, [storeId]);
  }

  findStoreImageById(
    storeId: string,
    imageId: string
  ): Promise<StoreImageRow | null> {
    const query = `
      SELECT
        id,
        store_id,
        image_url,
        sort_order,
        created_at
      FROM store_images
      WHERE store_id = ? AND id = ?
      LIMIT 1
    `;

    return this.first<StoreImageRow>(query, [storeId, imageId]);
  }

  findStoreImagesByIds(
    storeId: string,
    ids: ReadonlyArray<string>
  ): Promise<StoreImageRow[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }

    const placeholders = ids.map(() => '?').join(', ');
    const query = `
      SELECT
        id,
        store_id,
        image_url,
        sort_order,
        created_at
      FROM store_images
      WHERE store_id = ? AND id IN (${placeholders})
    `;

    return this.all<StoreImageRow>(query, [storeId, ...ids]);
  }

  async createStoreImages(
    inputs: ReadonlyArray<CreateStoreImageInput>
  ): Promise<void> {
    for (const input of inputs) {
      const query = `
        INSERT INTO store_images (
          id, store_id, image_url, sort_order, created_at
        ) VALUES (?, ?, ?, ?, ?)
      `;

      await this.run(query, [
        input.id,
        input.store_id,
        input.image_url,
        input.sort_order,
        input.created_at,
      ]);
    }
  }

  async updateStoreImageSortOrder(
    storeId: string,
    imageId: string,
    sortOrder: number
  ): Promise<void> {
    const query = `
      UPDATE store_images
      SET sort_order = ?
      WHERE store_id = ? AND id = ?
    `;

    await this.run(query, [sortOrder, storeId, imageId]);
  }

  async deleteStoreImage(storeId: string, imageId: string): Promise<void> {
    const query = `
      DELETE FROM store_images
      WHERE store_id = ? AND id = ?
    `;

    await this.run(query, [storeId, imageId]);
  }

  async countLeads(query: LeadListQuery): Promise<number> {
    const where = buildLeadWhere(query);
    const countQuery = `
      SELECT COUNT(1) AS total
      FROM leads l
      ${where.sql}
    `;

    const row = await this.first<CountRow>(countQuery, where.params);
    return toPositiveInteger(row?.total);
  }

  listLeads(query: LeadListQuery): Promise<LeadRow[]> {
    const where = buildLeadWhere(query);
    const sortColumn = LEAD_SORT_COLUMNS[query.sortBy];
    const sortDirection = query.sortDir.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const offset = (query.page - 1) * query.pageSize;

    const listQuery = `
      SELECT
        l.id,
        l.owner_name,
        l.shop_name,
        l.phone,
        l.email,
        l.desired_plan,
        l.note,
        l.status,
        l.created_at,
        l.updated_at
      FROM leads l
      ${where.sql}
      ORDER BY ${sortColumn} ${sortDirection}, l.id ASC
      LIMIT ? OFFSET ?
    `;

    return this.all<LeadRow>(listQuery, [...where.params, query.pageSize, offset]);
  }

  findLeadById(id: string): Promise<LeadRow | null> {
    const query = `
      SELECT
        id,
        owner_name,
        shop_name,
        phone,
        email,
        desired_plan,
        note,
        status,
        created_at,
        updated_at
      FROM leads
      WHERE id = ?
      LIMIT 1
    `;

    return this.first<LeadRow>(query, [id]);
  }

  async updateLeadStatus(id: string, status: LeadStatus, updatedAt: string): Promise<void> {
    const query = `
      UPDATE leads
      SET status = ?, updated_at = ?
      WHERE id = ?
    `;

    await this.run(query, [status, updatedAt, id]);
  }
}

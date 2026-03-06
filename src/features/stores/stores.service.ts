import { AppError, ERROR_CODES } from '../../core/http/errors';
import { hashPassword } from '../../core/security/password';
import { toSlug } from '../../core/text/slug';
import type {
  CategoryRow,
  CreateMerchantUserInput,
  CreateStoreImageInput,
  CreateServiceInput,
  MessageTemplateRow,
  PromotionRow,
  StoreDuplicateCandidateRow,
  StoreImageRow,
  StoreSysRow,
  SysApiRepository,
} from '../../db/repositories';
import type {
  BatchCreateServicesRequest,
  CreateCategoryRequest,
  CreateStoreImagesRequest,
  CreateStoreRequest,
  ReorderStoreImagesRequest,
  SetStoreOwnerRequest,
  StoresListQuery,
  UpdateCategoryRequest,
  UpdateServiceRequest,
  UpdateStoreRequest,
  UpsertStoreMessageTemplateRequest,
  UpsertPromotionRequest,
} from './stores.schemas';

const hasOwn = (value: object, key: string): boolean => {
  return Object.prototype.hasOwnProperty.call(value, key);
};

const PUBLIC_ID_GENERATION_RETRY_LIMIT = 10;
const isoDateTimeSchema =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const normalizeNullableString = (value: string | null | undefined): string | null => {
  if (value === null || value === undefined) {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
};

const normalizeIsoDate = (
  field: 'plus_start_date' | 'plus_end_date',
  value: string | null | undefined
): string | null => {
  if (value === null || value === undefined) {
    return null;
  }

  if (!isoDateTimeSchema.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: [
        {
          field,
          message: 'Invalid ISO-8601 date.',
        },
      ],
    });
  }

  return new Date(Date.parse(value)).toISOString();
};

const isUniqueConstraintError = (error: unknown): boolean => {
  return error instanceof Error && /unique constraint failed/i.test(error.message);
};

const isStorePublicIdConflictError = (error: unknown): boolean => {
  return (
    error instanceof Error &&
    /unique constraint failed:\s*stores\.public_id/i.test(error.message)
  );
};

const normalizeShopBaseUrl = (value?: string): string => {
  const fallback = 'https://shop.domain.com';
  const baseUrl = value && value.trim().length > 0 ? value.trim() : fallback;
  return baseUrl.replace(/\/+$/, '');
};

const normalizeCdnBaseUrl = (value?: string): string | undefined => {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim();
  if (normalized.length === 0) {
    return undefined;
  }

  return normalized.replace(/\/+$/, '');
};

const toCdnAssetUrl = (
  cdnBaseUrl: string | undefined,
  rawPath: string | null
): string | null => {
  if (rawPath === null) {
    return null;
  }

  const normalizedPath = rawPath.trim();
  if (normalizedPath.length === 0) {
    return null;
  }

  if (/^https?:\/\//i.test(normalizedPath)) {
    return normalizedPath;
  }

  if (!cdnBaseUrl) {
    return normalizedPath;
  }

  return `${cdnBaseUrl}/${normalizedPath.replace(/^\/+/, '')}`;
};

const randomPublicId = (length = 6): string => {
  const charset = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let output = '';

  for (const byte of bytes) {
    output += charset[byte % charset.length];
  }

  return output;
};

const DEFAULT_STORE_MESSAGE_TEMPLATE = [
  'Xin chào {STORE_NAME},',
  '',
  'Tôi muốn được tư vấn các dịch vụ sau:',
  '',
  '{SELECTED_SERVICES}',
  '',
  '{PROMOTION}',
  '',
  'Nhờ shop tư vấn giúp tôi thêm thông tin và thời gian phù hợp.',
  'Cảm ơn shop!',
  '',
  'Nguồn: khachquen.vn',
].join('\n');

const normalizeWhitespace = (value: string): string => {
  return value.trim().replace(/\s+/g, ' ');
};

const normalizeNameForDuplicate = (value: string): string => {
  return normalizeWhitespace(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
};

const normalizeEmailForDuplicate = (value: string | null | undefined): string | null => {
  const normalized = normalizeNullableString(value);
  if (!normalized) {
    return null;
  }

  return normalized.toLowerCase();
};

const normalizePhoneForDuplicate = (value: string | null | undefined): string | null => {
  const normalized = normalizeNullableString(value);
  if (!normalized) {
    return null;
  }

  const digitsOnly = normalized.replace(/\D/g, '');
  if (digitsOnly.length === 0) {
    return null;
  }

  if (digitsOnly.startsWith('0084')) {
    return `84${digitsOnly.slice(4)}`;
  }

  if (digitsOnly.startsWith('84')) {
    return digitsOnly;
  }

  if (digitsOnly.startsWith('0')) {
    return `84${digitsOnly.slice(1)}`;
  }

  return digitsOnly;
};

const normalizeUrlForDuplicate = (value: string | null | undefined): string | null => {
  const normalized = normalizeNullableString(value);
  if (!normalized) {
    return null;
  }

  try {
    const url = new URL(normalized);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const pathname = url.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${pathname}`;
  } catch {
    return normalized
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/+$/, '');
  }
};

const extractZaloKey = (value: string | null | undefined): string | null => {
  const normalized = normalizeNullableString(value);
  if (!normalized) {
    return null;
  }

  try {
    const url = new URL(normalized);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host.includes('zalo.me') || host.includes('zaloapp.com')) {
      const keyParam = ['id', 'oaid', 'uid', 'phone']
        .map((key) => normalizeNullableString(url.searchParams.get(key)))
        .find((item): item is string => typeof item === 'string');
      if (keyParam) {
        return keyParam.toLowerCase();
      }
    }

    const segments = url.pathname
      .split('/')
      .map((segment) => segment.trim())
      .filter((segment) => segment.length > 0);
    if (segments.length > 0) {
      return segments[segments.length - 1].toLowerCase();
    }

    return normalizeUrlForDuplicate(normalized);
  } catch {
    return normalizeUrlForDuplicate(normalized);
  }
};

type StoreDuplicateIdentity = {
  nameNorm: string;
  ownerEmailNorm: string | null;
  phoneNorm: string | null;
  facebookLinkNorm: string | null;
  messengerLinkNorm: string | null;
  zaloKey: string | null;
};

type StrongDuplicateCase =
  | 'name_owner_email'
  | 'name_phone'
  | 'name_facebook_or_messenger'
  | 'name_zalo_qr';

const duplicateCaseMessage: Record<StrongDuplicateCase, string> = {
  name_owner_email: 'name + owner_email',
  name_phone: 'name + phone',
  name_facebook_or_messenger: 'name + facebook/messenger',
  name_zalo_qr: 'name + zalo_qr_url',
};

export type StoreSysView = {
  id: string;
  name: string;
  slug: string;
  publicId: string;
  plan_type: 'standard' | 'plus';
  plus_start_date: string | null;
  plus_end_date: string | null;
  status: 'active' | 'suspended';
  owner_email: string | null;
  public_url: string;
  created_at: string;
  updated_at: string;
  description: string | null;
  phone: string | null;
  logo_url: string | null;
  google_map: string | null;
  zalo_qr_url: string | null;
  facebook_link: string | null;
  messenger_link: string | null;
};

export type StoresListResult = {
  items: StoreSysView[];
  total: number;
};

export type StoreServiceConfig = {
  shopBaseUrl?: string;
  cdnBaseUrl?: string;
};

export type CategoryView = {
  id: string;
  store_id: string;
  name: string;
  is_visible: 0 | 1;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ServiceView = {
  id: string;
  store_id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_type: 'price' | 'contact';
  price_value: number | null;
  thumbnail_url: string | null;
  is_visible: 0 | 1;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type CategoryWithServicesView = CategoryView & {
  services: ServiceView[];
};

export type MenuView = {
  store: StoreSysView;
  categories: CategoryWithServicesView[];
};

export type BatchCreateServicesResponse = {
  created: ServiceView[];
};

export type PromotionView = {
  store_id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  is_active: 0 | 1;
  created_at: string;
  updated_at: string;
};

export type StoreMessageTemplateView = {
  store_id: string;
  template_text: string;
  created_at: string;
  updated_at: string;
};

export type StoreImageView = {
  id: string;
  store_id: string;
  image_url: string;
  sort_order: number;
  created_at: string;
};

export type StoreImagesListResult = {
  items: StoreImageView[];
  total: number;
};

export type BatchCreateStoreImagesResponse = {
  created: StoreImageView[];
};

export class StoresService {
  constructor(
    private readonly repository: SysApiRepository,
    private readonly config: StoreServiceConfig = {}
  ) {}

  private toStoreSysView(row: StoreSysRow): StoreSysView {
    const baseUrl = normalizeShopBaseUrl(this.config.shopBaseUrl);
    const cdnBaseUrl = normalizeCdnBaseUrl(this.config.cdnBaseUrl);

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      publicId: row.public_id,
      plan_type: row.plan_type,
      plus_start_date: row.plus_start_date,
      plus_end_date: row.plus_end_date,
      status: row.status,
      owner_email: row.owner_email,
      public_url: `${baseUrl}/${row.slug}-${row.public_id}`,
      created_at: row.created_at,
      updated_at: row.updated_at,
      description: row.description,
      phone: row.phone,
      logo_url: toCdnAssetUrl(cdnBaseUrl, row.logo_url),
      google_map: row.google_map,
      zalo_qr_url: row.zalo_qr_url,
      facebook_link: row.facebook_link,
      messenger_link: row.messenger_link,
    };
  }

  private toCategoryView(row: CategoryRow): CategoryView {
    return {
      id: row.id,
      store_id: row.store_id,
      name: row.name,
      is_visible: row.is_visible === 1 ? 1 : 0,
      sort_order: row.sort_order,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  private toServiceView(
    row: {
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
    }
  ): ServiceView {
    const cdnBaseUrl = normalizeCdnBaseUrl(this.config.cdnBaseUrl);

    return {
      id: row.id,
      store_id: row.store_id,
      category_id: row.category_id,
      name: row.name,
      description: row.description,
      price_type: row.price_type,
      price_value: row.price_value,
      thumbnail_url: toCdnAssetUrl(cdnBaseUrl, row.thumbnail_url),
      is_visible: row.is_visible === 1 ? 1 : 0,
      sort_order: row.sort_order,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  private toPromotionView(row: PromotionRow): PromotionView {
    return {
      store_id: row.store_id,
      title: row.title,
      description: row.description,
      start_date: row.start_date,
      end_date: row.end_date,
      is_active: row.is_active === 1 ? 1 : 0,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  private toStoreImageView(row: StoreImageRow): StoreImageView {
    const cdnBaseUrl = normalizeCdnBaseUrl(this.config.cdnBaseUrl);

    return {
      id: row.id,
      store_id: row.store_id,
      image_url: toCdnAssetUrl(cdnBaseUrl, row.image_url) ?? '',
      sort_order: row.sort_order,
      created_at: row.created_at,
    };
  }

  private toStoreMessageTemplateView(row: MessageTemplateRow): StoreMessageTemplateView {
    return {
      store_id: row.store_id,
      template_text: row.template_text,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  private async ensureStoreExists(storeId: string): Promise<void> {
    const exists = await this.repository.storeExists(storeId);
    if (!exists) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Store not found.',
        status: 404,
      });
    }
  }

  private async ensureMerchantOwner(ownerEmail: string, now: string): Promise<string> {
    const existing = await this.repository.findMerchantUserByEmail(ownerEmail);
    if (existing) {
      return existing.id;
    }

    const input: CreateMerchantUserInput = {
      id: crypto.randomUUID(),
      email: ownerEmail,
      password_hash: await hashPassword(crypto.randomUUID()),
      status: 'active',
      created_at: now,
      updated_at: now,
    };

    try {
      await this.repository.createMerchantUser(input);
      return input.id;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const user = await this.repository.findMerchantUserByEmail(ownerEmail);
        if (user) {
          return user.id;
        }
      }

      throw error;
    }
  }

  private ensurePlusDateRange(
    planType: 'standard' | 'plus',
    plusStartDate: string | null,
    plusEndDate: string | null
  ): { plusStartDate: string | null; plusEndDate: string | null } {
    if (planType === 'standard') {
      return {
        plusStartDate: null,
        plusEndDate: null,
      };
    }

    if (!plusStartDate || !plusEndDate) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid request body.',
        status: 422,
        details: [
          {
            field: 'plus_end_date',
            message: 'plus_start_date and plus_end_date are required for plus plan.',
          },
        ],
      });
    }

    if (Date.parse(plusStartDate) > Date.parse(plusEndDate)) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid request body.',
        status: 422,
        details: [
          {
            field: 'plus_end_date',
            message: 'Must be >= plus_start_date.',
          },
        ],
      });
    }

    return {
      plusStartDate,
      plusEndDate,
    };
  }

  private toStoreDuplicateIdentity(input: {
    name: string;
    owner_email: string | null;
    phone: string | null;
    facebook_link: string | null;
    messenger_link: string | null;
    zalo_qr_url: string | null;
  }): StoreDuplicateIdentity {
    return {
      nameNorm: normalizeNameForDuplicate(input.name),
      ownerEmailNorm: normalizeEmailForDuplicate(input.owner_email),
      phoneNorm: normalizePhoneForDuplicate(input.phone),
      facebookLinkNorm: normalizeUrlForDuplicate(input.facebook_link),
      messengerLinkNorm: normalizeUrlForDuplicate(input.messenger_link),
      zaloKey: extractZaloKey(input.zalo_qr_url),
    };
  }

  private detectStrongDuplicateCase(
    candidate: StoreDuplicateIdentity,
    target: StoreDuplicateIdentity
  ): StrongDuplicateCase | null {
    if (candidate.nameNorm !== target.nameNorm) {
      return null;
    }

    if (
      candidate.ownerEmailNorm &&
      target.ownerEmailNorm &&
      candidate.ownerEmailNorm === target.ownerEmailNorm
    ) {
      return 'name_owner_email';
    }

    if (candidate.phoneNorm && target.phoneNorm && candidate.phoneNorm === target.phoneNorm) {
      return 'name_phone';
    }

    if (
      candidate.facebookLinkNorm &&
      target.facebookLinkNorm &&
      candidate.facebookLinkNorm === target.facebookLinkNorm
    ) {
      return 'name_facebook_or_messenger';
    }

    if (
      candidate.messengerLinkNorm &&
      target.messengerLinkNorm &&
      candidate.messengerLinkNorm === target.messengerLinkNorm
    ) {
      return 'name_facebook_or_messenger';
    }

    if (candidate.zaloKey && target.zaloKey && candidate.zaloKey === target.zaloKey) {
      return 'name_zalo_qr';
    }

    return null;
  }

  private async assertNoStrongDuplicateStore(input: {
    name: string;
    owner_email: string | null;
    phone: string | null;
    facebook_link: string | null;
    messenger_link: string | null;
    zalo_qr_url: string | null;
    excludeStoreId?: string;
  }): Promise<void> {
    const candidates = await this.repository.listStoreDuplicateCandidates(
      input.name,
      input.excludeStoreId
    );

    if (candidates.length === 0) {
      return;
    }

    const targetIdentity = this.toStoreDuplicateIdentity(input);
    for (const candidate of candidates) {
      const candidateIdentity = this.toStoreDuplicateIdentity(candidate);
      const matchCase = this.detectStrongDuplicateCase(candidateIdentity, targetIdentity);
      if (!matchCase) {
        continue;
      }

      const duplicateCandidate = candidate as StoreDuplicateCandidateRow;
      throw new AppError({
        code: ERROR_CODES.CONFLICT,
        message: 'Store already exists (strong match).',
        status: 409,
        details: [
          {
            field: 'name',
            message: `Strong match by ${duplicateCaseMessage[matchCase]} with store id ${duplicateCandidate.id}.`,
          },
        ],
      });
    }
  }

  async list(query: StoresListQuery): Promise<StoresListResult> {
    const [rows, total] = await Promise.all([
      this.repository.listStores(query),
      this.repository.countStores(query),
    ]);

    return {
      items: rows.map((row) => this.toStoreSysView(row)),
      total,
    };
  }

  async getById(id: string): Promise<StoreSysView> {
    const store = await this.repository.findStoreById(id);
    if (!store) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Store not found.',
        status: 404,
      });
    }

    return this.toStoreSysView(store);
  }

  async create(input: CreateStoreRequest): Promise<StoreSysView> {
    const now = new Date().toISOString();
    const plusStartDate = normalizeIsoDate('plus_start_date', input.plus_start_date);
    const plusEndDate = normalizeIsoDate('plus_end_date', input.plus_end_date);
    const normalizedDates = this.ensurePlusDateRange(
      input.plan_type,
      plusStartDate,
      plusEndDate
    );

    await this.assertNoStrongDuplicateStore({
      name: input.name,
      owner_email: input.owner_email,
      phone: null,
      facebook_link: null,
      messenger_link: null,
      zalo_qr_url: null,
    });

    const ownerId = await this.ensureMerchantOwner(input.owner_email, now);
    const storeId = crypto.randomUUID();
    let createdStore = false;

    for (
      let attempt = 0;
      attempt < PUBLIC_ID_GENERATION_RETRY_LIMIT && !createdStore;
      attempt += 1
    ) {
      try {
        await this.repository.createStore({
          id: storeId,
          name: input.name.trim(),
          slug: toSlug(input.name),
          public_id: randomPublicId(),
          plan_type: input.plan_type,
          plus_start_date: normalizedDates.plusStartDate,
          plus_end_date: normalizedDates.plusEndDate,
          status: 'active',
          logo_url: null,
          description: null,
          phone: null,
          address: null,
          google_map: null,
          zalo_qr_url: null,
          facebook_link: null,
          messenger_link: null,
          created_at: now,
          updated_at: now,
        });
        createdStore = true;
      } catch (error) {
        if (isStorePublicIdConflictError(error)) {
          continue;
        }

        if (isUniqueConstraintError(error)) {
          throw new AppError({
            code: ERROR_CODES.CONFLICT,
            message: 'Store already exists.',
            status: 409,
          });
        }

        throw error;
      }
    }

    if (!createdStore) {
      throw new AppError({
        code: ERROR_CODES.CONFLICT,
        message: 'Failed to generate unique publicId.',
        status: 409,
      });
    }

    await this.repository.replaceStoreOwner(storeId, ownerId, now);
    return this.getById(storeId);
  }

  async update(id: string, input: UpdateStoreRequest): Promise<StoreSysView> {
    const current = await this.repository.findStoreById(id);
    if (!current) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Store not found.',
        status: 404,
      });
    }

    let nextName = current.name;
    if (hasOwn(input, 'name') && typeof input.name === 'string') {
      nextName = input.name.trim();
    }
    const nextPlanType = input.plan_type ?? current.plan_type;
    const nextStatus = input.status ?? current.status;

    const nextPlusStartDate = hasOwn(input, 'plus_start_date')
      ? normalizeIsoDate('plus_start_date', input.plus_start_date ?? null)
      : current.plus_start_date;
    const nextPlusEndDate = hasOwn(input, 'plus_end_date')
      ? normalizeIsoDate('plus_end_date', input.plus_end_date ?? null)
      : current.plus_end_date;

    const normalizedDates = this.ensurePlusDateRange(
      nextPlanType,
      nextPlusStartDate,
      nextPlusEndDate
    );

    const nextDescription = hasOwn(input, 'description')
      ? normalizeNullableString(input.description ?? null)
      : current.description;
    const nextPhone = hasOwn(input, 'phone')
      ? normalizeNullableString(input.phone ?? null)
      : current.phone;
    const nextLogoUrl = hasOwn(input, 'logo_url')
      ? normalizeNullableString(input.logo_url ?? null)
      : current.logo_url;
    const nextGoogleMap = hasOwn(input, 'google_map')
      ? normalizeNullableString(input.google_map ?? null)
      : current.google_map;
    const nextZaloQrUrl = hasOwn(input, 'zalo_qr_url')
      ? normalizeNullableString(input.zalo_qr_url ?? null)
      : current.zalo_qr_url;
    const nextFacebookLink = hasOwn(input, 'facebook_link')
      ? normalizeNullableString(input.facebook_link ?? null)
      : current.facebook_link;
    const nextMessengerLink = hasOwn(input, 'messenger_link')
      ? normalizeNullableString(input.messenger_link ?? null)
      : current.messenger_link;

    await this.assertNoStrongDuplicateStore({
      name: nextName,
      owner_email: current.owner_email,
      phone: nextPhone,
      facebook_link: nextFacebookLink,
      messenger_link: nextMessengerLink,
      zalo_qr_url: nextZaloQrUrl,
      excludeStoreId: id,
    });

    try {
      await this.repository.updateStore({
        id,
        name: nextName,
        plan_type: nextPlanType,
        plus_start_date: normalizedDates.plusStartDate,
        plus_end_date: normalizedDates.plusEndDate,
        status: nextStatus,
        logo_url: nextLogoUrl,
        description: nextDescription,
        phone: nextPhone,
        address: current.address,
        google_map: nextGoogleMap,
        zalo_qr_url: nextZaloQrUrl,
        facebook_link: nextFacebookLink,
        messenger_link: nextMessengerLink,
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new AppError({
          code: ERROR_CODES.CONFLICT,
          message: 'Store update conflicts with existing data.',
          status: 409,
        });
      }

      throw error;
    }

    return this.getById(id);
  }

  async setOwner(id: string, input: SetStoreOwnerRequest): Promise<StoreSysView> {
    await this.ensureStoreExists(id);

    const now = new Date().toISOString();
    const ownerId = await this.ensureMerchantOwner(input.owner_email, now);
    await this.repository.replaceStoreOwner(id, ownerId, now);

    return this.getById(id);
  }

  async getMenu(storeId: string): Promise<MenuView> {
    const [store, categories, services] = await Promise.all([
      this.getById(storeId),
      this.repository.listCategoriesByStoreId(storeId),
      this.repository.listServicesByStoreId(storeId),
    ]);

    const mappedServices = services.map((item) => this.toServiceView(item));
    const grouped = categories.map((category) => {
      const categoryView = this.toCategoryView(category);
      return {
        ...categoryView,
        services: mappedServices.filter((service) => service.category_id === category.id),
      };
    });

    return {
      store,
      categories: grouped,
    };
  }

  async createCategory(storeId: string, input: CreateCategoryRequest): Promise<CategoryView> {
    await this.ensureStoreExists(storeId);

    const now = new Date().toISOString();
    const categoryId = crypto.randomUUID();
    try {
      await this.repository.createCategory({
        id: categoryId,
        store_id: storeId,
        name: input.name.trim(),
        is_visible: input.is_visible ?? 1,
        sort_order: input.sort_order ?? 0,
        created_at: now,
        updated_at: now,
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new AppError({
          code: ERROR_CODES.CONFLICT,
          message: 'Category already exists.',
          status: 409,
        });
      }
      throw error;
    }

    const created = await this.repository.findCategoryById(storeId, categoryId);
    if (!created) {
      throw new AppError({
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Failed to create category.',
        status: 500,
      });
    }

    return this.toCategoryView(created);
  }

  async updateCategory(
    storeId: string,
    categoryId: string,
    input: UpdateCategoryRequest
  ): Promise<CategoryView> {
    await this.ensureStoreExists(storeId);
    const current = await this.repository.findCategoryById(storeId, categoryId);
    if (!current) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Category not found.',
        status: 404,
      });
    }

    const nextName =
      hasOwn(input, 'name') && typeof input.name === 'string'
        ? input.name.trim()
        : current.name;
    const nextVisible =
      hasOwn(input, 'is_visible') && typeof input.is_visible === 'number'
        ? input.is_visible
        : current.is_visible;
    const nextSortOrder =
      hasOwn(input, 'sort_order') && typeof input.sort_order === 'number'
        ? input.sort_order
        : current.sort_order;

    try {
      await this.repository.updateCategory({
        id: categoryId,
        store_id: storeId,
        name: nextName,
        is_visible: nextVisible,
        sort_order: nextSortOrder,
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new AppError({
          code: ERROR_CODES.CONFLICT,
          message: 'Category update conflicts with existing data.',
          status: 409,
        });
      }
      throw error;
    }

    const updated = await this.repository.findCategoryById(storeId, categoryId);
    if (!updated) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Category not found.',
        status: 404,
      });
    }

    return this.toCategoryView(updated);
  }

  async batchCreateServices(
    storeId: string,
    categoryId: string,
    input: BatchCreateServicesRequest
  ): Promise<BatchCreateServicesResponse> {
    await this.ensureStoreExists(storeId);
    const category = await this.repository.findCategoryById(storeId, categoryId);
    if (!category) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Category not found.',
        status: 404,
      });
    }

    const now = new Date().toISOString();
    const items: CreateServiceInput[] = input.items.map((item) => ({
      id: crypto.randomUUID(),
      store_id: storeId,
      category_id: categoryId,
      name: item.name.trim(),
      description: normalizeNullableString(item.description ?? null),
      price_type: item.price_type,
      price_value: item.price_type === 'contact' ? null : (item.price_value ?? null),
      thumbnail_url: normalizeNullableString(item.thumbnail_url ?? null),
      is_visible: item.is_visible ?? 1,
      sort_order: item.sort_order ?? 0,
      created_at: now,
      updated_at: now,
    }));

    try {
      await this.repository.createServices(items);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new AppError({
          code: ERROR_CODES.CONFLICT,
          message: 'Service conflicts with existing data.',
          status: 409,
        });
      }
      throw error;
    }

    const createdRows = await this.repository.findServicesByIds(
      storeId,
      items.map((item) => item.id)
    );

    return {
      created: createdRows.map((item) => this.toServiceView(item)),
    };
  }

  async updateService(
    storeId: string,
    serviceId: string,
    input: UpdateServiceRequest
  ): Promise<ServiceView> {
    await this.ensureStoreExists(storeId);
    const current = await this.repository.findServiceById(storeId, serviceId);
    if (!current) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Service not found.',
        status: 404,
      });
    }

    let nextCategoryId = current.category_id;
    if (hasOwn(input, 'category_id') && typeof input.category_id === 'string') {
      nextCategoryId = input.category_id.trim();
      const category = await this.repository.findCategoryById(storeId, nextCategoryId);
      if (!category) {
        throw new AppError({
          code: ERROR_CODES.NOT_FOUND,
          message: 'Category not found.',
          status: 404,
        });
      }
    }

    const nextName =
      hasOwn(input, 'name') && typeof input.name === 'string'
        ? input.name.trim()
        : current.name;
    const nextDescription = hasOwn(input, 'description')
      ? normalizeNullableString(input.description ?? null)
      : current.description;
    const nextPriceType =
      hasOwn(input, 'price_type') && typeof input.price_type === 'string'
        ? input.price_type
        : current.price_type;
    const nextPriceValue = hasOwn(input, 'price_value')
      ? input.price_value ?? null
      : current.price_value;
    const normalizedPriceValue = nextPriceType === 'contact' ? null : nextPriceValue;
    const nextThumbnailUrl = hasOwn(input, 'thumbnail_url')
      ? normalizeNullableString(input.thumbnail_url ?? null)
      : current.thumbnail_url;
    const nextVisible =
      hasOwn(input, 'is_visible') && typeof input.is_visible === 'number'
        ? input.is_visible
        : current.is_visible;
    const nextSortOrder =
      hasOwn(input, 'sort_order') && typeof input.sort_order === 'number'
        ? input.sort_order
        : current.sort_order;

    if (nextPriceType === 'price' && normalizedPriceValue === null) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid request body.',
        status: 422,
        details: [
          {
            field: 'price_value',
            message: 'price_value is required when price_type=price.',
          },
        ],
      });
    }

    try {
      await this.repository.updateService({
        id: serviceId,
        store_id: storeId,
        category_id: nextCategoryId,
        name: nextName,
        description: nextDescription,
        price_type: nextPriceType,
        price_value: normalizedPriceValue,
        thumbnail_url: nextThumbnailUrl,
        is_visible: nextVisible,
        sort_order: nextSortOrder,
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new AppError({
          code: ERROR_CODES.CONFLICT,
          message: 'Service update conflicts with existing data.',
          status: 409,
        });
      }
      throw error;
    }

    const updated = await this.repository.findServiceById(storeId, serviceId);
    if (!updated) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Service not found.',
        status: 404,
      });
    }

    return this.toServiceView(updated);
  }

  async getPromotion(storeId: string): Promise<PromotionView> {
    await this.ensureStoreExists(storeId);
    const promotion = await this.repository.findPromotionByStoreId(storeId);
    if (!promotion) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Promotion not found.',
        status: 404,
      });
    }

    return this.toPromotionView(promotion);
  }

  async upsertPromotion(
    storeId: string,
    input: UpsertPromotionRequest
  ): Promise<PromotionView> {
    await this.ensureStoreExists(storeId);

    const now = new Date().toISOString();
    await this.repository.upsertPromotion({
      store_id: storeId,
      title: input.title.trim(),
      description: input.description.trim(),
      start_date: input.start_date,
      end_date: input.end_date,
      is_active: input.is_active,
      created_at: now,
      updated_at: now,
    });

    return this.getPromotion(storeId);
  }

  async getStoreMessageTemplate(storeId: string): Promise<StoreMessageTemplateView> {
    await this.ensureStoreExists(storeId);

    const template = await this.repository.findMessageTemplateByStoreId(storeId);
    if (!template) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Message template not found.',
        status: 404,
      });
    }

    return this.toStoreMessageTemplateView(template);
  }

  async upsertStoreMessageTemplate(
    storeId: string,
    input: UpsertStoreMessageTemplateRequest
  ): Promise<StoreMessageTemplateView> {
    await this.ensureStoreExists(storeId);

    const now = new Date().toISOString();
    const templateText =
      normalizeNullableString(input.template_text ?? null) ?? DEFAULT_STORE_MESSAGE_TEMPLATE;

    await this.repository.upsertMessageTemplate({
      store_id: storeId,
      template_text: templateText,
      created_at: now,
      updated_at: now,
    });

    const template = await this.repository.findMessageTemplateByStoreId(storeId);
    if (!template) {
      throw new AppError({
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Failed to upsert message template.',
        status: 500,
      });
    }

    return this.toStoreMessageTemplateView(template);
  }

  async listStoreImages(storeId: string): Promise<StoreImagesListResult> {
    await this.ensureStoreExists(storeId);
    const rows = await this.repository.listStoreImages(storeId);

    return {
      items: rows.map((row) => this.toStoreImageView(row)),
      total: rows.length,
    };
  }

  async createStoreImages(
    storeId: string,
    input: CreateStoreImagesRequest
  ): Promise<BatchCreateStoreImagesResponse> {
    await this.ensureStoreExists(storeId);

    const existingCount = await this.repository.countStoreImages(storeId);
    if (existingCount + input.items.length > 3) {
      throw new AppError({
        code: ERROR_CODES.CONFLICT,
        message: 'Total store images must be <= 3.',
        status: 409,
      });
    }

    const existingImages = await this.repository.listStoreImages(storeId);
    const maxSortOrder = existingImages.reduce(
      (max, item) => (item.sort_order > max ? item.sort_order : max),
      -1
    );

    const now = new Date().toISOString();
    const newRows: CreateStoreImageInput[] = input.items.map((item, index) => ({
      id: crypto.randomUUID(),
      store_id: storeId,
      image_url: item.image_url.trim(),
      sort_order:
        typeof item.sort_order === 'number' ? item.sort_order : maxSortOrder + index + 1,
      created_at: now,
    }));

    await this.repository.createStoreImages(newRows);

    const createdRows = await this.repository.findStoreImagesByIds(
      storeId,
      newRows.map((row) => row.id)
    );

    return {
      created: createdRows.map((row) => this.toStoreImageView(row)),
    };
  }

  async reorderStoreImages(
    storeId: string,
    input: ReorderStoreImagesRequest
  ): Promise<StoreImagesListResult> {
    await this.ensureStoreExists(storeId);

    const targetIds = input.items.map((item) => item.id);
    const existingRows = await this.repository.findStoreImagesByIds(storeId, targetIds);
    if (existingRows.length !== targetIds.length) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Store image not found.',
        status: 404,
      });
    }

    for (const item of input.items) {
      await this.repository.updateStoreImageSortOrder(
        storeId,
        item.id,
        item.sort_order
      );
    }

    return this.listStoreImages(storeId);
  }

  async deleteStoreImage(storeId: string, imageId: string): Promise<void> {
    await this.ensureStoreExists(storeId);

    const existing = await this.repository.findStoreImageById(storeId, imageId);
    if (!existing) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Store image not found.',
        status: 404,
      });
    }

    await this.repository.deleteStoreImage(storeId, imageId);
  }
}

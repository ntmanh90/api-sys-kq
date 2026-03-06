import { AppError, ERROR_CODES } from '../../core/http/errors';
import type { SysApiRepository } from '../../db/repositories';
import type { UploadFields, UploadScope } from './uploads.schemas';

const QUALITY = 80;

const scopeResizeProfile: Record<UploadScope, ImageTransform> = {
  'store.logo': {
    width: 160,
    height: 160,
    fit: 'contain',
  },
  'service.thumb': {
    width: 750,
    height: 750,
    fit: 'cover',
    gravity: 'center',
  },
  'store.image': {
    width: 850,
  },
};

const contentTypeToFormat = {
  'image/jpeg': { format: 'image/jpeg', ext: 'jpg' },
  'image/png': { format: 'image/png', ext: 'png' },
  'image/webp': { format: 'image/webp', ext: 'webp' },
} as const;

type AllowedContentType = keyof typeof contentTypeToFormat;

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

const toCdnUrl = (cdnBaseUrl: string | undefined, objectKey: string): string => {
  if (!cdnBaseUrl) {
    return objectKey;
  }

  return `${cdnBaseUrl}/${objectKey.replace(/^\/+/, '')}`;
};

const ensureAllowedContentType = (contentTypeRaw: string): AllowedContentType => {
  const normalized = contentTypeRaw.trim().toLowerCase();
  if (normalized in contentTypeToFormat) {
    return normalized as AllowedContentType;
  }

  throw new AppError({
    code: ERROR_CODES.VALIDATION_ERROR,
    message: 'Invalid request body.',
    status: 422,
    details: [
      {
        field: 'file',
        message: 'Unsupported content-type. Allowed: image/jpeg, image/png, image/webp.',
      },
    ],
  });
};

const buildObjectKey = (
  scope: UploadScope,
  storeId: string,
  serviceId: string | undefined,
  ext: string
): string => {
  const fileName = `${crypto.randomUUID()}.${ext}`;
  if (scope === 'store.logo') {
    return `stores/${storeId}/logo/${fileName}`;
  }

  if (scope === 'store.image') {
    return `stores/${storeId}/images/${fileName}`;
  }

  if (!serviceId) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: [
        {
          field: 'serviceId',
          message: 'serviceId is required when scope=service.thumb.',
        },
      ],
    });
  }

  return `stores/${storeId}/services/${serviceId}/thumb/${fileName}`;
};

const tryDeleteR2Object = async (bucket: R2Bucket, key: string | null): Promise<void> => {
  if (!key || /^https?:\/\//i.test(key)) {
    return;
  }

  try {
    await bucket.delete(key);
  } catch {
    // Best-effort cleanup for stale objects.
  }
};

export type UploadServiceConfig = {
  cdnBaseUrl?: string;
};

export type UploadRequestContext = {
  requestId?: string;
};

export type UploadResult = {
  scope: UploadScope;
  storeId: string;
  serviceId: string | null;
  objectKey: string;
  url: string;
  contentType: string;
  fileSize: number;
  image?: {
    id: string;
    sort_order: number;
    created_at: string;
  };
};

export class UploadsService {
  constructor(
    private readonly repository: SysApiRepository,
    private readonly bucket: R2Bucket,
    private readonly images: ImagesBinding,
    private readonly config: UploadServiceConfig = {}
  ) {}

  private logUpload(
    event: string,
    payload: Record<string, unknown>,
    requestId?: string
  ): void {
    console.log(
      JSON.stringify({
        requestId,
        module: 'uploads',
        event,
        ...payload,
      })
    );
  }

  async upload(
    fields: UploadFields,
    file: File,
    context: UploadRequestContext = {}
  ): Promise<UploadResult> {
    const requestId = context.requestId;
    this.logUpload(
      'start',
      {
        scope: fields.scope,
        storeId: fields.storeId,
        serviceId: fields.serviceId ?? null,
        fileType: file.type,
        inputSize: file.size,
      },
      requestId
    );

    if (file.size <= 0) {
      this.logUpload('invalid_file_size', { inputSize: file.size }, requestId);
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid request body.',
        status: 422,
        details: [
          {
            field: 'file',
            message: 'File is required.',
          },
        ],
      });
    }

    const allowedContentType = ensureAllowedContentType(file.type);
    const outputConfig = contentTypeToFormat[allowedContentType];
    const objectKey = buildObjectKey(
      fields.scope,
      fields.storeId,
      fields.serviceId,
      outputConfig.ext
    );
    const now = new Date().toISOString();
    const cdnBaseUrl = normalizeCdnBaseUrl(this.config.cdnBaseUrl);
    this.logUpload(
      'validated_content_type',
      {
        allowedContentType,
        outputFormat: outputConfig.format,
        objectKey,
      },
      requestId
    );

    // Validate actual image bytes to reject non-image content.
    try {
      await this.images.info(file.stream());
      this.logUpload('validated_image_bytes', { objectKey }, requestId);
    } catch {
      this.logUpload('invalid_image_bytes', { objectKey }, requestId);
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid request body.',
        status: 422,
        details: [
          {
            field: 'file',
            message: 'Invalid image file.',
          },
        ],
      });
    }

    const transform = scopeResizeProfile[fields.scope];
    const transformed = await this.images
      .input(file.stream())
      .transform(transform)
      .output({
        format: outputConfig.format,
        quality: QUALITY,
        anim: false,
      });

    const transformedBytes = await new Response(transformed.image()).arrayBuffer();
    const transformedSize = transformedBytes.byteLength;
    this.logUpload(
      'transformed',
      {
        objectKey,
        transformedSize,
      },
      requestId
    );

    try {
      await this.bucket.put(objectKey, transformedBytes, {
        httpMetadata: {
          contentType: outputConfig.format,
        },
      });
      this.logUpload(
        'r2_put_success',
        {
          objectKey,
          contentType: outputConfig.format,
          transformedSize,
        },
        requestId
      );
    } catch (error) {
      this.logUpload(
        'r2_put_failed',
        {
          objectKey,
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        requestId
      );
      throw error;
    }

    if (fields.scope === 'store.logo') {
      const result = await this.completeStoreLogoUpload(
        fields,
        objectKey,
        outputConfig.format,
        transformedSize,
        cdnBaseUrl,
        now
      );
      this.logUpload('completed', { scope: fields.scope, objectKey }, requestId);
      return result;
    }

    if (fields.scope === 'service.thumb') {
      const result = await this.completeServiceThumbUpload(
        fields,
        objectKey,
        outputConfig.format,
        transformedSize,
        cdnBaseUrl,
        now
      );
      this.logUpload('completed', { scope: fields.scope, objectKey }, requestId);
      return result;
    }

    const result = await this.completeStoreImageUpload(
      fields,
      objectKey,
      outputConfig.format,
      transformedSize,
      cdnBaseUrl,
      now
    );
    this.logUpload('completed', { scope: fields.scope, objectKey }, requestId);
    return result;
  }

  private async completeStoreLogoUpload(
    fields: UploadFields,
    objectKey: string,
    contentType: string,
    fileSize: number,
    cdnBaseUrl: string | undefined,
    now: string
  ): Promise<UploadResult> {
    const store = await this.repository.findStoreById(fields.storeId);
    if (!store) {
      await tryDeleteR2Object(this.bucket, objectKey);
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Store not found.',
        status: 404,
      });
    }

    const oldLogoKey = store.logo_url;
    try {
      await this.repository.updateStoreLogoUrl(fields.storeId, objectKey, now);
    } catch (error) {
      await tryDeleteR2Object(this.bucket, objectKey);
      throw error;
    }

    await tryDeleteR2Object(this.bucket, oldLogoKey);

    return {
      scope: fields.scope,
      storeId: fields.storeId,
      serviceId: null,
      objectKey,
      url: toCdnUrl(cdnBaseUrl, objectKey),
      contentType,
      fileSize,
    };
  }

  private async completeServiceThumbUpload(
    fields: UploadFields,
    objectKey: string,
    contentType: string,
    fileSize: number,
    cdnBaseUrl: string | undefined,
    now: string
  ): Promise<UploadResult> {
    if (!fields.serviceId) {
      await tryDeleteR2Object(this.bucket, objectKey);
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid request body.',
        status: 422,
        details: [
          {
            field: 'serviceId',
            message: 'serviceId is required when scope=service.thumb.',
          },
        ],
      });
    }

    const service = await this.repository.findServiceById(fields.storeId, fields.serviceId);
    if (!service) {
      await tryDeleteR2Object(this.bucket, objectKey);
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Service not found.',
        status: 404,
      });
    }

    const oldThumbnailKey = service.thumbnail_url;
    try {
      await this.repository.updateServiceThumbnailUrl(
        fields.storeId,
        fields.serviceId,
        objectKey,
        now
      );
    } catch (error) {
      await tryDeleteR2Object(this.bucket, objectKey);
      throw error;
    }

    await tryDeleteR2Object(this.bucket, oldThumbnailKey);

    return {
      scope: fields.scope,
      storeId: fields.storeId,
      serviceId: fields.serviceId,
      objectKey,
      url: toCdnUrl(cdnBaseUrl, objectKey),
      contentType,
      fileSize,
    };
  }

  private async completeStoreImageUpload(
    fields: UploadFields,
    objectKey: string,
    contentType: string,
    fileSize: number,
    cdnBaseUrl: string | undefined,
    now: string
  ): Promise<UploadResult> {
    const storeExists = await this.repository.storeExists(fields.storeId);
    if (!storeExists) {
      await tryDeleteR2Object(this.bucket, objectKey);
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Store not found.',
        status: 404,
      });
    }

    const existingImages = await this.repository.listStoreImages(fields.storeId);
    if (existingImages.length >= 3) {
      await tryDeleteR2Object(this.bucket, objectKey);
      throw new AppError({
        code: ERROR_CODES.CONFLICT,
        message: 'Total store images must be <= 3.',
        status: 409,
      });
    }

    const nextSortOrder = existingImages.reduce(
      (max, item) => (item.sort_order > max ? item.sort_order : max),
      -1
    ) + 1;

    const imageId = crypto.randomUUID();
    try {
      await this.repository.createStoreImages([
        {
          id: imageId,
          store_id: fields.storeId,
          image_url: objectKey,
          sort_order: nextSortOrder,
          created_at: now,
        },
      ]);
    } catch (error) {
      await tryDeleteR2Object(this.bucket, objectKey);
      throw error;
    }

    return {
      scope: fields.scope,
      storeId: fields.storeId,
      serviceId: null,
      objectKey,
      url: toCdnUrl(cdnBaseUrl, objectKey),
      contentType,
      fileSize,
      image: {
        id: imageId,
        sort_order: nextSortOrder,
        created_at: now,
      },
    };
  }
}

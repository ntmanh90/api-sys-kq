import type { Context } from 'hono';

export type ApiDataResponse<TData> = {
  data: TData;
};

export type ApiPageMeta = {
  page: number;
  pageSize: number;
  total: number;
};

export type ApiPagedResponse<TData> = {
  data: TData;
  meta: ApiPageMeta;
};

export const ok = <TData>(c: Context, data: TData): Response => {
  return c.json(
    {
      data,
    },
    200
  );
};

export const created = <TData>(c: Context, data: TData): Response => {
  return c.json(
    {
      data,
    },
    201
  );
};

export const paged = <TData>(
  c: Context,
  data: TData,
  meta: ApiPageMeta
): Response => {
  return c.json(
    {
      data,
      meta,
    },
    200
  );
};

export const noContent = (c: Context): Response => {
  return c.body(null, 204);
};

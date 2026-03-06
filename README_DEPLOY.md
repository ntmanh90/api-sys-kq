# Deploy Guide - `api-sys.domain.com` (Cloudflare Workers + D1)

## 1) Muc tieu
- Worker: `kq-api-sys`
- Domain route: `api-sys.domain.com/*`
- D1 binding: `DB`
- Strict CORS: chi allow `https://sys.domain.com`

## 2) Cau hinh `wrangler.toml`
Tao/doi file `wrangler.toml`:

```toml
name = "kq-api-sys"
main = "src/index.ts"
compatibility_date = "2026-03-01"

routes = [
  { pattern = "api-sys.domain.com/*", zone_name = "domain.com" }
]

[vars]
CORS_ALLOWED_ORIGINS = "https://sys.domain.com"
CDN_BASE_URL = "https://cdn.domain.com"
JWT_ISSUER = "khachquen-sys"
JWT_AUDIENCE = "api-sys"
ACCESS_TOKEN_TTL_SECONDS = "3600"

[[d1_databases]]
binding = "DB"
database_name = "khach-quen-db"
database_id = "REPLACE_WITH_D1_DATABASE_ID"

[images]
binding = "IMAGES"

[[r2_buckets]]
binding = "MEDIA_BUCKET"
bucket_name = "REPLACE_WITH_R2_BUCKET_NAME"
preview_bucket_name = "REPLACE_WITH_R2_PREVIEW_BUCKET_NAME"
```

## 3) Secrets
Set secret production:

```bash
wrangler secret put SYS_JWT_SECRET
```

## 4) Local development
Tao `.dev.vars` tu `.dev.vars.example`, sau do chay:

```bash
wrangler dev
```

Noi dung `.dev.vars.example`:

```env
SYS_JWT_SECRET=4a3c0b8f9e7b6d45mndfie7c9d1e3f5b7a9c2e4f6d8b0a1c3e5f7
CORS_ALLOWED_ORIGINS=https://sys.domain.com
CDN_BASE_URL=https://cdn.domain.com
JWT_ISSUER=khachquen-sys
JWT_AUDIENCE=api-sys
ACCESS_TOKEN_TTL_SECONDS=3600
```

## 5) Deploy production
```bash
wrangler deploy
```

## 6) Verify nhanh sau deploy
```bash
curl -i -X OPTIONS https://api-sys.domain.com/health \
  -H "Origin: https://sys.domain.com" \
  -H "Access-Control-Request-Method: GET"
```

Ky vong:
- `Access-Control-Allow-Origin: https://sys.domain.com`
- Khong bat credential cho Bearer-token flow (`Access-Control-Allow-Credentials: false` hoac khong tra ve header nay)

## 7) Luu y bao mat
- Khong commit `.dev.vars`
- Khong hardcode `SYS_JWT_SECRET` trong source code
- Khong su dung `*` cho `Access-Control-Allow-Origin`

## 8) Luu y tuong thich voi code hien tai
Hien tai code dang doc `JWT_SECRET` va `CORS_ALLOWED_ORIGINS` trong `src/app/env.ts`.

Neu chua migrate source sang bo key moi (`SYS_JWT_SECRET`, `CORS_ALLOWED_ORIGINS`), can:
- Cap nhat source de doc key moi, hoac
- Set them ca hai bo key trong moi truong de tranh loi runtime.

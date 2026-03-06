```markdown
# Backend Request Flow & Architecture Overview

## 1. Tổng quan luồng xử lý

### Entry Point (`index.ts`)

Luồng bắt đầu tại **`index.ts`**.

1. Gọi `loadEnv()` để chuẩn bị cấu hình runtime.
2. Tạo application thông qua `createApp()`.
3. Mount các route:
   - `/docs` cho tài liệu API
   - `/v1` cho toàn bộ API chính.

---

### App Bootstrap (`createApp.ts`)

`createApp.ts` chịu trách nhiệm khởi tạo ứng dụng và đăng ký middleware.

**Thứ tự middleware:**

1. `requestId`
2. `logger`
3. `cors`

Ngoài ra còn đăng ký:

- `errorHandler` (global error handler)
- `notFound` (handler cho route không tồn tại)

---

### Router chính (`router.ts`)

Router chính định nghĩa các route API.

Ví dụ endpoint kiểm tra trạng thái hệ thống:

```

GET /v1/health

````

---

### Health Route (`health.routes.ts`)

Handler trả về response theo format chuẩn:

```json
{
  "data": ...
}
````

---

### API Documentation (`docs.routes.ts`)

Cung cấp OpenAPI và Swagger UI.

| Endpoint                 | Chức năng                 |
| ------------------------ | ------------------------- |
| `GET /docs/openapi.json` | Trả OpenAPI specification |
| `GET /docs`              | Render Swagger UI         |

---

# 2. Luồng Middleware

## requestId (`requestId.ts`)

Chức năng:

* Đọc header `X-Request-Id`
* Nếu không có thì tự generate

Sau đó:

* Set vào **context**
* Set vào **response header**

---

## logger (`logger.ts`)

Theo dõi request và log thông tin.

Các dữ liệu log:

* `requestId`
* `method`
* `path`
* `status`
* `durationMs`

Log được ghi dưới dạng **JSON**.

---

## cors (`cors.ts`)

Xử lý Cross-Origin Resource Sharing.

* Đọc whitelist từ `CORS_ALLOWED_ORIGINS`
* Nếu origin không hợp lệ → trả `403`
* Request `OPTIONS` → trả `204`

---

## errorHandler (`errorHandler.ts`)

Bắt và chuẩn hóa tất cả lỗi:

* `AppError`
* `HTTPException`
* Lỗi runtime thông thường

Format lỗi chuẩn:

```json
{
  "error": {
    "code": "...",
    "message": "...",
    "details": {}
  }
}
```

---

## notFound (`notFound.ts`)

Nếu route không tồn tại:

```
404 NOT_FOUND
```

---

# 3. HTTP Contract

## Success Response (`response.ts`)

Các helper chuẩn cho response:

| Function    | Mục đích               |
| ----------- | ---------------------- |
| `ok`        | 200 success            |
| `created`   | 201 created            |
| `paged`     | response có pagination |
| `noContent` | 204                    |

---

## Error Model (`errors.ts`)

Định nghĩa:

* `AppError`
* Bộ **error code chuẩn** của hệ thống

Format lỗi chuẩn:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {}
  }
}
```

---

# 4. Authentication Framework

## JWT (`jwt.ts`)

Hệ thống sử dụng JWT với:

* Algorithm: **HS256**

Các kiểm tra:

* `exp`
* `nbf`
* `iss`
* `aud`

---

## Password (`password.ts`)

Xử lý password:

* `hash()` — bcryptjs
* `verify()`

---

## JWT Middleware (`jwtAuth.ts`)

Đọc header:

```
Authorization: Bearer <token>
```

Sau đó:

1. Verify token
2. Set `jwtPayload` vào **context**

---

## Context Typing (`hono.ts`)

Định nghĩa kiểu dữ liệu cho context của Hono:

* requestId
* jwtPayload
* env
* db

---

# 5. Database & Repository

## D1 Wrapper (`d1.ts`)

Wrapper typed cho **Cloudflare D1**.

Các method:

| Method    | Chức năng        |
| --------- | ---------------- |
| `all()`   | trả nhiều record |
| `first()` | trả 1 record     |
| `run()`   | execute query    |
| `batch()` | batch queries    |

Ngoài ra có các helper functions hỗ trợ query.

---

## Base Repository (`base.repository.ts`)

Base class cho repository.

Chứa:

* common query logic
* helper methods

---

## Example Repository (`system.repository.ts`)

Repository chỉ chứa **SQL queries**.

Không chứa business logic.

---

# 6. Feature Pattern

Mỗi feature được tổ chức theo module riêng.

Ví dụ:

```
src/features/template
```

Cấu trúc:

```
template.routes.ts
template.service.ts
template.schemas.ts
```

---

## Routes (`template.routes.ts`)

* Validate request bằng **Zod**
* Mapping route → service

---

## Service (`template.service.ts`)

Chứa **business logic**.

---

## Schemas (`template.schemas.ts`)

Định nghĩa **Zod schema** cho:

* request validation
* response validation

---

# 7. Cách đọc nhanh luồng hệ thống

Thứ tự nên đọc để hiểu hệ thống nhanh nhất:

```
index.ts
  ↓
createApp.ts
  ↓
middlewares
  ↓
router.ts
  ↓
feature routes
  ↓
service
  ↓
repository / db
```

Luồng tổng thể:

```
HTTP Request
      ↓
Middleware
      ↓
Route
      ↓
Service (business logic)
      ↓
Repository
      ↓
Database
```

```
```

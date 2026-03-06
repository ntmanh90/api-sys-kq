Dưới đây là **`API_CONVENTIONS.md` dành cho backend template**.
File này nên đặt trong **repo template backend** để tất cả API sau này (`api-sys`, `api-merchant`, `api-shop`, `api`) đều tuân theo cùng một chuẩn.

---

# API_CONVENTIONS.md

Khách Quen Backend API Conventions (Template)

---

# 1. Purpose

Tài liệu này định nghĩa **chuẩn thiết kế API chung** cho tất cả backend services trong hệ thống Khách Quen.

Các API áp dụng:

```
api-sys.domain.com
api-merchant.domain.com
api-shop.domain.com
api.domain.com
```

Mục tiêu:

* Chuẩn hóa response
* Chuẩn hóa error format
* Chuẩn hóa pagination
* Chuẩn hóa validation
* Chuẩn hóa naming
* Giúp frontend tích hợp dễ dàng
* Giúp Codex sinh code nhất quán

---

# 2. API Base Path

Tất cả API sử dụng version prefix:

```
/v1
```

Ví dụ:

```
https://api-sys.domain.com/v1/stores
https://api-merchant.domain.com/v1/services
https://api-shop.domain.com/v1/shop/{publicId}
```

---

# 3. Content Type

Tất cả API trả về:

```
Content-Type: application/json
```

Encoding:

```
UTF-8
```

---

# 4. Response Format

## 4.1 Success (Single Resource)

```
{
  "data": {
    "id": "uuid",
    "name": "Example"
  }
}
```

---

## 4.2 Success (List)

```
{
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 120
  }
}
```

---

## 4.3 Success (No Content)

```
HTTP 204
```

Body rỗng.

---

# 5. Error Response Format

Tất cả lỗi phải trả về format sau:

```
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": [
      {
        "field": "plus_end_date",
        "message": "Must be greater than plus_start_date"
      }
    ]
  }
}
```

---

# 6. HTTP Status Codes

| Status | Meaning              |
| ------ | -------------------- |
| 200    | Success              |
| 201    | Created              |
| 204    | Success without body |
| 400    | Bad request          |
| 401    | Unauthorized         |
| 403    | Forbidden            |
| 404    | Resource not found   |
| 409    | Conflict             |
| 422    | Validation error     |
| 500    | Internal error       |

---

# 7. Standard Error Codes

| Code             | Meaning                           |
| ---------------- | --------------------------------- |
| VALIDATION_ERROR | Request validation failed         |
| UNAUTHORIZED     | Missing or invalid authentication |
| FORBIDDEN        | Access denied                     |
| NOT_FOUND        | Resource not found                |
| CONFLICT         | Duplicate or conflicting data     |
| INTERNAL_ERROR   | Unexpected system error           |

---

# 8. Pagination Convention

Query parameters:

```
?page=1
&pageSize=20
```

Default values:

```
page = 1
pageSize = 20
```

Maximum:

```
pageSize <= 200
```

---

# 9. Filtering Convention

Filtering dùng query parameters:

```
?status=active
?plan_type=plus
```

Multiple filters:

```
?status=active&plan_type=plus
```

---

# 10. Search Convention

Search parameter:

```
?q=keyword
```

Search logic:

```
LIKE %keyword%
```

Fields search tùy từng entity.

Ví dụ Store:

```
name
owner_email
```

---

# 11. Sorting Convention

Query parameters:

```
?sortBy=created_at
?sortDir=desc
```

Default:

```
sortBy=created_at
sortDir=desc
```

---

# 12. ID Convention

Tất cả entity id sử dụng:

```
UUID
```

Ví dụ:

```
550e8400-e29b-41d4-a716-446655440000
```

Database type:

```
TEXT (SQLite / D1)
```

---

# 13. Timestamp Convention

Timestamp format:

```
ISO-8601
```

Ví dụ:

```
2026-03-04T10:30:00Z
```

Standard fields:

```
created_at
updated_at
```

---

# 14. Authentication

Authentication sử dụng:

```
JWT Bearer Token
```

Header:

```
Authorization: Bearer <token>
```

---

## JWT Payload

Ví dụ:

```
{
  "sub": "user_id",
  "email": "admin@example.com",
  "role": "sys_admin",
  "iss": "khachquen-sys",
  "aud": "api-sys",
  "exp": 123456789
}
```

---

# 15. Request ID

Mỗi request phải có:

```
X-Request-Id
```

Nếu client không gửi:

→ server tự generate.

Ví dụ:

```
X-Request-Id: 9f3a8a1b
```

---

# 16. Logging Convention

Log format:

```
{
  "requestId": "9f3a8a1b",
  "method": "POST",
  "path": "/v1/stores",
  "status": 201,
  "durationMs": 45
}
```

Logging dùng:

```
console.log
```

V1:

* Không lưu log vào database
* Chỉ dùng debugging.

---

# 17. Validation

Validation sử dụng:

```
Zod
```

Validation áp dụng cho:

* body
* query
* params

---

# 18. Naming Convention

## Endpoint naming

```
kebab-case
```

Ví dụ:

```
/store-images
/message-template
```

---

## JSON fields

```
snake_case
```

Ví dụ:

```
plus_start_date
plus_end_date
```

---

# 19. Immutable Fields

Một số field không được thay đổi:

| Entity | Field    |
| ------ | -------- |
| store  | publicId |
| store  | slug     |
| all    | id       |

---

# 20. Business Rule Enforcement

Tất cả business rule phải enforce ở backend.

Không phụ thuộc frontend.

Ví dụ:

```
Category limit
Service limit
Promotion limit
```

---

# 21. No Delete Policy (V1)

Một số entity không được xóa:

```
stores
categories
services
```

Thay vào đó dùng:

```
status
is_visible
```

---

# 22. Public API Data Protection

Public APIs không được trả về:

```
internal ids
email
password_hash
private configuration
```

---

# 23. Slug Generation

Slug rule:

```
lowercase
remove accents
replace space with "-"
```

Ví dụ:

```
Nha khoa Thanh Tâm
```

→

```
nha-khoa-thanh-tam
```

Slug không được thay đổi.

---

# 24. API Module Structure

Mỗi feature module:

```
features/<feature>/
```

Structure:

```
<feature>.routes.ts
<feature>.service.ts
<feature>.schemas.ts
```

---

# 25. Layer Responsibilities

### Routes

* handle HTTP
* validate request
* call service

---

### Service

* business logic
* rule enforcement

---

### Repository

* SQL queries
* database interaction

---

# 26. Breaking Changes

Không thay đổi:

```
response format
field names
error format
```

Nếu cần thay đổi:

→ tạo version mới:

```
/v2
```

---

# 27. API Health Endpoint

Tất cả API phải có endpoint:

```
GET /v1/health
```

Response:

```
{
  "data": {
    "status": "ok"
  }
}
```

---

# 28. Codex Generation Rule

Khi sinh code bằng Codex:

* phải tuân theo `API_CONVENTIONS.md`
* không tự tạo response format khác
* không bỏ qua error format
* không tạo endpoint ngoài spec

---

# 29. Compatibility

Tất cả API phải:

```
JSON only
UTF-8
REST style
```

---

# 30. Summary

Chuẩn này đảm bảo:

* backend APIs đồng nhất
* frontend dễ tích hợp
* Codex sinh code chuẩn
* hệ thống dễ mở rộng.

---

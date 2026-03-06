## Tạo DB (1 lần):
npx wrangler d1 create kq-api-db

## Thêm vào wrangler.toml:
name = "kq-api-code"
main = "src/index.ts"
compatibility_date = "2026-03-04"

[[d1_databases]]
binding = "DB"
database_name = "kq-api-db"
database_id = "PASTE_DATABASE_ID_FROM_CREATE"
migrations_dir = "src/db/migrations"

## Chạy file SQL local (file bạn đã tạo):
npx wrangler d1 execute kq-api-db --local --file src/db/migrations/init.sql

## Kiểm tra nhanh:
npx wrangler d1 execute kq-api-db --local --command "SELECT name FROM sqlite_master WHERE type='table';"

## seed data
npx wrangler d1 execute khach-quen-db --local --file src/db/migrations/seed.sql

## Verify dữ liệu:
npx wrangler d1 execute khach-quen-db --local --command "SELECT id,email,role,status FROM sys_users;"

PRAGMA foreign_keys = ON;

-- =========================
-- 1) SYS USERS (System Admin)
-- =========================
CREATE TABLE IF NOT EXISTS sys_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'sys_admin' CHECK (role IN ('sys_admin','sys_support')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','locked')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sys_users_status ON sys_users(status);

-- =========================
-- 2) MERCHANT USERS (Merchant realm)
-- =========================
CREATE TABLE IF NOT EXISTS merchant_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','locked')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_merchant_users_status ON merchant_users(status);

-- =========================
-- 3) STORES
-- =========================
CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  public_id TEXT NOT NULL UNIQUE,
  plan_type TEXT NOT NULL DEFAULT 'standard' CHECK (plan_type IN ('standard','plus')),
  plus_start_date TEXT NULL,
  plus_end_date TEXT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),

  logo_url TEXT NULL,
  description TEXT NULL,
  phone TEXT NULL,
  address TEXT NULL,
  google_map TEXT NULL,      -- store JSON string {lat,lng} or plain string; app-level contract
  zalo_qr_url TEXT NULL,
  facebook_link TEXT NULL,
  messenger_link TEXT NULL,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_stores_status ON stores(status);
CREATE INDEX IF NOT EXISTS idx_stores_plan_type ON stores(plan_type);
CREATE INDEX IF NOT EXISTS idx_stores_plus_end_date ON stores(plus_end_date);
CREATE INDEX IF NOT EXISTS idx_stores_name ON stores(name);

-- =========================
-- 4) STORE USERS (Merchant ↔ Store) - owner V1
-- =========================
CREATE TABLE IF NOT EXISTS store_users (
  store_id TEXT NOT NULL,
  merchant_user_id TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (store_id, merchant_user_id),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE RESTRICT,
  FOREIGN KEY (merchant_user_id) REFERENCES merchant_users(id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_store_users_user ON store_users(merchant_user_id);

-- =========================
-- 5) CATEGORIES
-- =========================
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  name TEXT NOT NULL,
  is_visible INTEGER NOT NULL DEFAULT 1 CHECK (is_visible IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE RESTRICT,
  UNIQUE (store_id, name)
);
CREATE INDEX IF NOT EXISTS idx_categories_store_sort ON categories(store_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_store_visible ON categories(store_id, is_visible);

-- =========================
-- 6) SERVICES
-- =========================
CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NULL,
  price_type TEXT NOT NULL DEFAULT 'price' CHECK (price_type IN ('price','contact')),
  price_value INTEGER NULL,
  thumbnail_url TEXT NULL,
  is_visible INTEGER NOT NULL DEFAULT 1 CHECK (is_visible IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE RESTRICT,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  UNIQUE (store_id, name)
);
CREATE INDEX IF NOT EXISTS idx_services_store_cat_sort ON services(store_id, category_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_services_store_visible ON services(store_id, is_visible);
CREATE INDEX IF NOT EXISTS idx_services_category_visible_sort ON services(category_id, is_visible, sort_order);

-- =========================
-- 7) PROMOTIONS (0/1 per store)
-- =========================
CREATE TABLE IF NOT EXISTS promotions (
  store_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_promotions_active_dates ON promotions(is_active, start_date, end_date);

-- =========================
-- 8) STORE IMAGES (max 3 enforce in app)
-- =========================
CREATE TABLE IF NOT EXISTS store_images (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_store_images_store_sort ON store_images(store_id, sort_order);

-- =========================
-- 9) MESSAGE TEMPLATES
-- =========================
CREATE TABLE IF NOT EXISTS message_templates (
  store_id TEXT PRIMARY KEY,
  template_text TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE RESTRICT
);

-- =========================
-- 10) LEADS
-- =========================
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  owner_name TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  desired_plan TEXT NOT NULL CHECK (desired_plan IN ('standard','plus')),
  note TEXT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','converted','rejected')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_leads_status_created ON leads(status, created_at);
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone);

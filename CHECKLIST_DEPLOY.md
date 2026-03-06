# Deploy Checklist - `api-sys.domain.com`

## 1) Pre-deploy
- [ ] Da dang nhap Cloudflare account dung project
- [ ] Zone `domain.com` da ton tai va hoat dong
- [ ] Co `D1_DATABASE_ID` dung cho `khach-quen-db`
- [ ] `wrangler.toml` da set route `api-sys.domain.com/*`
- [ ] Da set secret `SYS_JWT_SECRET` bang `wrangler secret put`
- [ ] Source da support env key su dung khi deploy (`SYS_JWT_SECRET` / `CORS_ALLOWED_ORIGINS`) hoac da map key tuong thich
- [ ] `CORS` chi allow `https://sys.domain.com`

## 2) Local smoke test
- [ ] Tao `.dev.vars` tu `.dev.vars.example`
- [ ] Chay `wrangler dev`
- [ ] Test health endpoint OK
- [ ] Test endpoint can auth tra ve 401 khi token sai/thieu

## 3) Deploy
- [ ] Chay `wrangler deploy`
- [ ] Ghi lai deployment timestamp va nguoi thuc hien

## 4) Post-deploy verification
- [ ] `https://api-sys.domain.com/health` response 200
- [ ] Preflight OPTIONS tu origin `https://sys.domain.com` pass
- [ ] Khong mo CORS cho origin khac
- [ ] Dang nhap tu frontend sys thanh cong voi Bearer token
- [ ] Error log khong co spike bat thuong trong 10-15 phut dau

## 5) Rollback (neu can)
- [ ] Xac nhan trieu chung loi va pham vi anh huong
- [ ] Checkout source version on dinh gan nhat
- [ ] Redeploy lai version on dinh bang `wrangler deploy`
- [ ] Verify lai health, auth, va CORS
- [ ] Cap nhat incident note: nguyen nhan, cach xu ly, hanh dong phong ngua

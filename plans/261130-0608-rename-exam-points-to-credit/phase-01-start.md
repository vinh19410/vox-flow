---
phase: 1
title: "Phase 1: Đổi đơn vị sang credit trên apps/web, tài liệu PRD/D-13 và POT"
status: done
priority: P2
effort: "1h"
dependencies: []
---

# Phase 1: Đổi đơn vị sang credit trên `apps/web`, tài liệu PRD/D-13 và POT

## Goal
Chuyển toàn bộ thông tin gói và hạn mức lượt thi từ `"điểm thi"` / `"điểm"` sang `"credit"` trên giao diện học viên (`apps/web`) và tài liệu `docs/_product/prd.md` + `docs/product-decisions.md` theo đúng quy trình TDD, vượt qua mọi cổng kiểm tra và hoàn tất POT 3 viewport.

## Files to Create / Modify
- Modify tests (Red phase):
  - `apps/web/src/features/__tests__/slice-a.test.tsx`
  - `apps/web/src/features/billing/__tests__/plan-grid.test.tsx`
  - `apps/web/src/features/profile/__tests__/profile-screen.test.tsx`
  - `apps/web/src/features/select/__tests__/select-setup-flow.test.tsx`
  - `apps/web/src/features/forecast/__tests__/topic-card.test.tsx`
  - `apps/web/src/features/exam/__tests__/exam-submit.test.tsx`
  - `apps/web/src/features/results/__tests__/scored-results.test.tsx`
  - `apps/web/src/features/scoring/__tests__/use-scoring-job.test.ts`
- Create test:
  - `apps/web/src/features/billing/__tests__/billing-screen.test.tsx`
- Modify UI & copy (`apps/web/src/`):
  - `apps/web/src/features/billing/data.ts`
  - `apps/web/src/features/billing/billing-screen.tsx`
  - `apps/web/src/features/landing/components/hero.tsx`
  - `apps/web/src/features/landing/components/pricing-teaser.tsx`
  - `apps/web/src/features/landing/components/promises-section.tsx`
  - `apps/web/src/features/profile/profile-screen.tsx`
  - `apps/web/src/features/select/components/quota-banner.tsx`
  - `apps/web/src/features/select/components/mode-grid.tsx`
  - `apps/web/src/features/select/components/pre-exam-card.tsx`
  - `apps/web/src/features/select/use-quota-status.ts`
  - `apps/web/src/features/forecast/components/topic-card.tsx`
  - `apps/web/src/features/forecast/components/topic-detail-modal.tsx`
  - `apps/web/src/features/forecast/forecast-screen.tsx`
  - `apps/web/src/features/exam/exam-screen.tsx`
  - `apps/web/src/features/results/results-screen.tsx`
- Modify docs:
  - `docs/_product/prd.md`
  - `docs/product-decisions.md`
- Create POT screenshots (bound to issue #175):
  - `plans/reports/175-credit-billing-desktop-1280x900.png`
  - `plans/reports/175-credit-billing-tablet-768x1024.png`
  - `plans/reports/175-credit-billing-mobile-390x844.png`
  - `plans/reports/175-credit-landing-pricing-1280x900.png`
  - `plans/reports/175-credit-select-1280x900.png`

## Tasks & Steps

### Task 1.1 — Red Phase: Cập nhật & bổ sung unit test TDD
1. Cập nhật các assertion hiện có từ `điểm` sang `credit` trong:
   - `slice-a.test.tsx` (+ kiểm tra card trả phí trên Landing hiện `48 credit`, `180 credit`, `3 credit miễn phí/ngày`, không chứa `điểm thi`)
   - `plan-grid.test.tsx` (+ kiểm tra toàn bộ `PLANS` dùng `credit`, không chứa `/điểm/i`, giữ nguyên `"3 lượt chi tiết"`)
   - `profile-screen.test.tsx` (+ test thẻ Gói ở trạng thái có gói `45/48 credit` và trạng thái `detailCredits = 2` hiển thị `3 credit miễn phí/ngày`, giữ `"Band điểm mục tiêu"`)
   - `select-setup-flow.test.tsx` (+ kiểm tra `PreExamCard` `Trừ vào credit gói` và `TopicDetailModal` `1 credit`)
   - `topic-card.test.tsx` (+ kiểm tra hiển thị `2 credit` / `1 credit` và không chứa `/điểm/i`)
   - `exam-submit.test.tsx` (+ kiểm tra tiêu đề `"Bạn đã dùng hết credit miễn phí hôm nay"`)
   - `scored-results.test.tsx`
   - `use-scoring-job.test.ts`
2. Tạo mới `apps/web/src/features/billing/__tests__/billing-screen.test.tsx` bao phủ 4 trạng thái của `BillingScreen` (miễn phí, gói còn hạn `45/48`, gói hết credit `0/48` dùng mức miễn phí, miễn phí có `detailCredits = 2`).
3. Verify Red phase: chạy nhóm 9 file test qua `pnpm --filter web test ...` và xác nhận fail đúng ở các assertion `credit`.

### Task 1.2 — Green Phase: Cập nhật 15 tệp UI/copy trong `apps/web/src/`
1. Áp dụng đúng quy ước `credit` (viết thường giữa câu, `Credit` đầu câu, không `credits`) cho 15 tệp mục tiêu.
2. Bảo toàn nguyên vẹn `"lượt mở chi tiết"` / `"3 lượt chi tiết"` và toàn bộ copy điểm số IELTS.
3. Verify Green phase: chạy lại 9 file test và xác nhận pass 100%.

### Task 1.3 — Cập nhật tài liệu sản phẩm & Rà soát grep
1. Cập nhật `docs/_product/prd.md` (các dòng 51, 89, 90, 104, 140–144) sang `credit`, giữ nguyên `báo lỗi điểm thi`, `band điểm thi thật`, `chấm điểm`, `điểm Band`, `điểm yếu`.
2. Cập nhật `docs/product-decisions.md` (D-13) và ghi rõ quyết định đổi thuật ngữ `credit` cho học viên kèm số issue.
3. Rà soát `git grep -n -i "điểm" -- apps/web/src/` và `git grep -n -i "điểm thi" -- apps/web/src/ docs/_product/prd.md docs/product-decisions.md` để chắc chắn không sót và không sửa nhầm.
4. Chạy `pnpm --filter web test`, `pnpm --filter web check:no-mock`, `pnpm check-types`, `pnpm run test`.

### Task 1.4 — Chụp ảnh POT 3 viewport trên `vite preview`
1. Chạy `vite preview --host 127.0.0.1 --port 4173 --strictPort`, dùng script CDP trong scratch directory (có mock CORS preflight, `httpBatchLink` array envelope, session, `profile.get` với `onboardedAt`, `billing.status`, `billing.orders`, `quota.status` bằng dữ liệu mẫu) để chụp `/app/billing` (3 viewport `1280x900`, `768x1024`, `390x844`), `/` PricingTeaser (`1280x900`), và `/app/select` (`1280x900`).
2. Kiểm tra DOM không tràn ngang (`scrollWidth <= innerWidth`), chứa `credit`, không chứa `điểm thi`.
3. Tắt ngay `vite preview` + Chromium, kiểm tra cổng `4173` trống, và đọc từng ảnh bằng `read_file`.

## Verification
- `pnpm --filter web test` exits `0`
- `pnpm --filter web check:no-mock` exits `0`
- `pnpm check-types` exits `0`
- `pnpm run test` exits `0`
- `ss -ltnp | grep 4173` returns empty after screenshots

## Failure Protocol
Nếu bất kỳ lệnh Verify nào thất bại hai lần liên tiếp, không nới lỏng assertion hay xóa test; dừng lại ngay, thu thập nguyên nhân và chuyển lại planning (`enter_plan_mode`) với đầy đủ bằng chứng lỗi.

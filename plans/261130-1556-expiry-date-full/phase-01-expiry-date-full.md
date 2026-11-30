---
phase: 1
title: "Phase 1: Đổi format ngày hết hạn sang DD/MM/YYYY, TDD tests và POT"
status: completed
priority: P2
effort: "45m"
dependencies: []
---

# Phase 1: Đổi format ngày hết hạn sang DD/MM/YYYY, TDD tests và POT

## Goal
Chuẩn hóa toàn bộ bề mặt hiển thị ngày hết hạn gói sang `DD/MM/YYYY` (vd `07/12/2026`) trong múi giờ `Asia/Ho_Chi_Minh`, xóa `formatExpiryShort`, siết unit tests theo TDD (Red -> Green), qua toàn bộ quality gates và kiểm chứng trực quan 6 ảnh POT trên 3 viewport.

## Files to Create / Modify
- Create tests:
  - `apps/web/src/features/billing/__tests__/plan-utils.test.ts`
- Modify tests:
  - `apps/web/src/layouts/__tests__/credit-balance.test.tsx`
  - `apps/web/src/features/billing/__tests__/billing-screen.test.tsx`
  - `apps/web/src/features/select/__tests__/select-setup-flow.test.tsx`
  - `apps/web/src/features/profile/__tests__/profile-screen.test.tsx`
  - `apps/web/src/features/app-state/__tests__/state-and-data.test.ts`
- Modify production code:
  - `apps/web/src/features/billing/plan-utils.ts`
  - `apps/web/src/layouts/credit-balance.tsx`
  - `apps/web/src/features/billing/billing-screen.tsx`
  - `apps/web/src/features/select/components/quota-banner.tsx`

## Tasks & Steps

### Task 1.1 — Red Phase: Viết test mới cho `plan-utils.ts` và siết assertions ngày `DD/MM/YYYY`
- Goal: Khóa chặt kỳ vọng `07/12/2026`, ranh giới múi giờ `Asia/Ho_Chi_Minh`, xóa `formatExpiryShort`, và thống nhất `planUntil` trước khi sửa code sản phẩm.
- Target files and symbols:
  - `apps/web/src/features/billing/__tests__/plan-utils.test.ts` (`formatExpiryFull`, `formatExamDateVn`, `planUntil`)
  - `apps/web/src/layouts/__tests__/credit-balance.test.tsx` (`deriveCreditSummary`, `SidebarCreditSection`, `HeaderCreditBadge`)
  - `apps/web/src/features/billing/__tests__/billing-screen.test.tsx` (`BillingScreen`)
  - `apps/web/src/features/select/__tests__/select-setup-flow.test.tsx` (`QuotaBanner`)
  - `apps/web/src/features/profile/__tests__/profile-screen.test.tsx` (`ProfileScreen`)
  - `apps/web/src/features/app-state/__tests__/state-and-data.test.ts` (`planUntil`)
- Steps:
  1. Tạo `apps/web/src/features/billing/__tests__/plan-utils.test.ts` kiểm thử `formatExpiryFull` (padding, dấu `/`, mốc `16:59:59Z`/`17:00:00Z`, giao thừa `31/12/2026 17:00Z -> 01/01/2027`), kiểm tra `"formatExpiryShort" in planUtils` là `false`, kiểm thử `formatExamDateVn`, và `planUntil` với `vi.useFakeTimers()`.
  2. Siết assertions thành chuỗi chính xác `"Hết hạn 07/12/2026"` và `aria-label` trong `credit-balance.test.tsx`.
  3. Siết assertion trong `billing-screen.test.tsx` thành `"Còn 45/48 credit · hết hạn 07/12/2026"` và kiểm tra `/Hiệu lực đến hết 07\/12\/2026/`.
  4. Siết assertion trong `select-setup-flow.test.tsx` thành `"Gói 7 ngày · Còn 45/48 credit · hết hạn 21/11/2026"`.
  5. Siết assertion trong `profile-screen.test.tsx` thành `/Còn 45\/48 credit · hết hạn 07\/12\/2026\./`.
  6. Cập nhật `state-and-data.test.ts` (dòng 124–142): khóa `vi.setSystemTime("2026-11-30T08:00:00Z")` trước assertion `"2026-12-15"` -> `"15/12/2026"`, sau đó mới chuyển sang `"2026-05-01T08:00:00Z"` cho `"08/05/2026"`, `"31/05/2026"`, `"30/06/2026"`.
- Success criteria: Chạy 6 file test và gặp lỗi assertion đúng ở phần định dạng cũ (`07-12`, `21-11`, `formatExpiryShort`, `8/5/2026`).
- Verify: `pnpm --filter web test src/features/billing/__tests__/plan-utils.test.ts src/layouts/__tests__/credit-balance.test.tsx src/features/billing/__tests__/billing-screen.test.tsx src/features/select/__tests__/select-setup-flow.test.tsx src/features/profile/__tests__/profile-screen.test.tsx src/features/app-state/__tests__/state-and-data.test.ts` exits non-zero with assertion failures.

### Task 1.2 — Green Phase: Nâng cấp `plan-utils.ts` và thay thế 3 caller
- Goal: Triển khai `formatExpiryFull` bằng `formatToParts`, thống nhất `planUntil`, xóa `formatExpiryShort`, và cập nhật cả 3 caller UI.
- Target files and symbols:
  - `apps/web/src/features/billing/plan-utils.ts` (`EXPIRY_FULL_FORMATTER`, `formatExpiryFull`, `planUntil`)
  - `apps/web/src/layouts/credit-balance.tsx` (`deriveCreditSummary`)
  - `apps/web/src/features/billing/billing-screen.tsx` (`BillingScreen`)
  - `apps/web/src/features/select/components/quota-banner.tsx` (`QuotaBanner`, `<Crown className="shrink-0" />`)
- Steps:
  1. Trong `plan-utils.ts`, tạo `EXPIRY_FULL_FORMATTER` ở module level (`"vi-VN"`, `timeZone: "Asia/Ho_Chi_Minh"`, `day: "2-digit"`, `month: "2-digit"`, `year: "numeric"`), viết `formatExpiryFull` dùng `formatToParts` trả `${day}/${month}/${year}`, sửa `planUntil` nhánh `week`/`month`/`exam` sang `formatExpiryFull(now + days * DAY_MS)`, và xóa `formatExpiryShort`.
  2. Trong `credit-balance.tsx`, đổi import và gọi `formatExpiryFull(sub.expiresAtMs)` tại `deriveCreditSummary`.
  3. Trong `billing-screen.tsx`, bỏ import `formatExpiryShort` và gọi `formatExpiryFull(subExpiresAtMs)` tại badge gói hiện tại.
  4. Trong `quota-banner.tsx`, đổi import sang `formatExpiryFull`, thêm `className="shrink-0"` vào `<Crown size={16} className="shrink-0" />`, và gọi `formatExpiryFull(sub.expiresAtMs)`.
- Success criteria: Toàn bộ 6 file test pass 100%, không còn tham chiếu `formatExpiryShort`.
- Verify: `pnpm --filter web test src/features/billing/__tests__/plan-utils.test.ts src/layouts/__tests__/credit-balance.test.tsx src/features/billing/__tests__/billing-screen.test.tsx src/features/select/__tests__/select-setup-flow.test.tsx src/features/profile/__tests__/profile-screen.test.tsx src/features/app-state/__tests__/state-and-data.test.ts` exits `0`.

### Task 1.3 — Full Quality Gates
- Goal: Đảm bảo toàn bộ web test suite, typecheck/build monorepo, no-mock check, và grep check đều xanh.
- Target files and symbols: Toàn bộ workspace.
- Steps:
  1. Kiểm tra `git grep -n "formatExpiryShort" apps/ packages/` trả về rỗng.
  2. Chạy `pnpm --filter web exec vitest run --maxWorkers=2`.
  3. Chạy `pnpm check-types`.
  4. Chạy `pnpm --filter web check:no-mock`.
- Success criteria: Mọi gate thoát `0` và không còn tham chiếu `formatExpiryShort`.
- Verify: All 4 checks pass (`vitest`, `check-types`, `check:no-mock` exit `0`; `git grep` finds 0 matches).

### Task 1.4 — POT Screenshots (3 viewports + low-credit check) & Cleanup
- Goal: Chụp ảnh `vite preview` qua Chromium CDP kiểm chứng 6 trạng thái/viewport, đo DOM chống truncate ở `SidebarCreditSection` low-credit và co bóp icon `<Crown>`, dọn sạch tiến trình nền.
- Target files and symbols: `plans/reports/182-expiry-sidebar-desktop-1280x900.png`, `plans/reports/182-expiry-sidebar-low-desktop-1280x900.png`, `plans/reports/182-expiry-billing-desktop-1280x900.png`, `plans/reports/182-expiry-billing-tablet-768x1024.png`, `plans/reports/182-expiry-billing-mobile-390x844.png`, `plans/reports/182-expiry-select-mobile-390x844.png`.
- Steps:
  1. Kiểm tra cổng `4173` trống (`ss -ltnp | grep 4173`).
  2. Chạy script scratch CDP chụp 6 ảnh (`sidebar-desktop`, `sidebar-low-desktop` với `2/48` + `28/12/2026`, `billing-desktop`, `billing-tablet`, `billing-mobile`, `select-mobile`) sử dụng dữ liệu tổng hợp không PII.
  3. Xác nhận `scrollWidth <= clientWidth` trên thẻ subtext của `SidebarCreditSection` (low-credit), `<Crown>` SVG `width >= 15.5`, `document.documentElement.scrollWidth <= window.innerWidth`, và mở đọc trực tiếp cả 6 ảnh bằng `read_file`.
  4. Tắt Chromium & `vite preview` trong `finally` và xác nhận `ss -ltnp | grep 4173` trống.
- Success criteria: Cả 6 ảnh rõ nét, đúng `07/12/2026` / `28/12/2026`, không truncate `...`, không tràn ngang, cổng `4173` trống.
- Verify: `ss -ltnp | grep 4173` returns empty.

## Verification
- `pnpm --filter web test src/features/billing/__tests__/plan-utils.test.ts src/layouts/__tests__/credit-balance.test.tsx src/features/billing/__tests__/billing-screen.test.tsx src/features/select/__tests__/select-setup-flow.test.tsx src/features/profile/__tests__/profile-screen.test.tsx src/features/app-state/__tests__/state-and-data.test.ts` exits `0`
- `pnpm --filter web exec vitest run --maxWorkers=2` exits `0`
- `pnpm check-types` exits `0`
- `pnpm --filter web check:no-mock` exits `0`
- `ss -ltnp | grep 4173` returns empty after POT screenshots

## Failure Protocol
If any Verify step does not meet its stated pass condition, STOP this phase.
Do not improvise a fix, retry blindly, or reason around the failure.
Spawn the `kongming` subagent for next-step counsel and pass:
- the phase and task id,
- what you attempted (the steps you ran),
- the exact command and its full output,
- the pass condition it failed to meet.
Apply kongming's guidance, then re-run the Verify step.
If `kongming` cannot be spawned in this environment, STOP and report the same failure evidence to the user. Never continue by self-reasoning.

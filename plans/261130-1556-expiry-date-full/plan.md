---
title: "Display full DD/MM/YYYY format for subscription expiry dates"
description: "Standardize all subscription expiry date displays in apps/web to DD/MM/YYYY (e.g. 07/12/2026) in Asia/Ho_Chi_Minh timezone and remove formatExpiryShort."
status: completed
priority: P2
effort: 45m
issue: 182
branch: vinh19410/feat-expiry-date-full
tags: [frontend, ui, billing, layout, date-format]
created: 2026-11-30
---

# Đổi format hiển thị ngày hết hạn gói sang `DD/MM/YYYY` (`07/12/2026`)

Tracking: #182

## Bối cảnh & Mục tiêu

Hiện tại, hàm `formatExpiryShort` trong `apps/web/src/features/billing/plan-utils.ts` sử dụng `Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit" })` — khi lược bỏ `year`, dữ liệu CLDR `vi-VN` trả về chuỗi có dấu gạch ngang `"07-12"` thay vì `"07/12/2026"`. Ngoài ra, `planUntil` (dùng trên màn hình xác nhận kích hoạt gói `PaymentPanel`) gọi `d.toLocaleDateString("vi-VN")` cho gói tuần/tháng/chưa đặt ngày thi, trả về chuỗi thiếu zero-padding (`"7/12/2026"`) và phụ thuộc múi giờ máy người dùng.

Mục tiêu đã chốt qua tư vấn `kongming`:
- Nâng cấp `formatExpiryFull(ms)` dùng module-level `Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" })` kết hợp `formatToParts` để luôn trả về cứng `${day}/${month}/${year}` (`07/12/2026`).
- Thống nhất nhánh `week`/`month`/`exam` không có `examDate` trong `planUntil` sang `formatExpiryFull(now + days * DAY_MS)`.
- Xóa bỏ hoàn toàn `formatExpiryShort` khỏi `plan-utils.ts` (để `pnpm check-types` khóa chặt 0 caller còn sót) và thay bằng `formatExpiryFull` tại cả 3 điểm gọi: `credit-balance.tsx`, `billing-screen.tsx`, `quota-banner.tsx` (kèm `shrink-0` cho icon `<Crown>`).
- Không chạm tới ngày làm bài (`recent-attempt-card.tsx`), trục X biểu đồ (`trend-chart.tsx`), `apps/admin/*`, `packages/*`, hay database/migration.

## Done means

1. `formatExpiryFull` trả về chính xác định dạng `DD/MM/YYYY` theo múi giờ `Asia/Ho_Chi_Minh` (đệm `0`, dấu `/`, 4 chữ số năm) trên mọi ranh giới múi giờ/giao thừa; `formatExpiryShort` bị xóa hoàn toàn.
2. Cả 4 bề mặt hiển thị ngày hết hạn gói (`SidebarCreditSection` + `ariaLabel` của `SidebarCreditSection`/`HeaderCreditBadge`, badge gói ở `BillingScreen`, `QuotaBanner`, và `PaymentPanel` qua `planUntil`) hiển thị nhất quán `07/12/2026`.
3. Unit test mới `plan-utils.test.ts` và 5 bộ test hiện có (`credit-balance.test.tsx`, `billing-screen.test.tsx`, `select-setup-flow.test.tsx`, `profile-screen.test.tsx`, `state-and-data.test.ts`) pass theo quy trình TDD Red -> Green; `pnpm --filter web exec vitest run --maxWorkers=2`, `pnpm check-types`, và `pnpm --filter web check:no-mock` thoát `0`.
4. Kiểm chứng trực quan POT (6 ảnh across `1280x900`, `768x1024`, `390x844`) xác nhận `SidebarCreditSection` trạng thái low-credit (`2/48`, `Hết hạn 28/12/2026` + `Mua thêm`) không cắt dấu `...` (`scrollWidth <= clientWidth`), icon `<Crown>` không bị ép méo trên mobile, không tràn ngang (`scrollWidth <= innerWidth`), PR nhắm `dev` được review, squash-merge, `Deploy Beta (dev)` xanh, và comment POT kèm permalink SHA được đăng lên GitHub issue.

## Phạm vi tệp sở hữu

- **Logic & UI `apps/web/src/`:**
  - `apps/web/src/features/billing/plan-utils.ts`
  - `apps/web/src/layouts/credit-balance.tsx`
  - `apps/web/src/features/billing/billing-screen.tsx`
  - `apps/web/src/features/select/components/quota-banner.tsx`
- **Unit tests `apps/web/src/`:**
  - `apps/web/src/features/billing/__tests__/plan-utils.test.ts` (mới)
  - `apps/web/src/layouts/__tests__/credit-balance.test.tsx`
  - `apps/web/src/features/billing/__tests__/billing-screen.test.tsx`
  - `apps/web/src/features/select/__tests__/select-setup-flow.test.tsx`
  - `apps/web/src/features/profile/__tests__/profile-screen.test.tsx`
  - `apps/web/src/features/app-state/__tests__/state-and-data.test.ts`

## Phases

| # | Phase | Status |
|---|-------|--------|
| 1 | [Phase 1: Đổi format ngày hết hạn sang DD/MM/YYYY, TDD tests và POT](./phase-01-expiry-date-full.md) | Completed |

## Success Criteria

- [x] Red phase unit tests thất bại đúng kỳ vọng trước khi sửa code sản phẩm.
- [x] `formatExpiryFull` chuẩn hóa `DD/MM/YYYY` qua `formatToParts`, `planUntil` thống nhất, `formatExpiryShort` được xóa sạch ở cả 3 caller.
- [x] Toàn bộ test bị ảnh hưởng, `pnpm --filter web exec vitest run --maxWorkers=2`, `pnpm check-types`, và `pnpm --filter web check:no-mock` thoát `0`.
- [x] 6 ảnh POT xác nhận không truncation, không tràn ngang, không lỗi co bóp icon `<Crown>`, và comment POT đầy đủ được đăng lên issue.

## Red Team Review

### Session — 2026-11-30
**Reviewers:** Assumptions, Failure, Scope, Security checks
**Findings:** 5 findings checked and resolved in Phase 1:
1. **Assumptions (`SidebarCreditSection` low-credit width):** Khi `remaining < 3`, footer card rộng ~194px chứa `Hết hạn 28/12/2026` (`truncate`, `font-medium`) + `Mua thêm` (`shrink-0`). Phải đo DOM `scrollWidth <= clientWidth` và chụp ảnh desktop `1280x900` ở trạng thái `2/48` để đảm bảo không cắt `...`.
2. **Failure (`QuotaBanner` `<Crown>` icon shrink on 390px mobile):** Chuỗi `Gói 7 ngày · Còn 45/48 credit · hết hạn 07/12/2026` dài hơn có thể xuống dòng trên mobile, khiến `<Crown size={16} />` thiếu `shrink-0` bị ép méo. Đã bổ sung `className="shrink-0"` và đo bounding box SVG trong POT.
3. **Failure (Fake-timer ordering trap in `state-and-data.test.ts`):** Đặt `vi.setSystemTime("2026-05-01T08:00:00Z")` trước assertion `"2026-12-15"` sẽ kích hoạt trần 60 ngày và làm sai lệch kết quả. Giữ đúng thứ tự: khóa `"2026-11-30T08:00:00Z"` cho `"2026-12-15"` trước, rồi mới chuyển sang `"2026-05-01T08:00:00Z"` cho `+7/+30/+60`.
4. **Assumptions (ICU/browser locale separator & TZ fallback):** Dùng `formatToParts` trên module-level `Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" })` để chống fallback separator/đảo tháng-ngày và kiểm thử ranh giới `16:59:59Z` / `17:00:00Z` / giao thừa.
5. **Security & No-Mock (`check-no-mock-in-dist.mjs`):** Production UI không chứa mock marker; script CDP POT nằm trong scratch directory (không commit vào repo), dùng dữ liệu tổng hợp không PII (`Học viên Demo` / `demo@example.com`), và dọn Chromium/`vite preview` trong `finally`.

## Validation Log

### Preflight Verification — 2026-11-30
- `apps/web/src/features/billing/plan-utils.ts`: VERIFIED (`planUntil`, `formatExamDateVn`, `formatExpiryShort`, `formatExpiryFull`).
- `apps/web/src/layouts/credit-balance.tsx`: VERIFIED (`deriveCreditSummary` line 68).
- `apps/web/src/features/billing/billing-screen.tsx`: VERIFIED (line 75 badge; lines 92, 94, 120 already use `formatExpiryFull`).
- `apps/web/src/features/select/components/quota-banner.tsx`: VERIFIED (line 36 `<Crown>`, line 38 expiry text).
- `apps/web/src/features/profile/profile-screen.tsx`: VERIFIED (line 392 already uses `formatExpiryFull`).

<!-- slug: expiry-date-full -->

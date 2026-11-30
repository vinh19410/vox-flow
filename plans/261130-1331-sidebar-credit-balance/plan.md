---
title: "Add credit balance section to sidebar and mobile header"
description: "Display remaining exam credits in desktop Sidebar (above UserCard) and mobile/tablet top header in BottomNav, navigating to /app/billing on click."
status: completed
priority: P2
effort: 1h
issue: 180
branch: vinh19410/feat-sidebar-credit-balance
tags: [frontend, ui, layout, billing, quota]
created: 2026-11-30
---

# Thêm section hiển thị credit ở side menu và thanh đầu trang mobile

Tracking: #180

## Bối cảnh & Mục tiêu

Người dùng hiện chỉ xem được số credit còn lại khi mở các màn hình riêng lẻ (`/app/select`, `/app/billing`, `/app/profile`), chưa theo dõi được liên tục ở khung điều hướng chính. Theo lựa chọn đã chốt với người sở hữu sản phẩm:
- Thêm section hiển thị credit còn lại ở desktop `Sidebar` (`>= 1024px`, đặt ngay phía trên `UserCard`) và một pill badge nhỏ gọn trên top header mobile/tablet (`< 1024px`, cạnh avatar trong `BottomNav`). Bấm vào đều điều hướng tới `/app/billing` (`go("billing")`).
- Chỉ hiển thị credit luyện thi (không hiển thị `"lượt mở chi tiết"`):
  - **Gói trả phí còn credit (`subscription && pointsRemaining > 0`):** số `remaining/total credit`, thanh tiến độ, `Hết hạn dd/MM`, kèm `"Mua thêm"` khi còn `< 3` credit.
  - **Gói trả phí đã hết credit (`subscription && pointsRemaining <= 0`):** nhãn `"Hết credit gói"`, số credit miễn phí `remaining/3 credit`, thanh tiến độ, phụ đề `"Miễn phí · 00:00"` (hoặc `"Hệ thống tạm đầy"` / `"Đặt lại 00:00"`), kèm `"Mua thêm"`.
  - **Tài khoản miễn phí (`subscription === null`):** nhãn `"Credit hôm nay"`, số `remaining/3 credit`, thanh tiến độ, phụ đề `"Đặt lại 00:00"` (hoặc `"Hệ thống tạm đầy"`), kèm `"Nâng cấp"`.
- Nguồn dữ liệu: dùng `useQuotaStatus()` (`trpc.quota.status`) vì mọi thao tác tiêu thụ/hoàn/nạp credit đều gọi `invalidateQuotaStatus()`.
- Không chỉnh sửa `packages/*`, `apps/admin/*`, `apps/web/src/routeTree.gen.ts`, hay database/migration; giữ thuật ngữ `credit` theo D-13/#175.

## Done means

1. `SidebarCreditSection` hiển thị phía trên `UserCard` trong `Sidebar` (desktop `>= 1024px`) với đầy đủ 3 chế độ (paid active, exhausted-sub fallback, free), thanh tiến độ, ngày hết hạn/giờ đặt lại, và điều hướng `/app/billing` khi bấm.
2. `HeaderCreditBadge` hiển thị trên top header trong `BottomNav` (mobile/tablet `< 1024px`) cạnh avatar, không gây tràn ngang ở `390px` hay `768px`, và điều hướng `/app/billing` khi bấm.
3. Không hiển thị `"lượt mở chi tiết"`, không dùng `"điểm thi"`/`"điểm gói"`/`"credits"`; trả về `null` an toàn khi không có `QueryClientProvider` hoặc chưa tải xong.
4. Unit test TDD (`credit-balance.test.tsx`, `bottom-nav.test.tsx`) đạt 100%, `pnpm --filter web exec vitest run --maxWorkers=2`, `pnpm check-types`, và `pnpm --filter web check:no-mock` đều thoát `0`.
5. Ảnh POT 3 viewport (`1280x900`, `768x1024`, `390x844`) và các trạng thái credit (paid, free, exhausted) đạt kiểm tra trực quan (`scrollWidth <= innerWidth`), PR nhắm `dev` được review, merge (`--squash`), `Deploy Beta (dev)` xanh, và comment POT kèm permalink SHA được đăng lên GitHub issue (Project 15, nhãn `ai-handle`).

## Phạm vi tệp sở hữu

- **UI `apps/web/src/layouts/`:**
  - `apps/web/src/layouts/credit-balance.tsx` (mới)
  - `apps/web/src/layouts/sidebar.tsx`
  - `apps/web/src/layouts/user-card.tsx`
  - `apps/web/src/layouts/bottom-nav.tsx`
- **Unit tests `apps/web/src/layouts/__tests__/`:**
  - `apps/web/src/layouts/__tests__/credit-balance.test.tsx` (mới)
  - `apps/web/src/layouts/__tests__/bottom-nav.test.tsx`

## Phases

| # | Phase | Status |
|---|-------|--------|
| 1 | [Phase 1: Thêm section credit ở Sidebar và mobile header, TDD tests và POT](./phase-01-sidebar-credit-balance.md) | Pending |

## Success Criteria

- [x] Red phase unit test chạy thất bại đúng kỳ vọng trước khi sửa UI.
- [x] `SidebarCreditSection` và `HeaderCreditBadge` hoàn chỉnh cho mọi trạng thái paid / exhausted-sub / free / loading / detached.
- [x] Tất cả layout tests, `pnpm --filter web exec vitest run --maxWorkers=2`, `pnpm check-types`, và `pnpm --filter web check:no-mock` thoát `0`.
- [x] Ảnh POT 3 viewport rõ nét, không tràn ngang, bấm vào section/badge điều hướng đúng `/app/billing`.

## Red Team Review

### Session — 2026-11-30
**Reviewers:** Assumptions, Failure, Scope, Security checks
**Findings:** 4 findings checked and resolved in Phase 1:
1. **Assumptions (`bottom-nav.test.tsx` router/query harness):** `bottom-nav.test.tsx` mocks `@tanstack/react-router` without `Link` and renders without `QueryClientProvider`. Resolved by using `<button type="button" onClick={() => go("billing")}>` instead of `Link` and returning `null` from `HeaderCreditBadge` / `SidebarCreditSection` when `!isLoaded && !isLoading`.
2. **Failure (edge-case credit math):** Stacked packages or admin adjustments can produce `pointsRemaining > planPointsTotal`, `planPointsTotal <= 0`, or negative values. Resolved by clamping `remaining = Math.max(0, raw)` and `percent` within `0..100` with `total > 0` guard in `deriveCreditSummary`.
3. **Scope (mobile 390px header budget & no `detailCredits`):** `Logo (~120px) + HeaderCreditBadge (~105-125px) + Avatar (36px) + gaps <= 300px` fits comfortably inside `390px` and `360px` without horizontal overflow; `detailCredits` is omitted per user decision.
4. **Security & No-Mock (`check-no-mock-in-dist.mjs`):** Production UI contains zero forbidden mock markers; POT CDP script uses synthetic non-PII data (`Học viên Demo` / `demo@example.com`), handles CORS preflight and `httpBatchLink` envelopes, and stops Chromium/`vite preview` in `finally`.

## Validation Log

### Preflight Verification — 2026-11-30
- `apps/web/src/features/select/use-quota-status.ts`: VERIFIED (`useQuotaStatus` returns `{ isLoaded, isLoading, status, refetch }`, `QuotaStatus` includes `subscription`, `usingFreeFallback`, `dailyLimit`, `remainingPoints`, `globalCapReached`).
- `apps/web/src/layouts/sidebar.tsx` & `user-card.tsx` & `bottom-nav.tsx`: VERIFIED.
- `apps/web/src/features/billing/plan-utils.ts`: VERIFIED (`formatExpiryShort`).

<!-- slug: sidebar-credit-balance -->

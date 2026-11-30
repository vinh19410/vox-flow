---
phase: 1
title: "Phase 1: Thêm section credit ở Sidebar và mobile header, TDD tests và POT"
status: done
priority: P2
effort: "1h"
dependencies: []
---

# Phase 1: Thêm section credit ở Sidebar và mobile header, TDD tests và POT

## Goal
Triển khai `SidebarCreditSection` và `HeaderCreditBadge` dùng `useQuotaStatus()`, tích hợp vào `Sidebar` và `BottomNav`, hoàn thiện unit tests theo TDD (Red -> Green), qua toàn bộ quality gates và kiểm chứng trực quan 3 viewport.

## Files to Create / Modify
- Create tests:
  - `apps/web/src/layouts/__tests__/credit-balance.test.tsx`
- Modify tests:
  - `apps/web/src/layouts/__tests__/bottom-nav.test.tsx`
- Create UI:
  - `apps/web/src/layouts/credit-balance.tsx`
- Modify UI:
  - `apps/web/src/layouts/user-card.tsx`
  - `apps/web/src/layouts/sidebar.tsx`
  - `apps/web/src/layouts/bottom-nav.tsx`

## Tasks & Steps

### Task 1.1 — Red Phase: Tạo và cập nhật unit tests
- Goal: Khóa hành vi `deriveCreditSummary`, `SidebarCreditSection`, `HeaderCreditBadge`, `Sidebar`, và `BottomNav` trước khi sửa UI.
- Target files and symbols: `apps/web/src/layouts/__tests__/credit-balance.test.tsx`, `apps/web/src/layouts/__tests__/bottom-nav.test.tsx`.
- Steps:
  1. Tạo `credit-balance.test.tsx` với `makeQuotaStatus` và `renderWithQuota` bao phủ tất cả nhánh paid/exhausted-sub/free/globalCap/clamping, loading skeleton, detached `null`, điều hướng `go("billing")`, thứ tự DOM trong `Sidebar`, và negative assertions (`điểm thi|điểm gói|điểm miễn phí|credits|lượt mở chi tiết`).
  2. Cập nhật `bottom-nav.test.tsx` giữ nguyên 7 test cũ và bổ sung test render `HeaderCreditBadge` trong `<header>` khi có `QueryClientProvider` + click điều hướng `go("billing")`.
- Success criteria: Chạy test failing đúng kỳ vọng do `credit-balance.tsx` và badge chưa tồn tại.
- Verify: `pnpm --filter web test src/layouts/__tests__/credit-balance.test.tsx src/layouts/__tests__/bottom-nav.test.tsx` exits non-zero.

### Task 1.2 — Green Phase: Triển khai `credit-balance.tsx` và tích hợp layout
- Goal: Cài đặt UI sạch sẽ, đúng design tokens và vượt qua 100% test.
- Target files and symbols: `credit-balance.tsx`, `user-card.tsx`, `sidebar.tsx`, `bottom-nav.tsx`.
- Steps:
  1. Tạo `apps/web/src/layouts/credit-balance.tsx` xuất `deriveCreditSummary`, `SidebarCreditSection`, `HeaderCreditBadge`.
  2. Cập nhật `user-card.tsx` nhận `className = "mt-auto"`.
  3. Cập nhật `sidebar.tsx` thêm `overflow-y-auto` và bọc `SidebarCreditSection` phía trên `UserCard` trong `<div className="mt-auto flex flex-col gap-3 pt-4">`.
  4. Cập nhật `bottom-nav.tsx` thêm `HeaderCreditBadge` cạnh `DropdownMenu` avatar trong `<header>`.
- Success criteria: Toàn bộ layout tests pass 100%.
- Verify: `pnpm --filter web test src/layouts/__tests__/credit-balance.test.tsx src/layouts/__tests__/bottom-nav.test.tsx src/layouts/__tests__/user-card.test.tsx src/layouts/__tests__/app-shell.test.tsx` exits `0`.

### Task 1.3 — Full Quality Gates
- Goal: Đảm bảo build, typecheck, no-mock và toàn bộ test web đều xanh.
- Target files and symbols: Toàn bộ workspace.
- Steps:
  1. Chạy `pnpm check-types`.
  2. Chạy `pnpm --filter web check:no-mock`.
  3. Chạy `pnpm --filter web exec vitest run --maxWorkers=2`.
- Success criteria: Mọi lệnh thoát `0`.
- Verify: All 3 commands exit `0`.

### Task 1.4 — POT Screenshots (3 viewports + states) & Cleanup
- Goal: Chụp ảnh `vite preview` qua Chromium CDP kiểm chứng 3 viewport và các trạng thái credit, xác nhận click điều hướng `/app/billing`, dọn sạch process nền.
- Target files and symbols: `plans/reports/<issue>-credit-*.png`.
- Steps:
  1. Kiểm tra cổng `4173` trống, chạy `vite preview` + script CDP scratch chụp paid (desktop/tablet/mobile), free (desktop/mobile), exhausted zero (desktop).
  2. Kiểm tra `scrollWidth <= innerWidth` và đọc trực tiếp tất cả ảnh bằng `read_file`.
  3. Tắt tiến trình nền và kiểm tra `ss -ltnp | grep 4173` trống.
- Success criteria: Ảnh rõ nét, không tràn ngang, điều hướng `/app/billing` hoạt động, cổng `4173` trống.
- Verify: `ss -ltnp | grep 4173` returns empty.

## Verification
- `pnpm --filter web test src/layouts/__tests__/credit-balance.test.tsx src/layouts/__tests__/bottom-nav.test.tsx src/layouts/__tests__/user-card.test.tsx src/layouts/__tests__/app-shell.test.tsx` exits `0`
- `pnpm check-types` exits `0`
- `pnpm --filter web check:no-mock` exits `0`
- `pnpm --filter web exec vitest run --maxWorkers=2` exits `0`
- `ss -ltnp | grep 4173` returns empty after screenshots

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

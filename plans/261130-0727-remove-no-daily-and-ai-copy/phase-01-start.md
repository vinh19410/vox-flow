---
phase: 1
title: "Phase 1: Dọn nhãn 'không trần ngày' và description thừa trên 14 tệp UI, cập nhật TDD tests và POT"
status: done
priority: P2
effort: "1h"
dependencies: []
---

# Phase 1: Dọn nhãn "không trần ngày" và description thừa trên 14 tệp UI, cập nhật TDD tests và POT

## Goal
Loại bỏ nhãn `"không trần ngày"` và các mô tả dài dòng / thiên hướng AI trên đúng 14 tệp UI thuộc `apps/web/src/features/`, cập nhật 8 tệp unit test theo TDD (Red → Green), vượt qua mọi cổng kiểm tra và hoàn tất POT.

## Files to Create / Modify
- Modify tests (8 files):
  - `apps/web/src/features/billing/__tests__/plan-grid.test.tsx`
  - `apps/web/src/features/__tests__/slice-a.test.tsx`
  - `apps/web/src/features/select/__tests__/select-setup-flow.test.tsx`
  - `apps/web/src/features/profile/__tests__/profile-screen.test.tsx`
  - `apps/web/src/features/profile/__tests__/avatar-modal.test.tsx`
  - `apps/web/src/features/billing/__tests__/billing-screen.test.tsx`
  - `apps/web/src/features/__tests__/slice-b.test.tsx`
  - `apps/web/src/features/exam/components/__tests__/live-transcript.test.tsx`
- Modify UI (14 files):
  - `apps/web/src/features/billing/data.ts`
  - `apps/web/src/features/select/components/quota-banner.tsx`
  - `apps/web/src/features/profile/profile-screen.tsx`
  - `apps/web/src/features/profile/components/avatar-modal.tsx`
  - `apps/web/src/features/dashboard/dashboard-screen.tsx`
  - `apps/web/src/features/dashboard/components/today-tasks.tsx`
  - `apps/web/src/features/dashboard/components/recent-attempt-card.tsx`
  - `apps/web/src/features/dashboard/components/countdown-card.tsx`
  - `apps/web/src/features/billing/billing-screen.tsx`
  - `apps/web/src/features/history/history-screen.tsx`
  - `apps/web/src/features/select/select-screen.tsx`
  - `apps/web/src/features/forecast/forecast-screen.tsx`
  - `apps/web/src/features/forecast/components/topic-detail-modal.tsx`
  - `apps/web/src/features/exam/components/live-transcript.tsx`

## Tasks & Steps

### Task 1.1 — Red Phase: Cập nhật & bổ sung 8 tệp unit test
- Goal: Các assertion mới khóa đúng danh sách chuỗi phải xóa và giữ nguyên nhánh fallback của `QuotaBanner`, fail trước khi sửa UI.
- Target files and symbols: 8 tệp test liệt kê ở trên.
- Steps:
  1. Cập nhật `plan-grid.test.tsx` (`"48 credit trong 7 ngày"`, `"120 credit trong 30 ngày"`, không chứa `/trần ngày/i`).
  2. Cập nhật `slice-a.test.tsx` (`"48 credit trong 7 ngày"`, không chứa `/trần ngày/i`).
  3. Cập nhật `select-setup-flow.test.tsx` (case paid `pointsRemaining: 45` không chứa `/trần ngày|trần hệ thống/i`; thêm case `pointsRemaining: 2, globalCapReached: true` vẫn hiện cảnh báo `"tạm chờ trần hệ thống"`; `SelectScreen` không hiện `"Câu hỏi lấy từ ngân hàng đề quý này"`; `TopicDetailModal` không hiện `"học thuộc"` / `"hỏi sâu vào ý bạn vừa nói"`).
  4. Cập nhật `profile-screen.test.tsx` và `avatar-modal.test.tsx` (negative assertions cho 5 mô tả ở `ProfileScreen` và `"cá nhân hóa"` ở `AvatarModal`).
  5. Cập nhật `billing-screen.test.tsx` (giữ dòng quy tắc mất/cộng dồn credit L108, phủ nhận `"không tự gia hạn ngầm"` và `"Lịch sử các biên nhận thanh toán"`).
  6. Cập nhật `slice-b.test.tsx` (`ForecastScreen`, `HistoryScreen`, `DashboardScreen`, cộng thêm direct render `<TodayTasks />` và `<RecentAttemptCard attempts={[]} />`).
  7. Cập nhật `live-transcript.test.tsx` (test `examiner-thinking` giữ dòng trạng thái chính, không có `<p>` và không có `"bám sát ý tưởng"`).
- Success criteria: Chạy 8 file test fails đúng các assertion mới.
- Verify: `pnpm --filter web test src/features/billing/__tests__/plan-grid.test.tsx src/features/__tests__/slice-a.test.tsx src/features/select/__tests__/select-setup-flow.test.tsx src/features/profile/__tests__/profile-screen.test.tsx src/features/profile/__tests__/avatar-modal.test.tsx src/features/billing/__tests__/billing-screen.test.tsx src/features/__tests__/slice-b.test.tsx src/features/exam/components/__tests__/live-transcript.test.tsx` exits non-zero with assertion failures.

### Task 1.2 — Green Phase: Cập nhật 14 tệp UI trong `apps/web/src/features/`
- Goal: Áp dụng chính xác thay đổi copy và dọn import thừa (`Info`, `cx`).
- Target files and symbols: 14 tệp UI liệt kê ở trên.
- Steps:
  1. Sửa `billing/data.ts` (L26, L43) và `select/components/quota-banner.tsx` (L41-45 bọc cả `<span>` trong điều kiện).
  2. Sửa `profile/profile-screen.tsx` (bỏ `sub` PageHead, 3 card `<p>`, footer `<p>` + `justify-end`) và `profile/components/avatar-modal.tsx` (bỏ `<p>`).
  3. Sửa `dashboard/dashboard-screen.tsx`, `today-tasks.tsx`, `recent-attempt-card.tsx`, `countdown-card.tsx` (bỏ `cx` import thừa và dòng L35).
  4. Sửa `billing/billing-screen.tsx`, `history/history-screen.tsx`, `select/select-screen.tsx`.
  5. Sửa `forecast/forecast-screen.tsx` (`description={filter !== "saved" && q ? ... : undefined}`), `forecast/components/topic-detail-modal.tsx` (bỏ `Info` import + callout), `exam/components/live-transcript.tsx` (bỏ `<p>`).
- Success criteria: Toàn bộ 8 file test pass 100%, không còn chuỗi thừa.
- Verify: `pnpm --filter web test src/features/billing/__tests__/plan-grid.test.tsx src/features/__tests__/slice-a.test.tsx src/features/select/__tests__/select-setup-flow.test.tsx src/features/profile/__tests__/profile-screen.test.tsx src/features/profile/__tests__/avatar-modal.test.tsx src/features/billing/__tests__/billing-screen.test.tsx src/features/__tests__/slice-b.test.tsx src/features/exam/components/__tests__/live-transcript.test.tsx` exits `0`.

### Task 1.3 — Grep Audit & Full Quality Gates
- Goal: Xác nhận không sót chuỗi cũ và toàn bộ workspace vượt qua test, build, typecheck, no-mock check.
- Target files and symbols: Toàn bộ `apps/web/src/` và workspace.
- Steps:
  1. Chạy `grep` kiểm tra 0 kết quả cho `"không trần ngày"`, `"Không áp dụng trần ngày"`, `"thuật toán AI"`, v.v. trong `apps/web/src/` (trừ `__tests__`).
  2. Chạy `pnpm --filter web test`, `pnpm check-types`, `pnpm --filter web check:no-mock`, `pnpm turbo run test --concurrency=1`.
- Success criteria: Mọi lệnh thoát `0`.
- Verify: All 4 gate commands exit `0`.

### Task 1.4 — POT Screenshots (3 viewports) & Cleanup
- Goal: Chụp ảnh `vite preview` qua Chromium CDP để kiểm chứng bố cục trực quan, đóng tiến trình sạch sẽ.
- Target files and symbols: `plans/reports/<issue>-*.png`.
- Steps:
  1. Đảm bảo cổng `4173` trống, chạy `vite preview` + script CDP scratch chụp `/app/billing`, `/app/select`, `/app/profile` (+ modal), `/app/dashboard` (+ empty), `/app/forecast` (+ modal), `/app/history` (empty).
  2. Kiểm tra `scrollWidth <= innerWidth` và đọc trực tiếp các ảnh bằng `read_file`.
  3. Tắt tiến trình nền và kiểm tra `ss -ltnp | grep 4173` trống.
- Success criteria: Ảnh chụp rõ nét, không tràn ngang, cổng `4173` được giải phóng.
- Verify: `ss -ltnp | grep 4173` returns empty.

## Verification
- `pnpm --filter web test` exits `0`
- `pnpm check-types` exits `0`
- `pnpm --filter web check:no-mock` exits `0`
- `pnpm turbo run test --concurrency=1` exits `0`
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

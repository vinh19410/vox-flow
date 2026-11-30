---
phase: 1
title: "Phase 1: Đơn giản hóa ScoringProgress và xác minh TDD + POT"
status: pending
priority: P2
effort: "1h"
dependencies: []
---

# Phase 1: Đơn giản hóa ScoringProgress và xác minh TDD + POT

## Goal
Thay thế thẻ tiến trình 3 bước nền trên màn `/scoring` bằng thẻ thông báo chung căn giữa cho học viên theo đúng quy trình TDD, vượt qua toàn bộ cổng test/typecheck/no-mock và kiểm chứng trực quan 3 viewport.

## Files to Create / Modify
- Modify: `apps/web/src/features/scoring/__tests__/scoring-screen.test.tsx`
- Modify: `apps/web/src/features/scoring/scoring-screen.tsx`
- Create (POT artifacts): `plans/reports/173-scoring-loading-desktop-1280x900.png`, `plans/reports/173-scoring-loading-tablet-768x1024.png`, `plans/reports/173-scoring-loading-mobile-390x844.png`

## Tasks & Steps

### Task 1.1 — Red Phase: Cập nhật và mở rộng unit test màn loading chấm bài
- **Goal:** Viết trước các assertion kiểm chứng `ScoringProgress` không render `scoring-step`, không lộ chữ hàng đợi/bước nền ở mọi pha (`submitting`, `queued`, `processing`, `done`), giữ riêng `submitting`, và thống nhất thông báo chung cho `queued`/`processing`/`done`.
- **Target files and symbols:** `apps/web/src/features/scoring/__tests__/scoring-screen.test.tsx` (các test trong `describe("ScoringScreen (forecast practice scoring)")`: dòng 67–100, dòng 191–196, dòng 372–380).
- **Steps:**
  1. Trong test `"submits the attempt, polls status every interval and opens the results route on done"` (dòng 67–100):
     - Trước `advance(0)` (`submitting`): kiểm tra `scoring-progress`, heading `"Đang gửi bài thi…"`, `scoring-status` bằng `"Hệ thống đang nhận câu trả lời của bạn."`, `screen.queryByTestId("scoring-step")` là `null`, và `document.body.textContent` không khớp `/lần chấm|lượt chấm|3 lần|chờ đến lượt|Chuyển giọng nói|Chấm 4 tiêu chí|Tổng hợp kết quả/i`.
     - Sau `advance(0)` (`queued`), sau `advance(POLL_INTERVAL_MS)` (`processing`), và sau `advance(POLL_INTERVAL_MS)` (`done` — vì `goResult` là spy nên component vẫn đang mount ở trạng thái `done`): kiểm tra heading `"Đang chấm bài của bạn"`, `scoring-status` bằng `"Quá trình chấm bài đang diễn ra, vui lòng chờ trong giây lát."`, và `screen.queryByTestId("scoring-step")` là `null`.
  2. Thay test `"never mentions multiple runs while scoring"` (dòng 191–196) bằng `it.each(["queued", "processing"] as const)("shows only a generic scoring notice without background steps or run details when %s", async (status) => { ... })` kiểm tra đủ heading `"Đang chấm bài của bạn"`, `scoring-status`, dòng nhắc `"Bài thi đã được lưu an toàn. Giữ trang này mở để xem kết quả ngay khi chấm xong."`, `queryByTestId("scoring-step") === null`, và `document.body.textContent` không khớp `/lần chấm|lượt chấm|3 lần|chờ đến lượt|Chuyển giọng nói|Chấm 4 tiêu chí|Tổng hợp kết quả/i`.
  3. Trong test `"re-enqueues scoring when it is not_scored"` (dòng 372–380), cập nhật dòng 378 sang `expect(screen.getByTestId("scoring-status").textContent).toBe("Quá trình chấm bài đang diễn ra, vui lòng chờ trong giây lát.");`.
- **Success criteria:** File test phản ánh đầy đủ hành vi mục tiêu và chưa nới lỏng bất kỳ assertion nào khác.
- **Verify:** `pnpm --filter web test src/features/scoring/__tests__/scoring-screen.test.tsx` exits non-zero with assertion failure (Red phase expected; exit 0 here is a failure because production code has not been updated yet).

### Task 1.2 — Green Phase: Cập nhật `ScoringProgress` trong `scoring-screen.tsx`
- **Goal:** Xóa `SCORING_STEPS` và `<ol>` các job nền, thống nhất subtitle cho `queued`/`processing`/`done`, và căn giữa dọc `<Card>`.
- **Target files and symbols:** `apps/web/src/features/scoring/scoring-screen.tsx` (`SCORING_STEPS` ở dòng 18–22; hàm `ScoringProgress` ở dòng 264–305).
- **Steps:**
  1. Xóa `export const SCORING_STEPS = [...] as const;` tại dòng 18–22 (đã grep xác nhận không có caller nào khác).
  2. Trong `ScoringProgress`:
     - Giữ `title`: `view.kind === "submitting" ? "Đang gửi bài thi…" : "Đang chấm bài của bạn"`.
     - Đổi `sub`: `view.kind === "submitting" ? "Hệ thống đang nhận câu trả lời của bạn." : "Quá trình chấm bài đang diễn ra, vui lòng chờ trong giây lát."`.
     - Cập nhật `<Card>` với `className="flex flex-col items-center p-7 text-center sm:p-8"`, giữ `data-testid="scoring-progress"` và `aria-live="polite"`.
     - Đặt spinner badge căn giữa giữ đủ `grid shrink-0`: `className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand"` chứa `<Loader2 size={26} className="animate-spin" aria-hidden />`.
     - Render `<h1 className="mt-5 text-lg leading-tight font-bold text-ink sm:text-xl">{title}</h1>`, `<p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-2" data-testid="scoring-status">{sub}</p>`, và footer `<p className="mt-6 w-full border-t border-line pt-4 text-xs leading-relaxed text-subtle">Bài thi đã được lưu an toàn. Giữ trang này mở để xem kết quả ngay khi chấm xong.</p>`.
     - Xóa hoàn toàn khối `<ol>` ánh xạ `SCORING_STEPS`.
- **Success criteria:** Không còn `SCORING_STEPS`, không còn `data-testid="scoring-step"`, icon spinner căn giữa đúng trong ô `56x56px`, giữ nguyên mọi trạng thái lỗi/retry/fallback trong `ScoringScreen`.
- **Verify:** `pnpm --filter web test src/features/scoring/__tests__/scoring-screen.test.tsx` exits 0 and all tests in the file pass.

### Task 1.3 — Regression, Type Check & No-Mock Gates
- **Goal:** Đảm bảo không có regression trên toàn bộ web suite, build production và typecheck sạch sẽ.
- **Target files and symbols:** Toàn bộ workspace `apps/web` và monorepo (`pnpm check-types`).
- **Steps:**
  1. Chạy unit test hook `use-scoring-job.test.ts`.
  2. Chạy toàn bộ test suite `apps/web`.
  3. Chạy `pnpm check-types` (bao gồm `apps/web` `vite build && tsc --noEmit`).
  4. Chạy `pnpm --filter web check:no-mock`.
- **Success criteria:** Tất cả 4 lệnh thoát `0` với 0 test lỗi, 0 lỗi type/build, và `OK: no mock markers in dist`.
- **Verify:**
  - `pnpm --filter web test src/features/scoring/__tests__/use-scoring-job.test.ts` exits 0.
  - `pnpm --filter web test` exits 0.
  - `pnpm check-types` exits 0.
  - `pnpm --filter web check:no-mock` exits 0 and prints `OK: no mock markers in dist`.

### Task 1.4 — Chụp & kiểm chứng trực quan 3 viewport trên `vite preview`
- **Goal:** Thu thập bằng chứng ảnh chụp màn hình 3 viewport (`1280x900`, `768x1024`, `390x844`) cho comment POT trên GitHub issue `#173`.
- **Target files and symbols:** `plans/reports/173-scoring-loading-desktop-1280x900.png`, `plans/reports/173-scoring-loading-tablet-768x1024.png`, `plans/reports/173-scoring-loading-mobile-390x844.png`.
- **Steps:**
  1. Kiểm tra cổng `4173` trống (`ss -ltnp | grep 4173 || true`) và chắc chắn `pnpm --filter web build` vừa chạy trên mã nguồn mới nhất; khởi chạy `pnpm --filter web exec vite preview --host 127.0.0.1 --port 4173 --strictPort` dưới dạng background daemon và đợi HTTP 200.
  2. Chạy script Playwright/CDP ngoài repo (trong `scratch/`) điều khiển Chrome for Testing với `Fetch.enable` (pattern `*`) **trước** khi gọi `Page.navigate`, khớp theo pathname bất kể host:
     - Trả `204` cho mọi preflight `OPTIONS` cùng header CORS (`Access-Control-Allow-Origin: http://127.0.0.1:4173`, `Access-Control-Allow-Credentials: true`, `Access-Control-Allow-Methods: GET, POST, OPTIONS`, và phản chiếu `access-control-request-headers` hoặc fallback `content-type, authorization, x-trpc-source`).
     - Mọi response mock cho pathname chứa `/api/auth/get-session` hoặc `/trpc/` đều gắn đủ `Access-Control-Allow-Origin: http://127.0.0.1:4173` và `Access-Control-Allow-Credentials: true`.
     - `/api/auth/get-session` → trả `{ session: { id: "pot-session", userId: "pot-user" }, user: { id: "pot-user", name: "Học viên mẫu", email: "learner@example.com" } }` (tránh `useProfileHydration` reset `AppState`).
     - `/trpc/` → tách danh sách procedure theo dấu phẩy từ pathname (hỗ trợ `httpBatchLink` gộp nhiều procedure), trả JSON array `[{ result: { data } }, ...]` khi `batch=1` (hoặc object đơn nếu không batch):
       - `profile.get` → `{ onboardedAt: "2026-11-01T00:00:00.000Z", targetBand: 7.0, examDate: null, voice: "uk-f" }` (đủ điều kiện `requireOnboarded`).
       - `privacy.getConsent` → `{ save: true, calibration: false, train: false }`.
       - `scoring.status` → `{ attemptId: "att-pot-1", status: "processing", scorable: true, manualRetries: 0, canRetry: true }`.
     - `Page.addScriptToEvaluateOnNewDocument` nạp `sessionStorage.setItem("vox-flow-proto-state-v3", JSON.stringify({ mode: "full", voice: "uk-f", practice: null, scoringAttempt: { kind: "attempt", attemptId: "att-pot-1", submitted: true } }))`.
  3. Mở `http://127.0.0.1:4173/scoring`, kiểm tra DOM (`scoring-step` = 0, `scrollWidth <= innerWidth`, đúng heading `"Đang chấm bài của bạn"` và thông báo chung `"Quá trình chấm bài đang diễn ra, vui lòng chờ trong giây lát."`), chụp 3 viewport vào `plans/reports/173-scoring-loading-*.png`, đóng Chrome và **tắt ngay** daemon `vite preview` (trong `try/finally`).
  4. Đọc cả 3 file PNG bằng `read_file` để kiểm tra thị giác.
- **Success criteria:** Cả 3 ảnh rõ nét, spinner căn giữa ô vuông, card căn giữa cân đối, không cắt chữ, không tràn ngang, không có bước nền hay thanh `ScreenMap`.
- **Verify:** `ls -lh plans/reports/173-scoring-loading-*.png` lists all 3 non-empty PNG files and exits 0, and `ss -ltnp | grep 4173` returns empty (exit 1, no preview server left running).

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

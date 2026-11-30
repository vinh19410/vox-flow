---
title: "Simplify scoring loading card to generic status message"
description: "Remove background job step list and internal queue wording from ScoringProgress, showing a centered generic grading notice instead."
status: completed
priority: P2
effort: 1h
issue: 173
branch: vinh19410/hide-grading-loading-background
tags: [frontend, ui, scoring]
created: 2026-11-30
---

# Đơn giản hóa màn loading chấm bài (`/scoring`)

Tracking: #173

## Bối cảnh & Mục tiêu

Màn hình loading khi chờ chấm bài (`ScoringProgress` trong `apps/web/src/features/scoring/scoring-screen.tsx`) hiện đang hiển thị tiêu đề trạng thái hàng đợi (`"Bài thi đang chờ đến lượt chấm."`) cùng danh sách 3 bước xử lý nền (`1. Chuyển giọng nói thành chữ`, `2. Chấm 4 tiêu chí`, `3. Tổng hợp kết quả`). Yêu cầu sản phẩm là ẩn toàn bộ chi tiết job background bên dưới và chỉ hiển thị thông báo chung chung, rõ ràng để học viên biết quá trình chấm bài đang diễn ra.

## Advisor Scope Lock (`--advice`)

- **Locked Scope:**
  - `apps/web/src/features/scoring/scoring-screen.tsx` — xóa `SCORING_STEPS` và khối `<ol>`, gom `queued` và `processing` về thông báo chung `"Quá trình chấm bài đang diễn ra, vui lòng chờ trong giây lát."` (giữ riêng `submitting`), chuyển `<Card>` sang bố cục căn giữa theo chiều dọc (giữ `grid shrink-0` cho spinner badge).
  - `apps/web/src/features/scoring/__tests__/scoring-screen.test.tsx` — cập nhật và mở rộng unit test theo TDD cho `submitting`, `queued`, `processing`, `done` và invariant không lộ job nền/`lượt chấm`.
  - Ảnh chụp kiểm chứng trực quan 3 viewport (`1280x900`, `768x1024`, `390x844`) trong `plans/reports/`.
- **Explicit Non-Goals:**
  - Không sửa `apps/web/src/features/scoring/use-scoring-job.ts` hay `apps/web/src/features/scoring/__tests__/use-scoring-job.test.ts`.
  - Không sửa `apps/web/src/features/results/results-screen.tsx` (`results-scoring` đã hiển thị thông báo chung) hay `apps/web/src/features/results/components/band-hero.tsx`.
  - Không sửa `apps/web/src/routes/__root.tsx` (meta description toàn site ở dòng 24 là ngoài phạm vi màn loading chấm bài, ghi nhận làm follow-up nếu sản phẩm muốn đổi copy SEO sau).
  - Không sửa `apps/web/src/test/fixtures/scoring-data.ts` hay `apps/web/src/features/app-state/__tests__/state-and-data.test.ts`.
  - Không sửa backend, DB, `apps/web/src/routeTree.gen.ts` hay `docs/_reverse/scoring-results/*` (bản chụp nháp tái lập từ code).

## Done means

1. Khi màn `/scoring` ở trạng thái đang chấm (`in_progress` với `queued` hoặc `processing`, và `done`), `ScoringProgress` chỉ hiển thị spinner, tiêu đề `"Đang chấm bài của bạn"`, thông báo chung `"Quá trình chấm bài đang diễn ra, vui lòng chờ trong giây lát."`, và dòng nhắc giữ trang mở; **0 phần tử** `data-testid="scoring-step"` và không có copy về bước nền hay `chờ đến lượt chấm`.
2. Trạng thái `submitting` giữ tiêu đề `"Đang gửi bài thi…"` và mô tả `"Hệ thống đang nhận câu trả lời của bạn."` để trung thực khi vẫn đang đẩy bản ghi âm lên máy chủ, và cũng không hiển thị bước nền hay copy hàng đợi.
3. `<Card>` của `ScoringProgress` giữ bề mặt card viền liền (`border-line bg-white`, `rounded-3xl`) căn giữa theo chiều dọc trong container `max-w-md` (giữ `grid shrink-0` trên spinner badge, `data-testid="scoring-progress"`, `data-testid="scoring-status"`, `aria-live="polite"`, và thẻ heading `<h1>`).
4. Tất cả unit test liên quan, toàn bộ `pnpm --filter web test`, `pnpm check-types`, và `pnpm --filter web check:no-mock` đều thoát `0`.
5. Kiểm chứng trực quan 3 viewport (`1280x900`, `768x1024`, `390x844`) trên bundle production (`vite preview --strictPort`) xác nhận giao diện cân đối, không tràn ngang, không hiển thị thanh dev `ScreenMap`.

## Phạm vi tệp sở hữu

- `apps/web/src/features/scoring/scoring-screen.tsx`
- `apps/web/src/features/scoring/__tests__/scoring-screen.test.tsx`

## Phases

| # | Phase | Status |
|---|-------|--------|
| 1 | [Phase 1: Đơn giản hóa ScoringProgress và xác minh TDD + POT](./phase-01-start.md) | Pending |

## Success Criteria

- [ ] Red phase unit test chạy thất bại đúng kỳ vọng trước khi sửa code UI.
- [ ] `ScoringProgress` xóa `SCORING_STEPS`, bỏ `<ol>`, dùng copy chung cho `queued`/`processing`/`done` và bố cục `<Card>` căn giữa dọc (spinner badge có `grid shrink-0`).
- [ ] `pnpm --filter web test src/features/scoring/__tests__/scoring-screen.test.tsx`, `pnpm --filter web test`, `pnpm check-types`, và `pnpm --filter web check:no-mock` đều đạt.
- [ ] 3 ảnh chụp POT trên `vite preview` đạt kiểm tra trực quan (không tràn, căn giữa sạch, không còn bước nền).

## Red Team Review

### Session — 2026-11-30
**Reviewers:** Security Adversary (Fact Checker) + Assumption Destroyer (Fact Checker)
**Findings:** 6 unique adjudicated findings (5 accepted, 1 rejected)
**Severity breakdown:** 1 Critical, 2 High, 3 Medium (1 rejected Medium)

| # | Finding | Severity | Disposition | Applied To |
|---|---------|----------|-------------|------------|
| 1 | CDP mock bỏ sót CORS preflight/headers, `httpBatchLink` array envelope, `onboardedAt` & `useProfileHydration` | Critical | Accept | Phase 1 (Task 1.4) |
| 2 | Thiếu `grid shrink-0` trên `<span>` spinner badge phá vỡ căn giữa icon | High | Accept | Plan & Phase 1 (Task 1.2) |
| 3 | Lệnh `pnpm --filter web serve -- ...` truyền literal `--` và thiếu `--strictPort` | High | Accept | Phase 1 (Task 1.4) |
| 4 | Placeholder `<issue>` trong đường dẫn/lệnh Verify POT chưa ràng buộc số issue | Medium | Accept | Phase 1 (Files & Task 1.4 — gắn số issue ngay khi tạo ở Step 2) |
| 5 | Thiếu assertion cho `view.kind === "done"` và regex phủ định cho `submitting` | Medium | Accept | Plan & Phase 1 (Task 1.1) |
| 6 | Câu chữ Done means #3 gây hiểu nhầm về `<EmptyState bordered>` so với `<Card>` | Medium | Accept | Plan (`Done means` #3) |
| 7 | Meta description `__root.tsx:24` ghi `"Chấm 3 lần lấy trung vị"` | Medium | Reject (ngoài phạm vi) | Plan (`Explicit Non-Goals`) |

### Whole-Plan Consistency Sweep
- Files reread: `plan.md`, `phase-01-start.md`
- Decision deltas checked: 6 (Task 1.4 CDP/vite preview contract, `grid shrink-0` badge class, `done`/`submitting` assertions, Done means #3 wording, `<issue>` binding rule, `__root.tsx` explicit non-goal)
- Reconciled stale references: 0 remaining
- Unresolved contradictions: 0

## Validation Log

### Verification Results — 2026-11-30
- **Tier:** Light (1 phase)
- **Claims checked:** 12
- **Verified:** 12 | **Failed:** 0 | **Unverified:** 0
  - `apps/web/src/features/scoring/scoring-screen.tsx:18-22,24-81,264-305`: VERIFIED
  - `apps/web/src/features/scoring/__tests__/scoring-screen.test.tsx:55,67-100,191-196,372-380`: VERIFIED
  - `apps/web/src/features/scoring/use-scoring-job.ts:1-372`: VERIFIED
  - `apps/web/src/features/results/results-screen.tsx:191-204`: VERIFIED
  - `apps/web/src/routes/_proto/route.tsx:31-35,41` & `apps/web/src/routes/_proto/scoring.tsx:7`: VERIFIED
  - `apps/web/src/lib/auth-guard.ts:24-70` & `apps/web/src/utils/trpc.ts:24-36`: VERIFIED
  - `apps/web/src/features/app-state/use-profile-hydration.ts:33-94` & `store.tsx:7`: VERIFIED
  - `apps/web/package.json:7-12` & `apps/web/scripts/check-no-mock-in-dist.mjs:1-54`: VERIFIED
  - `apps/web/src/routes/__root.tsx:24`: VERIFIED

### Whole-Plan Consistency Sweep
- Files reread: `plan.md`, `phase-01-start.md`
- Decision deltas checked: 6
- Reconciled stale references: 0
- Unresolved contradictions: 0

<!-- slug: hide-grading-loading-background -->

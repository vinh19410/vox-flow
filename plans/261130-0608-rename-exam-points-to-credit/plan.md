---
title: "Rename student quota and plan units from exam points to credit"
description: "Update all student-facing quota and package copy in apps/web and PRD/D-13 from 'điểm thi'/'điểm' to 'credit' while keeping IELTS score copy, 'lượt mở chi tiết', apps/admin, and DB/API untouched."
status: completed
priority: P2
effort: 1h
issue: 175
branch: vinh19410/rename-exam-points
tags: [frontend, ui, billing, quota, docs]
created: 2026-11-30
---

# Đổi đơn vị hạn mức/gói từ "điểm thi" / "điểm" sang "credit" trên giao diện học viên và PRD/D-13

Tracking: #175

## Bối cảnh & Mục tiêu

Hiện nay thông tin gói trả phí và hạn mức lượt thi trên giao diện học viên (`apps/web`) đang dùng `"điểm thi"` / `"điểm"` / `"điểm gói"` (ví dụ `48 điểm thi`, `Còn 45/48 điểm`, `3 điểm miễn phí/ngày`), dễ gây nhầm lẫn với `"điểm số"` / `"band điểm"` IELTS Speaking. Theo lựa chọn đã chốt với người sở hữu sản phẩm:
- Đồng bộ toàn bộ đơn vị hạn mức/gói trên giao diện học viên (`apps/web`) sang `"credit"` (viết thường `credit` giữa câu, viết hoa `Credit` ở đầu câu, không thêm `s`).
- Cập nhật đồng bộ `docs/_product/prd.md` và `docs/product-decisions.md` (D-13).
- Giữ nguyên: `"lượt mở chi tiết"` / `"3 lượt chi tiết"`, toàn bộ copy điểm số IELTS (`band điểm`, `điểm số`, `chấm điểm`, `giảm điểm`, `điểm Fluency`, `bảng điểm`, `điểm mạnh/yếu`, `điểm nghẽn`, `điểm thi thật`, `báo lỗi điểm thi`), `apps/admin/*` (tránh đụng nhãn `Credit xem chi tiết`), và toàn bộ DB/API/env (`points`, `pointsRemaining`, `planPointsTotal`, `QUOTA_EXCEEDED`, `BILLING_POINTS_*`).

## Done means

1. Toàn bộ 15 tệp UI/copy trong `apps/web/src/` hiển thị đơn vị `"credit"` nhất quán cho hạn mức miễn phí, chi phí chế độ thi/forecast/luyện lại, và thông tin gói trả phí; không còn `"điểm thi"`, `"điểm gói"`, `"điểm miễn phí"`, `"điểm luyện thi"` trong UI học viên.
2. Toàn bộ copy điểm số/chấm điểm IELTS và `"lượt mở chi tiết"` (`3 lượt chi tiết`) trong `apps/web/src/` được giữ nguyên hoàn toàn.
3. Không sửa bất kỳ tệp nào trong `apps/admin/*`, `packages/*` (DB schema, migrations, API routers, types), hay `apps/web/src/routeTree.gen.ts`.
4. `docs/_product/prd.md` và `docs/product-decisions.md` (D-13) được cập nhật đồng bộ thuật ngữ `credit`.
5. Unit test cập nhật và bổ sung mới (`billing-screen.test.tsx`, `profile-screen.test.tsx`, `plan-grid.test.tsx`, `slice-a.test.tsx`, `select-setup-flow.test.tsx`, `topic-card.test.tsx`, `exam-submit.test.tsx`, `scored-results.test.tsx`, `use-scoring-job.test.ts`), toàn bộ `pnpm --filter web test`, `pnpm --filter web check:no-mock`, `pnpm check-types`, và `pnpm run test` đều đạt `0`.
6. PR nhắm `dev` được tạo, vượt qua review, merge (`--squash`), `Deploy Beta (dev)` CI xanh, và issue GitHub (thuộc Project 15, có nhãn `ai-handle`) có comment POT kèm ảnh chụp kiểm chứng 3 viewport.

## Phạm vi tệp sở hữu

- **Code `apps/web` (15 tệp):**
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
- **Tests `apps/web` (9 tệp, gồm 1 tệp mới):**
  - `apps/web/src/features/__tests__/slice-a.test.tsx`
  - `apps/web/src/features/billing/__tests__/plan-grid.test.tsx`
  - `apps/web/src/features/billing/__tests__/billing-screen.test.tsx` (mới)
  - `apps/web/src/features/profile/__tests__/profile-screen.test.tsx`
  - `apps/web/src/features/select/__tests__/select-setup-flow.test.tsx`
  - `apps/web/src/features/forecast/__tests__/topic-card.test.tsx`
  - `apps/web/src/features/exam/__tests__/exam-submit.test.tsx`
  - `apps/web/src/features/results/__tests__/scored-results.test.tsx`
  - `apps/web/src/features/scoring/__tests__/use-scoring-job.test.ts`
- **Tài liệu sản phẩm (2 tệp):**
  - `docs/_product/prd.md`
  - `docs/product-decisions.md`

## Phases

| # | Phase | Status |
|---|-------|--------|
| 1 | [Phase 1: Đổi đơn vị sang credit trên apps/web, tài liệu PRD/D-13 và POT](./phase-01-start.md) | Pending |

## Success Criteria

- [x] Red phase unit test chạy thất bại đúng kỳ vọng trước khi sửa code UI.
- [x] Tất cả 15 tệp UI và 9 tệp test trong `apps/web` chuyển sang `credit` đầy đủ, không lọt chuỗi điểm số IELTS hay `lượt mở chi tiết`.
- [x] `docs/_product/prd.md` và `docs/product-decisions.md` cập nhật đồng bộ.
- [x] `pnpm --filter web test`, `pnpm --filter web check:no-mock`, `pnpm check-types`, `pnpm run test` đều thoát `0`.
- [x] Ảnh chụp POT 3 viewport (`1280x900`, `768x1024`, `390x844`) cho `/app/billing` và desktop `/` + `/app/select` rõ nét, không tràn ngang, đúng chữ `credit`.

## Red Team Review

### Session — 2026-11-30
**Reviewers:** Assumptions, Failure, Scope, Security checks
**Findings:** 4 findings checked and resolved in Phase 1:
1. **Assumptions (IELTS score collision):** `hero.tsx:28`, `promises-section.tsx:9`, `profile-screen.tsx:187,296,414`, `exam-screen.tsx:295`, `results-screen.tsx` (`chấm điểm`), `prd.md:36,63` (`báo lỗi điểm thi`, `band điểm thi thật`) all contain `"điểm"` / `"điểm thi"` referring to IELTS band scores — excluded explicitly via line-level targets and post-edit `git grep` audit.
2. **Scope (Detail credits & Admin collision):** `"3 lượt chi tiết"` / `"lượt mở chi tiết"` and `apps/admin/*` (`Credit xem chi tiết`) are explicitly untouched per user decision.
3. **Failure (`billing-screen.test.tsx` & `profile-screen.test.tsx` mocking):** `BillingScreen` reads both `trpc.billing.status`/`orders` and `trpc.quota.status`; `ProfileScreen` uses `useBillingStatus` via `@/utils/trpc` or `QueryClientProvider`. Phase 1 explicitly inspects existing test harnesses before writing new tests.
4. **Security & Process (CDP POT screenshots):** Use synthetic mock payloads only (no secrets/PII), handle CORS preflight & `httpBatchLink` array envelopes, and terminate `vite preview` + Chromium in `finally` verifying port `4173` is freed.

## Validation Log

### Verification Results — 2026-11-30
- **Tier:** Light (1 phase)
- **Verified against live repo:**
  - `apps/web/src/features/billing/data.ts:18,26,34,43`: VERIFIED
  - `apps/web/src/features/billing/billing-screen.tsx:76,79,83,95,98,100,108`: VERIFIED
  - `apps/web/src/features/landing/components/{hero.tsx:34,pricing-teaser.tsx:22,promises-section.tsx:13}`: VERIFIED
  - `apps/web/src/features/profile/profile-screen.tsx:406,408`: VERIFIED
  - `apps/web/src/features/select/components/{quota-banner.tsx:38,43,65,69,95,96,99,125,126,mode-grid.tsx:73,77,pre-exam-card.tsx:22,48,49}`: VERIFIED
  - `apps/web/src/features/select/use-quota-status.ts:18,203,212,214`: VERIFIED
  - `apps/web/src/features/forecast/{components/topic-card.tsx:24,components/topic-detail-modal.tsx:42,53,102,forecast-screen.tsx:172}`: VERIFIED
  - `apps/web/src/features/exam/exam-screen.tsx:226` & `apps/web/src/features/results/results-screen.tsx:213,566`: VERIFIED
  - `docs/_product/prd.md:51,89,90,104,140-144` & `docs/product-decisions.md:17`: VERIFIED

<!-- slug: rename-exam-points-to-credit -->

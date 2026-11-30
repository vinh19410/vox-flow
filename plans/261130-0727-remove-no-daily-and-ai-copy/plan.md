---
title: "Remove no-daily plan label and verbose AI descriptions in web app"
description: "Remove '(không trần ngày)' from paid plans and QuotaBanner, and strip verbose/AI-sounding descriptions across student-facing /app/* screens and exam room while keeping Landing marketing copy, apps/admin, and backend/PRD D-13 untouched."
status: completed
priority: P2
effort: 1h
issue: 178
branch: vinh19410/chore-remove-no-daily
tags: [frontend, ui, copy, cleanup]
created: 2026-11-30
---

# Bỏ nhãn "không trần ngày" và dọn description dài dòng, thiên hướng AI trong `apps/web`

Tracking: #178

## Bối cảnh & Mục tiêu

- Bỏ nhãn `"không trần ngày"` khỏi quyền lợi gói 7 ngày, gói 30 ngày (`apps/web/src/features/billing/data.ts`) và dòng `"Không áp dụng trần ngày hay trần hệ thống"` trên `QuotaBanner` (`apps/web/src/features/select/components/quota-banner.tsx`).
- Rà soát và bỏ toàn bộ các `description` / `PageHead.sub` / thông báo phụ dài dòng, lặp lại hoặc mang văn phong AI trong ứng dụng học viên (`/app/*` và phòng thi) theo phạm vi Option 1 đã chốt với người sở hữu sản phẩm.
- Giữ nguyên: quy tắc D-13 ở backend & `docs/_product/prd.md` / `docs/product-decisions.md`, `apps/admin/*`, copy marketing trên Landing (`hero.tsx`, `promises-section.tsx`), `/terms`, `/onboarding`, eyebrow (`S07`, `S19`, `S22–S24`), dòng điều kiện mất/cộng dồn credit ở `billing-screen.tsx:108`, và nhánh fallback `"tạm chờ trần hệ thống"` trong `QuotaBanner` khi gói còn `< 3` credit và chạm trần hệ thống.

## Done means

1. Không còn nhãn `"không trần ngày"` hoặc `"Không áp dụng trần ngày hay trần hệ thống"` trong UI học viên (`apps/web/src/`).
2. Toàn bộ 14 tệp UI mục tiêu trong `apps/web/src/features/` được dọn sạch description dài dòng/AI-ish, không để lại thẻ HTML rỗng hay import thừa (`Info`, `cx`).
3. Toàn bộ 8 tệp unit test được cập nhật theo quy trình TDD (Red → Green), có negative assertions xác nhận các câu bị xóa không xuất hiện và vẫn giữ nhánh cảnh báo fallback của `QuotaBanner`.
4. `pnpm --filter web test`, `pnpm check-types`, `pnpm --filter web check:no-mock`, và `pnpm turbo run test --concurrency=1` đều thoát `0`.
5. Chụp và kiểm tra trực quan ảnh POT 3 viewport trên `vite preview` cho 5 nhóm màn hình + `/app/history` rỗng, không tràn ngang, không lệch bố cục.
6. PR nhắm `dev` được review, qua cổng `kongming`, merge (`--squash`), `Deploy Beta (dev)` CI xanh, và comment POT gắn permalink SHA đầy đủ được đăng lên GitHub issue (thuộc Project 15, có nhãn `ai-handle`).

## Phạm vi tệp sở hữu

- **UI `apps/web/src/features/` (14 tệp):**
  1. `apps/web/src/features/billing/data.ts`
  2. `apps/web/src/features/select/components/quota-banner.tsx`
  3. `apps/web/src/features/profile/profile-screen.tsx`
  4. `apps/web/src/features/profile/components/avatar-modal.tsx`
  5. `apps/web/src/features/dashboard/dashboard-screen.tsx`
  6. `apps/web/src/features/dashboard/components/today-tasks.tsx`
  7. `apps/web/src/features/dashboard/components/recent-attempt-card.tsx`
  8. `apps/web/src/features/dashboard/components/countdown-card.tsx`
  9. `apps/web/src/features/billing/billing-screen.tsx`
  10. `apps/web/src/features/history/history-screen.tsx`
  11. `apps/web/src/features/select/select-screen.tsx`
  12. `apps/web/src/features/forecast/forecast-screen.tsx`
  13. `apps/web/src/features/forecast/components/topic-detail-modal.tsx`
  14. `apps/web/src/features/exam/components/live-transcript.tsx`
- **Unit tests `apps/web/src/features/` (8 tệp):**
  1. `apps/web/src/features/billing/__tests__/plan-grid.test.tsx`
  2. `apps/web/src/features/__tests__/slice-a.test.tsx`
  3. `apps/web/src/features/select/__tests__/select-setup-flow.test.tsx`
  4. `apps/web/src/features/profile/__tests__/profile-screen.test.tsx`
  5. `apps/web/src/features/profile/__tests__/avatar-modal.test.tsx`
  6. `apps/web/src/features/billing/__tests__/billing-screen.test.tsx`
  7. `apps/web/src/features/__tests__/slice-b.test.tsx`
  8. `apps/web/src/features/exam/components/__tests__/live-transcript.test.tsx`

## Phases

| # | Phase | Status |
|---|-------|--------|
| 1 | [Phase 1: Dọn nhãn "không trần ngày" và description thừa trên 14 tệp UI, cập nhật TDD tests và POT](./phase-01-start.md) | Done |

## Success Criteria

- [x] Red phase unit test chạy thất bại đúng kỳ vọng trước khi sửa UI.
- [x] Tất cả 14 tệp UI sạch copy thừa/AI, không còn `"không trần ngày"`, không có import thừa.
- [x] Tất cả 8 tệp test pass, giữ nguyên nhánh cảnh báo fallback của `QuotaBanner` (`pointsRemaining < 3 && globalCapReached`).
- [x] `pnpm --filter web exec vitest run --maxWorkers=2` (`44/44`), `pnpm check-types` (`9/9`), `pnpm --filter web check:no-mock`, và các package `@vox-flow/*` (`--maxWorkers=2` / `1`) đều thoát `0` (chờ CI `PR Checks` xác nhận `pnpm run test` nguyên bản).
- [x] Ảnh POT 3 viewport rõ nét, không tràn ngang, bố cục cân đối.

## Red Team Review

### Session — 2026-11-30 (Kongming Checkpoint 1)
**Findings checked & resolved:**
1. **`QuotaBanner` fallback trap:** Chỉ ẩn `"Không áp dụng trần ngày hay trần hệ thống"`; bọc cả thẻ `<span>` trong `{sub.pointsRemaining < 3 && status.globalCapReached && (...)}` để tránh thẻ `<span>` rỗng tạo khoảng trống và giữ nguyên nhánh cảnh báo `"tạm chờ trần hệ thống"`.
2. **`ForecastScreen` empty state (`saved` + `q`):** Dùng `description={filter !== "saved" && q ? \`Không tìm thấy kết quả cho "${q}".\` : undefined}` để không lệch với title `"Chưa có chủ đề nào được lưu"`.
3. **Header alignment & Accessibility:** `PageHead` hỗ trợ `sub?: ReactNode`; `ProfileScreen` & `AvatarModal` dùng `flex items-center gap-3` nên bỏ `<p>` sẽ tự căn giữa `h2`/`h3`; `Modal` không gắn `aria-describedby`.
4. **Unused imports & Gate commands:** Xóa `Info` trong `topic-detail-modal.tsx` và `cx` trong `countdown-card.tsx`. Repo không có `pnpm check` (dùng `pnpm check-types` và `pnpm turbo run test --concurrency=1`); chạy test đơn lẻ bằng `pnpm --filter web test <relative-path>` (không dùng `--`).

## Validation Log

- Preflight grep xác nhận không có chuỗi `"không trần ngày"` ở `/terms`, `packages/ui`, hay thư mục E2E ngoài `apps/web/src/features/`.

<!-- slug: remove-no-daily-and-ai-copy -->

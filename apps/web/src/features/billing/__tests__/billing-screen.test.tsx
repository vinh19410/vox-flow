import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { QuotaStatus } from "@vox-flow/api/quota/quota";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { BillingReceiptItem, BillingStatusData } from "@/features/billing/use-billing-status";
import { renderWithApp } from "@/test/harness";
import { trpc } from "@/utils/trpc";

import { BillingScreen } from "../billing-screen";

function makeQuotaStatus(overrides: Partial<QuotaStatus> = {}): QuotaStatus {
  const remainingPoints = overrides.remainingPoints ?? 3;
  return {
    entitlement: "free",
    subscription: null,
    usingFreeFallback: false,
    dailyLimit: 3,
    usedPoints: 3 - remainingPoints,
    remainingPoints,
    globalCapReached: false,
    globalRemainingCanAfford: {
      full: true,
      part: true,
      forecastP1: true,
      forecastP23: true,
      singleQuestion: true,
      retake: true,
    },
    resetAtMs: Date.UTC(2026, 10, 30, 17, 0, 0),
    costs: {
      full: 3,
      part: 1,
      forecastP1: 1,
      forecastP23: 2,
      singleQuestion: 1,
      firstRetake: 0,
      extraRetake: 1,
    },
    ...overrides,
  };
}

function renderBillingScreen(options: {
  billingStatus: BillingStatusData;
  quotaStatus: QuotaStatus;
  orders?: BillingReceiptItem[];
}) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  qc.setQueryData(trpc.billing.status.queryKey(), options.billingStatus, { updatedAt: Date.now() });
  qc.setQueryData(trpc.billing.listOrders.queryKey(), options.orders ?? [], { updatedAt: Date.now() });
  qc.setQueryData(trpc.quota.status.queryKey(), options.quotaStatus, { updatedAt: Date.now() });

  return renderWithApp(
    <QueryClientProvider client={qc}>
      <BillingScreen />
    </QueryClientProvider>,
  );
}

describe("BillingScreen credit terminology", () => {
  it("renders credit terminology for free users without 'điểm thi' or 'điểm gói'", () => {
    renderBillingScreen({
      billingStatus: { subscription: null, detailCredits: 0 },
      quotaStatus: makeQuotaStatus({ remainingPoints: 3 }),
    });

    expect(screen.getByText("3/3 credit miễn phí hôm nay")).toBeTruthy();
    expect(
      screen.getByText("Nâng cấp để xem chi tiết 4 tiêu chí, bằng chứng và có thêm credit luyện thi."),
    ).toBeTruthy();
    expect(
      screen.getByText("Credit chưa dùng hết sẽ mất khi gói hết hạn; mua thêm gói sẽ được cộng dồn ngày và credit."),
    ).toBeTruthy();
    expect(screen.queryByText(/không tự gia hạn ngầm/i)).toBeNull();
    expect(screen.queryByText(/Lịch sử các biên nhận thanh toán/i)).toBeNull();
    expect(screen.queryByText(/điểm thi|điểm gói|điểm miễn phí|điểm luyện thi/i)).toBeNull();
  });

  it("renders active subscription credit balance and expiry", () => {
    const expiresAt = Date.UTC(2026, 11, 7, 10, 0, 0);
    renderBillingScreen({
      billingStatus: {
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 45,
          planPointsTotal: 48,
          expiresAt,
        },
        detailCredits: 0,
      },
      quotaStatus: makeQuotaStatus({
        entitlement: "paid",
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 45,
          planPointsTotal: 48,
          expiresAtMs: expiresAt,
        },
      }),
    });

    expect(screen.getByText("Còn 45/48 credit · hết hạn 07/12/2026")).toBeTruthy();
    expect(screen.getByText(/Hiệu lực đến hết 07\/12\/2026/)).toBeTruthy();
    expect(screen.queryByText(/điểm thi|điểm gói/i)).toBeNull();
  });

  it("renders exhausted subscription badge and free fallback credit copy", () => {
    const expiresAt = Date.UTC(2026, 11, 7, 10, 0, 0);
    renderBillingScreen({
      billingStatus: {
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 0,
          planPointsTotal: 48,
          expiresAt,
        },
        detailCredits: 0,
      },
      quotaStatus: makeQuotaStatus({
        entitlement: "paid",
        usingFreeFallback: true,
        remainingPoints: 2,
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 0,
          planPointsTotal: 48,
          expiresAtMs: expiresAt,
        },
      }),
    });

    expect(screen.getByText("Đã dùng hết credit gói")).toBeTruthy();
    expect(
      screen.getByText(
        /Đã dùng hết credit gói, đang dùng mức miễn phí \(2\/3 credit hôm nay\)\. Vẫn mở chi tiết mọi bài tới 07\/12\/2026\./,
      ),
    ).toBeTruthy();
  });

  it("renders payment receipt date in DD/MM/YYYY format", () => {
    renderBillingScreen({
      billingStatus: { subscription: null, detailCredits: 0 },
      quotaStatus: makeQuotaStatus({ remainingPoints: 3 }),
      orders: [
        {
          id: "ord-1",
          planId: "week",
          planName: "7 ngày",
          amountVnd: 99_000,
          transferCode: "VF12345",
          sepayId: 9001,
          paidAt: Date.UTC(2026, 11, 7, 10, 0, 0),
          createdAt: Date.UTC(2026, 11, 7, 9, 55, 0),
        },
      ],
    });

    expect(screen.getByText("07/12/2026")).toBeTruthy();
  });

  it("preserves 'lượt mở chi tiết' while displaying credit daily allowance for pack holders", () => {
    renderBillingScreen({
      billingStatus: { subscription: null, detailCredits: 2 },
      quotaStatus: makeQuotaStatus({ remainingPoints: 3 }),
    });

    expect(screen.getByText("2 lượt mở chi tiết")).toBeTruthy();
    expect(
      screen.getByText("Bạn còn 2 lượt mở chi tiết bài thi và dùng mức 3/3 credit miễn phí/ngày."),
    ).toBeTruthy();
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { QuotaStatus } from "@vox-flow/api/quota/quota";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createInitialState } from "@/features/app-state/initial-state";
import { AppCtx, type AppCtxValue, type AppState } from "@/features/app-state/types";
import { authClient } from "@/lib/auth-client";
import { trpc } from "@/utils/trpc";

import {
  deriveCreditSummary,
  HeaderCreditBadge,
  SidebarCreditSection,
} from "../credit-balance";
import { Sidebar } from "../sidebar";

const navigateMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    className,
  }: {
    to: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useRouterState: (opts: { select: (st: { location: { pathname: string } }) => string }) =>
    opts.select({ location: { pathname: "/app/dashboard" } }),
  useNavigate: () => navigateMock,
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: vi.fn(),
    signOut: vi.fn(),
  },
}));

function makeQuotaStatus(overrides: Partial<QuotaStatus> = {}): QuotaStatus {
  const remainingPoints = overrides.remainingPoints ?? 3;
  return {
    entitlement: "free",
    subscription: null,
    usingFreeFallback: false,
    dailyLimit: 3,
    usedPoints: Math.max(0, 3 - remainingPoints),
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

function renderWithQuota(
  ui: ReactNode,
  mode: QuotaStatus | "loading" | "detached",
  seed?: Partial<AppState>,
) {
  const go = vi.fn();

  function AppProvider({ children }: { children: ReactNode }) {
    const [s, setS] = useState<AppState>(() => ({
      ...createInitialState(),
      ...seed,
    }));
    const value: AppCtxValue = {
      s,
      set: (u) => {
        setS((prev) => ({ ...prev, ...(typeof u === "function" ? u(prev) : u) }));
      },
      paywallOpen: false,
      openPaywall: vi.fn(),
      closePaywall: vi.fn(),
      toastMsg: null,
      toast: vi.fn(),
      lastUnpersistedAttempt: null,
      setLastUnpersistedAttempt: vi.fn(),
      pendingSubmission: false,
      setPendingSubmission: vi.fn(),
      go,
      goResult: vi.fn(),
    };
    return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
  }

  if (mode === "detached") {
    const utils = render(<AppProvider>{ui}</AppProvider>);
    return { ...utils, go };
  }

  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const baseOptions = trpc.quota.status.queryOptions();
  if (mode === "loading") {
    qc.setDefaultOptions({
      queries: {
        retry: false,
        queryFn: () => new Promise<never>(() => {}),
      },
    });
  } else {
    qc.setQueryData(baseOptions.queryKey, mode, { updatedAt: Date.now() });
  }

  const utils = render(
    <QueryClientProvider client={qc}>
      <AppProvider>{ui}</AppProvider>
    </QueryClientProvider>,
  );

  return { ...utils, go };
}

describe("deriveCreditSummary", () => {
  it("handles active paid subscription with comfortable balance", () => {
    const expiresAtMs = Date.UTC(2026, 11, 7, 10, 0, 0);
    const summary = deriveCreditSummary(
      makeQuotaStatus({
        entitlement: "paid",
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 45,
          planPointsTotal: 48,
          expiresAtMs,
        },
      }),
    );

    expect(summary.mode).toBe("paid");
    expect(summary.remaining).toBe(45);
    expect(summary.total).toBe(48);
    expect(summary.percent).toBe(94);
    expect(summary.tone).toBe("good");
    expect(summary.label).toBe("Credit gói");
    expect(summary.subtext).toBe("Hết hạn 07/12/2026");
    expect(summary.ariaLabel).toContain("Hết hạn 07/12/2026");
    expect(summary.ctaLabel).toBeNull();
  });

  it("handles active paid subscription with low balance (< 3)", () => {
    const expiresAtMs = Date.UTC(2026, 11, 7, 10, 0, 0);
    const summary = deriveCreditSummary(
      makeQuotaStatus({
        entitlement: "paid",
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 2,
          planPointsTotal: 48,
          expiresAtMs,
        },
      }),
    );

    expect(summary.mode).toBe("paid");
    expect(summary.tone).toBe("warn");
    expect(summary.subtext).toBe("Hết hạn 07/12/2026");
    expect(summary.ctaLabel).toBe("Mua thêm");
  });

  it("handles exhausted subscription falling back to daily free credits", () => {
    const expiresAtMs = Date.UTC(2026, 11, 7, 10, 0, 0);
    const summary = deriveCreditSummary(
      makeQuotaStatus({
        entitlement: "paid",
        usingFreeFallback: true,
        remainingPoints: 2,
        dailyLimit: 3,
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 0,
          planPointsTotal: 48,
          expiresAtMs,
        },
      }),
    );

    expect(summary.mode).toBe("exhausted-sub");
    expect(summary.remaining).toBe(2);
    expect(summary.total).toBe(3);
    expect(summary.percent).toBe(67);
    expect(summary.tone).toBe("warn");
    expect(summary.label).toBe("Hết credit gói");
    expect(summary.subtext).toBe("Miễn phí · 00:00");
    expect(summary.ctaLabel).toBe("Mua thêm");
  });

  it("handles exhausted subscription with 0 free credits left", () => {
    const expiresAtMs = Date.UTC(2026, 11, 7, 10, 0, 0);
    const summary = deriveCreditSummary(
      makeQuotaStatus({
        entitlement: "paid",
        usingFreeFallback: true,
        remainingPoints: 0,
        dailyLimit: 3,
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 0,
          planPointsTotal: 48,
          expiresAtMs,
        },
      }),
    );

    expect(summary.mode).toBe("exhausted-sub");
    expect(summary.remaining).toBe(0);
    expect(summary.total).toBe(3);
    expect(summary.percent).toBe(0);
    expect(summary.tone).toBe("bad");
    expect(summary.subtext).toBe("Đặt lại 00:00");
    expect(summary.ctaLabel).toBe("Mua thêm");
  });

  it("handles exhausted subscription when global cap is reached", () => {
    const expiresAtMs = Date.UTC(2026, 11, 7, 10, 0, 0);
    const summary = deriveCreditSummary(
      makeQuotaStatus({
        entitlement: "paid",
        usingFreeFallback: true,
        remainingPoints: 2,
        dailyLimit: 3,
        globalCapReached: true,
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 0,
          planPointsTotal: 48,
          expiresAtMs,
        },
      }),
    );

    expect(summary.mode).toBe("exhausted-sub");
    expect(summary.tone).toBe("warn");
    expect(summary.subtext).toBe("Hệ thống tạm đầy");
    expect(summary.ctaLabel).toBe("Mua thêm");
  });

  it("handles free user states: full (3/3), partial (1/3), exhausted (0/3), and global cap", () => {
    const full = deriveCreditSummary(makeQuotaStatus({ remainingPoints: 3, dailyLimit: 3 }));
    expect(full.mode).toBe("free");
    expect(full.remaining).toBe(3);
    expect(full.total).toBe(3);
    expect(full.percent).toBe(100);
    expect(full.tone).toBe("good");
    expect(full.label).toBe("Credit hôm nay");
    expect(full.subtext).toBe("Đặt lại 00:00");
    expect(full.ctaLabel).toBe("Nâng cấp");

    const partial = deriveCreditSummary(makeQuotaStatus({ remainingPoints: 1, dailyLimit: 3 }));
    expect(partial.mode).toBe("free");
    expect(partial.percent).toBe(33);
    expect(partial.tone).toBe("brand");
    expect(partial.ctaLabel).toBe("Nâng cấp");

    const zero = deriveCreditSummary(makeQuotaStatus({ remainingPoints: 0, dailyLimit: 3 }));
    expect(zero.mode).toBe("free");
    expect(zero.percent).toBe(0);
    expect(zero.tone).toBe("bad");
    expect(zero.subtext).toBe("Đặt lại 00:00");
    expect(zero.ctaLabel).toBe("Nâng cấp");

    const capped = deriveCreditSummary(
      makeQuotaStatus({ remainingPoints: 2, dailyLimit: 3, globalCapReached: true }),
    );
    expect(capped.mode).toBe("free");
    expect(capped.tone).toBe("warn");
    expect(capped.subtext).toBe("Hệ thống tạm đầy");
    expect(capped.ctaLabel).toBe("Nâng cấp");
  });

  it("clamps negative remaining and out-of-range totals defensively", () => {
    const zeroTotal = deriveCreditSummary(
      makeQuotaStatus({
        entitlement: "paid",
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 5,
          planPointsTotal: 0,
          expiresAtMs: Date.UTC(2026, 11, 7, 10, 0, 0),
        },
      }),
    );
    expect(zeroTotal.percent).toBe(0);

    const stackedOverflow = deriveCreditSummary(
      makeQuotaStatus({
        entitlement: "paid",
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 60,
          planPointsTotal: 48,
          expiresAtMs: Date.UTC(2026, 11, 7, 10, 0, 0),
        },
      }),
    );
    expect(stackedOverflow.percent).toBe(100);

    const negativeFree = deriveCreditSummary(makeQuotaStatus({ remainingPoints: -2, dailyLimit: 3 }));
    expect(negativeFree.remaining).toBe(0);
    expect(negativeFree.percent).toBe(0);
  });
});

describe("SidebarCreditSection", () => {
  it("renders nothing when detached from QueryClientProvider", () => {
    const { container } = renderWithQuota(<SidebarCreditSection />, "detached");
    expect(container.innerHTML).toBe("");
  });

  it("renders loading skeleton while quota status is fetching", () => {
    renderWithQuota(<SidebarCreditSection />, "loading");
    const skeleton = screen.getByTestId("sidebar-credit-loading");
    expect(skeleton).toBeTruthy();
    expect(skeleton.getAttribute("aria-busy")).toBe("true");
  });

  it("renders paid package credit balance, progressbar, and navigates to billing on click", () => {
    const { go } = renderWithQuota(
      <SidebarCreditSection />,
      makeQuotaStatus({
        entitlement: "paid",
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 45,
          planPointsTotal: 48,
          expiresAtMs: Date.UTC(2026, 11, 7, 10, 0, 0),
        },
      }),
    );

    const card = screen.getByTestId("sidebar-credit-section");
    expect(within(card).getByText("Credit gói")).toBeTruthy();
    expect(within(card).getByText("45")).toBeTruthy();
    expect(within(card).getByText("/48 credit")).toBeTruthy();
    expect(within(card).getByText("Hết hạn 07/12/2026")).toBeTruthy();
    expect(card.getAttribute("aria-label")).toContain("Hết hạn 07/12/2026");

    const bar = within(card).getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("45");
    expect(bar.getAttribute("aria-valuemax")).toBe("48");

    expect(screen.queryByText(/điểm thi|điểm gói|điểm miễn phí|credits|lượt mở chi tiết/i)).toBeNull();

    fireEvent.click(card);
    expect(go).toHaveBeenCalledWith("billing");
  });

  it("keeps progressbar aria-valuemax >= aria-valuenow when stacked credits exceed planPointsTotal", () => {
    renderWithQuota(
      <SidebarCreditSection />,
      makeQuotaStatus({
        entitlement: "paid",
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 60,
          planPointsTotal: 48,
          expiresAtMs: Date.UTC(2026, 11, 7, 10, 0, 0),
        },
      }),
    );

    const bar = within(screen.getByTestId("sidebar-credit-section")).getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("60");
    expect(bar.getAttribute("aria-valuemax")).toBe("60");
  });

  it("renders free user daily credit balance and upgrade CTA", () => {
    renderWithQuota(<SidebarCreditSection />, makeQuotaStatus({ remainingPoints: 2, dailyLimit: 3 }));

    const card = screen.getByTestId("sidebar-credit-section");
    expect(within(card).getByText("Credit hôm nay")).toBeTruthy();
    expect(within(card).getByText("2")).toBeTruthy();
    expect(within(card).getByText("/3 credit")).toBeTruthy();
    expect(within(card).getByText("Đặt lại 00:00")).toBeTruthy();
    expect(within(card).getByText("Nâng cấp")).toBeTruthy();
  });

  it("renders paid low-balance state (< 3 credits) with full expiry date and 'Mua thêm' CTA", () => {
    renderWithQuota(
      <SidebarCreditSection />,
      makeQuotaStatus({
        entitlement: "paid",
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 2,
          planPointsTotal: 48,
          expiresAtMs: Date.UTC(2026, 11, 28, 10, 0, 0),
        },
      }),
    );

    const card = screen.getByTestId("sidebar-credit-section");
    expect(within(card).getByText("Hết hạn 28/12/2026")).toBeTruthy();
    expect(within(card).getByText("Mua thêm")).toBeTruthy();
  });

  it("renders exhausted subscription fallback state with 'Hết credit gói' and 'Mua thêm'", () => {
    renderWithQuota(
      <SidebarCreditSection />,
      makeQuotaStatus({
        entitlement: "paid",
        usingFreeFallback: true,
        remainingPoints: 2,
        dailyLimit: 3,
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 0,
          planPointsTotal: 48,
          expiresAtMs: Date.UTC(2026, 11, 7, 10, 0, 0),
        },
      }),
    );

    const card = screen.getByTestId("sidebar-credit-section");
    expect(within(card).getByText("Hết credit gói")).toBeTruthy();
    expect(within(card).getByText("2")).toBeTruthy();
    expect(within(card).getByText("/3 credit")).toBeTruthy();
    expect(within(card).getByText("Miễn phí · 00:00")).toBeTruthy();
    expect(within(card).getByText("Mua thêm")).toBeTruthy();
  });
});

describe("HeaderCreditBadge", () => {
  it("renders nothing when detached from QueryClientProvider", () => {
    const { container } = renderWithQuota(<HeaderCreditBadge />, "detached");
    expect(container.innerHTML).toBe("");
  });

  it("renders loading skeleton pill while quota status is fetching", () => {
    renderWithQuota(<HeaderCreditBadge />, "loading");
    const skeleton = screen.getByTestId("header-credit-loading");
    expect(skeleton).toBeTruthy();
    expect(skeleton.getAttribute("aria-busy")).toBe("true");
  });

  it("renders compact credit count for paid & free states and navigates to billing on click", () => {
    const { unmount } = renderWithQuota(
      <HeaderCreditBadge />,
      makeQuotaStatus({
        entitlement: "paid",
        subscription: {
          planId: "week",
          planName: "7 ngày",
          pointsRemaining: 45,
          planPointsTotal: 48,
          expiresAtMs: Date.UTC(2026, 11, 7, 10, 0, 0),
        },
      }),
    );

    const paidBadge = screen.getByTestId("header-credit-badge");
    expect(paidBadge.textContent).toContain("45/48 credit");
    expect(paidBadge.getAttribute("aria-label")).toContain("45/48 credit");
    expect(paidBadge.getAttribute("aria-label")).toContain("Hết hạn 07/12/2026");
    unmount();

    const { go } = renderWithQuota(<HeaderCreditBadge />, makeQuotaStatus({ remainingPoints: 2, dailyLimit: 3 }));
    const freeBadge = screen.getByTestId("header-credit-badge");
    expect(freeBadge.textContent).toContain("2/3 credit");
    fireEvent.click(freeBadge);
    expect(go).toHaveBeenCalledWith("billing");
  });
});

describe("Sidebar integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authClient.useSession).mockReturnValue({
      data: {
        user: {
          id: "u-123",
          email: "lan@example.com",
          name: "Lan Nguyễn",
        },
        session: { id: "s-123", userId: "u-123" },
      },
      isPending: false,
      error: null,
    } as never);
  });

  it("places SidebarCreditSection directly above UserCard inside Sidebar", () => {
    renderWithQuota(<Sidebar />, makeQuotaStatus({ remainingPoints: 2, dailyLimit: 3 }));

    const creditSection = screen.getByTestId("sidebar-credit-section");
    const userProfileBtn = screen.getByRole("button", { name: "Xem hồ sơ cá nhân" });
    expect(creditSection.compareDocumentPosition(userProfileBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

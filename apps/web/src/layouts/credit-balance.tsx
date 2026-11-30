import type { QuotaStatus } from "@vox-flow/api/quota/quota";
import { ChevronRight, Coins } from "lucide-react";

import { useApp } from "@/features/app-state/types";
import { formatExpiryShort } from "@/features/billing/plan-utils";
import { useQuotaStatus } from "@/features/select/use-quota-status";
import { cx } from "@/lib/cx";

export type CreditBalanceTone = "good" | "brand" | "warn" | "bad";

export interface CreditSummary {
  mode: "paid" | "exhausted-sub" | "free";
  remaining: number;
  total: number;
  percent: number;
  tone: CreditBalanceTone;
  label: string;
  subtext: string;
  ctaLabel: string | null;
  ariaLabel: string;
}

const BAR_CLASS: Record<CreditBalanceTone, string> = {
  good: "bg-good",
  brand: "bg-brand",
  warn: "bg-warn",
  bad: "bg-bad",
};

const ICON_CLASS: Record<CreditBalanceTone, string> = {
  good: "bg-good-soft text-good",
  brand: "bg-brand-soft text-brand",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
};

const CARD_BORDER: Record<CreditBalanceTone, string> = {
  good: "border-line hover:border-ink/20",
  brand: "border-line hover:border-ink/20",
  warn: "border-warn/35 hover:border-warn/60",
  bad: "border-bad/30 hover:border-bad/55",
};

const PILL_CLASS: Record<CreditBalanceTone, string> = {
  good: "border-good/25 bg-good-soft/75 text-good hover:bg-good-soft",
  brand: "border-brand/25 bg-brand-soft/75 text-brand hover:bg-brand-soft",
  warn: "border-warn/35 bg-warn-soft text-warn hover:bg-warn-soft/80",
  bad: "border-bad/30 bg-bad-soft text-bad hover:bg-bad-soft/80",
};

function computePercent(remaining: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((remaining / total) * 100)));
}

/**
 * Derives display metadata, progress percentage, and semantic tone from quota status.
 */
export function deriveCreditSummary(status: QuotaStatus): CreditSummary {
  const sub = status.subscription;

  if (sub && sub.pointsRemaining > 0) {
    const total = Math.max(0, sub.planPointsTotal);
    const remaining = Math.max(0, sub.pointsRemaining);
    const percent = computePercent(remaining, total);
    const isLow = remaining < 3;
    const tone: CreditBalanceTone = isLow ? "warn" : "good";
    const subtext = `Hết hạn ${formatExpiryShort(sub.expiresAtMs)}`;
    const ctaLabel = isLow ? "Mua thêm" : null;

    return {
      mode: "paid",
      remaining,
      total,
      percent,
      tone,
      label: "Credit gói",
      subtext,
      ctaLabel,
      ariaLabel: `Credit gói: còn ${remaining}/${total} credit, ${subtext}. Xem gói và thanh toán`,
    };
  }

  const total = Math.max(0, status.dailyLimit);
  const remaining = Math.max(0, status.remainingPoints);
  const percent = computePercent(remaining, total);

  if (sub && sub.pointsRemaining <= 0) {
    let tone: CreditBalanceTone = "warn";
    let subtext = "Miễn phí · 00:00";

    if (remaining === 0) {
      tone = "bad";
      subtext = "Đặt lại 00:00";
    } else if (status.globalCapReached) {
      tone = "warn";
      subtext = "Hệ thống tạm đầy";
    }

    return {
      mode: "exhausted-sub",
      remaining,
      total,
      percent,
      tone,
      label: "Hết credit gói",
      subtext,
      ctaLabel: "Mua thêm",
      ariaLabel: `Hết credit gói: còn ${remaining}/${total} credit miễn phí, ${subtext}. Mua thêm gói`,
    };
  }

  let tone: CreditBalanceTone = "good";
  let subtext = "Đặt lại 00:00";

  if (remaining === 0) {
    tone = "bad";
  } else if (status.globalCapReached) {
    tone = "warn";
    subtext = "Hệ thống tạm đầy";
  } else if (remaining < total) {
    tone = "brand";
  }

  return {
    mode: "free",
    remaining,
    total,
    percent,
    tone,
    label: "Credit hôm nay",
    subtext,
    ctaLabel: "Nâng cấp",
    ariaLabel: `Credit hôm nay: còn ${remaining}/${total} credit, ${subtext}. Nâng cấp gói`,
  };
}

/**
 * Compact credit balance card shown above UserCard in desktop Sidebar.
 */
export function SidebarCreditSection() {
  const { go } = useApp();
  const quota = useQuotaStatus();

  if (quota.isLoading && !quota.isLoaded) {
    return (
      <div
        data-testid="sidebar-credit-loading"
        aria-busy="true"
        className="w-full rounded-2xl border border-line bg-white p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="h-4 w-24 animate-pulse rounded bg-paper-2" />
          <div className="h-3.5 w-3.5 animate-pulse rounded bg-paper-2" />
        </div>
        <div className="mt-2.5 h-6 w-28 animate-pulse rounded bg-paper-2" />
        <div className="mt-2.5 h-1.5 w-full animate-pulse rounded-full bg-paper-2" />
        <div className="mt-2 h-3.5 w-32 animate-pulse rounded bg-paper-2" />
      </div>
    );
  }

  if (!quota.isLoaded || !quota.status) {
    return null;
  }

  const summary = deriveCreditSummary(quota.status);

  return (
    <button
      type="button"
      data-testid="sidebar-credit-section"
      onClick={() => go("billing")}
      aria-label={summary.ariaLabel}
      className={cx(
        "group w-full cursor-pointer rounded-2xl border bg-white p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
        CARD_BORDER[summary.tone],
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cx(
              "grid h-5 w-5 shrink-0 place-items-center rounded-full",
              ICON_CLASS[summary.tone],
            )}
          >
            <Coins size={12} aria-hidden="true" />
          </span>
          <span
            className={cx(
              "truncate text-xs",
              summary.mode === "exhausted-sub" ? "font-semibold text-warn" : "font-medium text-subtle",
            )}
          >
            {summary.label}
          </span>
        </div>
        <ChevronRight
          size={14}
          aria-hidden="true"
          className="shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
        />
      </div>

      <div className="mt-2 flex items-baseline gap-1">
        <span
          className={cx(
            "tnum text-xl font-bold leading-none tracking-tight",
            summary.tone === "bad" ? "text-bad" : "text-ink",
          )}
        >
          {summary.remaining}
        </span>
        <span className="tnum text-xs font-medium text-subtle">/{summary.total} credit</span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={summary.remaining}
        aria-valuemin={0}
        aria-valuemax={Math.max(summary.total, summary.remaining, 1)}
        aria-label="Tỷ lệ credit còn lại"
        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-paper-2"
      >
        <div
          className={cx("h-full rounded-full transition-all", BAR_CLASS[summary.tone])}
          style={{ width: `${summary.percent}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
        <span
          className={cx(
            "truncate",
            summary.tone === "warn"
              ? "font-medium text-warn"
              : summary.tone === "bad"
                ? "font-medium text-bad"
                : "text-subtle",
          )}
        >
          {summary.subtext}
        </span>
        {summary.ctaLabel && (
          <span className="shrink-0 font-semibold text-brand">{summary.ctaLabel}</span>
        )}
      </div>
    </button>
  );
}

/**
 * Compact credit balance pill displayed in mobile/tablet top header beside avatar.
 */
export function HeaderCreditBadge() {
  const { go } = useApp();
  const quota = useQuotaStatus();

  if (quota.isLoading && !quota.isLoaded) {
    return (
      <span
        data-testid="header-credit-loading"
        aria-busy="true"
        className="h-8 w-24 shrink-0 animate-pulse rounded-full bg-paper-2"
      />
    );
  }

  if (!quota.isLoaded || !quota.status) {
    return null;
  }

  const summary = deriveCreditSummary(quota.status);

  return (
    <button
      type="button"
      data-testid="header-credit-badge"
      onClick={() => go("billing")}
      aria-label={summary.ariaLabel}
      className={cx(
        "tnum inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
        PILL_CLASS[summary.tone],
      )}
    >
      <Coins size={13} aria-hidden="true" className="shrink-0" />
      <span>
        {summary.remaining}/{summary.total} credit
      </span>
    </button>
  );
}

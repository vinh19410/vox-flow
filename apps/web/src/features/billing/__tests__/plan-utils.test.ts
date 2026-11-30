import { afterEach, describe, expect, it, vi } from "vitest";

import * as planUtils from "../plan-utils";
import { formatExamDateVn, formatExpiryFull, planUntil } from "../plan-utils";

afterEach(() => {
  vi.useRealTimers();
});

describe("formatExpiryFull", () => {
  it("formats subscription expiry as zero-padded DD/MM/YYYY with slash separators", () => {
    expect(formatExpiryFull(Date.UTC(2026, 11, 7, 10, 0, 0))).toBe("07/12/2026");
    expect(formatExpiryFull(Date.UTC(2027, 0, 5, 10, 0, 0))).toBe("05/01/2027");
  });

  it("uses Asia/Ho_Chi_Minh timezone across UTC midnight and New Year boundaries", () => {
    expect(formatExpiryFull(Date.UTC(2026, 11, 6, 16, 59, 59))).toBe("06/12/2026");
    expect(formatExpiryFull(Date.UTC(2026, 11, 6, 17, 0, 0))).toBe("07/12/2026");
    expect(formatExpiryFull(Date.UTC(2026, 11, 31, 17, 0, 0))).toBe("01/01/2027");
  });

  it("removes formatExpiryShort from plan-utils", () => {
    expect("formatExpiryShort" in planUtils).toBe(false);
  });

  it("returns em-dash fallback for non-finite timestamps instead of throwing RangeError", () => {
    expect(formatExpiryFull(Number.NaN)).toBe("—");
    expect(formatExpiryFull(Number.POSITIVE_INFINITY)).toBe("—");
    expect(formatExpiryFull(Number.NEGATIVE_INFINITY)).toBe("—");
  });
});

describe("formatExamDateVn", () => {
  it("formats ISO exam dates as DD/MM/YYYY and passes through invalid strings", () => {
    expect(formatExamDateVn("2026-12-07")).toBe("07/12/2026");
    expect(formatExamDateVn("invalid-date")).toBe("invalid-date");
  });
});

describe("planUntil", () => {
  it("formats pack, exam-date, capped exam-date, and day-offset plans in Asia/Ho_Chi_Minh", () => {
    vi.useFakeTimers();

    vi.setSystemTime(new Date("2026-11-30T08:00:00Z"));
    expect(planUntil({ id: "pack" }, "2026-12-07")).toBe("Không hết hạn · 3 lượt");
    expect(planUntil({ id: "exam" }, "2026-12-07")).toBe("07/12/2026");

    vi.setSystemTime(new Date("2026-05-01T08:00:00Z"));
    expect(planUntil({ id: "week" }, null)).toBe("08/05/2026");
    expect(planUntil({ id: "month" }, null)).toBe("31/05/2026");
    expect(planUntil({ id: "exam" }, null)).toBe("30/06/2026");
    expect(planUntil({ id: "exam" }, "2027-06-01")).toBe("30/06/2026");
    expect(planUntil({ id: "exam" }, "invalid-date")).toBe("30/06/2026");

    // 2026-05-01T18:00:00Z is 2026-05-02 01:00:00 in Asia/Ho_Chi_Minh (+7 days = 09/05/2026)
    vi.setSystemTime(new Date("2026-05-01T18:00:00Z"));
    expect(planUntil({ id: "week" }, null)).toBe("09/05/2026");
  });
});

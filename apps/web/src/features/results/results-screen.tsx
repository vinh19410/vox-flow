import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Flag, Lightbulb, Loader2, Lock, Minus, Plus, Repeat, SearchX, Sparkles, TriangleAlert } from "lucide-react";

import { useApp } from "@/features/app-state/types";
import { Button } from "@/components/ds/button";
import { Card } from "@/components/ds/card";
import { EmptyState } from "@/components/ds/empty-state";
import { PageHead } from "@/layouts/page-head";
import { FEATURES } from "@/lib/feature-flags";
import { modeLabel } from "@/features/exam/data";
import { resolveAttemptView } from "@/features/history/data";
import {
  DAILY_RETRY_LIMIT_EXCEEDED,
  DAILY_RETRY_LIMIT_MESSAGE,
  RETRY_LIMIT_EXCEEDED,
  RETRY_LIMIT_MESSAGE,
} from "@/features/scoring/use-scoring-job";
import {
  getQuotaErrorMessage,
  invalidateQuotaStatus,
  parseQuotaErrorCode,
} from "@/features/select/use-quota-status";
import { cx } from "@/lib/cx";
import { trpcClient } from "@/utils/trpc";

import { BandHero } from "./components/band-hero";
import { CriteriaGrid } from "./components/criteria-grid";
import { CriterionDetail } from "./components/criterion-detail";
import { ReportModal } from "./components/report-modal";
import { ReviewList } from "./components/review-list";
import { SoftPaywall } from "./components/soft-paywall";
import { toCriteria, toReviewItems, toWeakestQuestionDetail } from "./scored-result";
import { useScoredResult } from "./use-scored-result";
import type { CritKey, ResultData, ReviewItem } from "./types";
import type { ExamItem } from "@/features/exam/types";
import type { Attempt } from "@/features/history/types";

/** Server-side exam mode (`scored.mode`) as a Vietnamese eyebrow label; unknown modes fall back to a neutral one. */
function apiModeLabel(mode?: string): string {
  switch (mode) {
    case "full":
      return "Thi thử Full Test";
    case "part1":
      return "Thi thử Part 1";
    case "part2":
      return "Thi thử Part 2";
    case "part3":
      return "Thi thử Part 3";
    default:
      return "Thi thử";
  }
}

export function ResultsScreen({
  attemptId,
  resultData,
  reviews,
}: {
  attemptId: string;
  resultData?: ResultData;
  reviews?: ReviewItem[];
}) {
/** S12–S15 — result page. Binds `latest` to the prototype default RESULT and
 * concrete ids (or the transient unsaved attempt) to the attempt's own band. */
  const { s, set, go, openPaywall, lastUnpersistedAttempt } = useApp();
  const { isDefaultLatest, attempt } = resolveAttemptView(s.attempts, attemptId, lastUnpersistedAttempt);
  // Server attempts (not the prototype "latest", injected data or a local attempt) load real scoring.
  const remoteEnabled = attemptId !== "latest" && !resultData && isDefaultLatest;
  const remote = useScoredResult(attemptId, remoteEnabled);
  const scored = remote.state === "ready" ? remote.result : null;
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [retaking, setRetaking] = useState(false);
  const [retakeError, setRetakeError] = useState<string | null>(null);
  const [tab, setTab] = useState<"criteria" | "review">("criteria");
  const [sel, setSel] = useState<CritKey>("GRA");
  const [report, setReport] = useState(false);
  const [disputeInfo, setDisputeInfo] = useState<{
    enabled: boolean;
    dispute: {
      id: string;
      status: string;
      dueAt: number | Date | string;
      targetCriterion?: string;
    } | null;
  } | null>(null);

  const loadDispute = useCallback(() => {
    if (isDefaultLatest || !attemptId || attemptId === "latest") return;
    if (trpcClient?.dispute?.get?.query) {
      trpcClient.dispute.get
        .query({ attemptId })
        .then((res) => {
          setDisputeInfo(res);
        })
        .catch((err) => {
          console.warn("Failed to load dispute status:", err);
        });
    }
  }, [isDefaultLatest, attemptId]);

  useEffect(() => {
    setDisputeInfo(null);
    setRetryError(null);
    setRetakeError(null);
    loadDispute();
  }, [loadDispute]);

  const openScoring = () => {
    set({ scoringAttempt: { kind: "attempt", attemptId, submitted: true } });
    go("scoring");
  };
  const retryScoring = async () => {
    setRetrying(true);
    setRetryError(null);
    try {
      await trpcClient.scoring.retry.mutate({ attemptId });
      invalidateQuotaStatus();
      openScoring();
    } catch (err) {
      console.warn("Scoring retry failed:", err);
      const quotaCode = parseQuotaErrorCode(err);
      if (quotaCode) {
        invalidateQuotaStatus();
        setRetryError(getQuotaErrorMessage(quotaCode, "retry"));
      } else if (err instanceof Error && err.message === DAILY_RETRY_LIMIT_EXCEEDED) {
        setRetryError(DAILY_RETRY_LIMIT_MESSAGE);
      } else if (err instanceof Error && err.message === RETRY_LIMIT_EXCEEDED) {
        setRetryError(RETRY_LIMIT_MESSAGE);
      } else {
        setRetryError("Chưa gửi được yêu cầu chấm lại. Vui lòng thử lại sau ít phút.");
      }
    } finally {
      setRetrying(false);
    }
  };

  if (remoteEnabled && !scored) {
    if (remote.state === "loading" || remote.state === "idle") {
      return (
        <div className="py-6" data-testid="results-loading">
          <Card className="mt-6 flex items-center justify-center gap-3 p-10 text-sm text-ink-2">
            <Loader2 size={18} className="animate-spin text-brand" aria-hidden /> Đang tải kết quả…
          </Card>
        </div>
      );
    }
    if (remote.state === "error") {
      const home = { label: "Về trang chủ", onClick: () => go("dashboard"), variant: "outline" as const };
      if (remote.reason === "not_found" || remote.reason === "forbidden") {
        return (
          <div className="py-6" data-testid={`results-${remote.reason.replace("_", "-")}`}>
            <Card className="mt-6 p-8">
              <EmptyState
                size="lg"
                icon={remote.reason === "forbidden" ? Lock : SearchX}
                title={remote.reason === "forbidden" ? "Bạn không có quyền xem bài thi này" : "Không tìm thấy bài thi"}
                description={
                  remote.reason === "forbidden"
                    ? "Bài thi này thuộc về một tài khoản khác. Hãy kiểm tra lại đường dẫn hoặc tài khoản đang đăng nhập."
                    : "Bài thi không tồn tại hoặc đã bị xoá. Hãy kiểm tra lại đường dẫn."
                }
                action={{ label: "Về trang chủ", onClick: () => go("dashboard") }}
              />
            </Card>
          </div>
        );
      }
      return (
        <div className="py-6" data-testid="results-error">
          <Card className="mt-6 p-8">
            <EmptyState
              size="lg"
              icon={TriangleAlert}
              title="Không tải được kết quả"
              description={
                remote.reason === "unavailable"
                  ? "Bài thi đã chấm xong nhưng chưa đọc được kết quả. Bài thi của bạn vẫn được lưu, hãy thử tải lại."
                  : "Kết nối gặp sự cố. Bài thi của bạn vẫn được lưu, hãy thử tải lại."
              }
              action={{ label: "Tải lại", onClick: remote.reload }}
              secondaryAction={home}
            />
          </Card>
        </div>
      );
    }
    const { status } = remote;
    if (status.scorable && (status.status === "queued" || status.status === "processing")) {
      return (
        <div className="py-6" data-testid="results-scoring">
          <Card className="mt-6 p-8">
            <EmptyState
              size="lg"
              icon={<Loader2 size={32} className="animate-spin text-brand" aria-hidden />}
              title="Bài thi đang được chấm"
              description="Kết quả 4 tiêu chí sẽ sẵn sàng ngay khi hệ thống chấm xong."
              action={{ label: "Xem tiến trình chấm", onClick: openScoring }}
              secondaryAction={{ label: "Về trang chủ", onClick: () => go("dashboard"), variant: "outline" }}
            />
          </Card>
        </div>
      );
    }
    if (status.scorable && status.status === "failed") {
      return (
        <div className="py-6" data-testid="results-failed">
          <Card className="mt-6 p-8">
            <EmptyState
              size="lg"
              icon={TriangleAlert}
              title="Chấm điểm chưa thành công"
              description="Bài thi của bạn vẫn được lưu đầy đủ (credit miễn phí trong ngày sẽ tự động hoàn lại nếu còn hạn mức), bạn có thể chấm lại ngay."
              action={{ label: retrying ? "Đang gửi yêu cầu…" : "Chấm lại", onClick: () => void retryScoring(), disabled: retrying }}
              secondaryAction={{ label: "Về trang chủ", onClick: () => go("dashboard"), variant: "outline" }}
            />
            {retryError && (
              <p role="alert" className="mt-4 text-center text-sm font-medium text-bad">
                {retryError}
              </p>
            )}
          </Card>
        </div>
      );
    }
    // Only submitted attempts can be scored on demand; in_progress/abandoned ones keep the neutral saved card below.
    if (status.scorable && status.status === "not_scored" && status.attemptStatus === "submitted") {
      return (
        <div className="py-6" data-testid="results-not-scored">
          <Card className="mt-6 p-8">
            <EmptyState
              size="lg"
              icon={Sparkles}
              title="Bài thi chưa được chấm điểm"
              description="Bài thi của bạn đã được lưu đầy đủ. Bạn có thể yêu cầu chấm điểm AI ngay bây giờ."
              action={{ label: retrying ? "Đang gửi yêu cầu…" : "Chấm điểm ngay", onClick: () => void retryScoring(), disabled: retrying }}
              secondaryAction={{ label: "Về trang chủ", onClick: () => go("dashboard"), variant: "outline" }}
            />
            {retryError && (
              <p role="alert" className="mt-4 text-center text-sm font-medium text-bad">
                {retryError}
              </p>
            )}
          </Card>
        </div>
      );
    }
  }

  if (!scored && !FEATURES.scoring) {
    return (
      <div className="py-6">
        <PageHead
          eyebrow="Kết quả bài thi"
          title="Bài thi đã được lưu"
          sub="Hệ thống đã ghi nhận toàn bộ phần nói của bài thi."
        />
        <Card className="mt-6 p-8">
          <EmptyState
            size="lg"
            icon={Sparkles}
            title="Tính năng chấm điểm AI sắp ra mắt"
            description="Bài thi của bạn đã được ghi nhận và lưu trữ an toàn. Tính năng chấm điểm 4 tiêu chí và trích xuất bằng chứng tự động đang trong giai đoạn hoàn thiện cho bản Beta."
            action={{
              label: "Về trang chủ",
              onClick: () => go("dashboard"),
            }}
            secondaryAction={{
              label: "Luyện đề khác",
              onClick: () => go("forecast"),
              variant: "outline",
            }}
          />
        </Card>
      </div>
    );
  }

  const active: Attempt | null = isDefaultLatest ? null : attempt;
  const band = scored ? scored.overall : (active?.band ?? resultData?.overall ?? 6.5);
  const range: [number, number] | undefined = scored
    ? scored.range
    : (active?.range ?? resultData?.range ?? [6.0, 7.0]);
  const runs = scored ? undefined : (resultData?.runs ?? [band, band, band]);
  const oneLiner = scored ? scored.oneLiner : resultData?.oneLiner;
  const pro = scored ? !scored.locked : !!s.plan;
  const criteria = scored ? toCriteria(scored) : resultData?.criteria;
  const weakestQuestion = scored?.locked ? toWeakestQuestionDetail(scored) : null;
  const reviewItems = scored ? toReviewItems(scored) : (reviews ?? resultData?.reviews);
  const lastSession = s.lastPracticeSession;
  const isViewingCurrentPracticeAttempt = Boolean(
    lastSession?.singleQuestionId &&
      lastSession.attemptId &&
      ((attempt && lastSession.attemptId === attempt.id) ||
        (isDefaultLatest && lastSession.attemptId === s.attempts[s.attempts.length - 1]?.id)),
  );
  const isSinglePractice = isViewingCurrentPracticeAttempt;
  const topicItems = lastSession?.topicItems ?? [];
  const currentIdx = topicItems.findIndex((it) => it.id === lastSession?.singleQuestionId);
  const nextItem =
    currentIdx >= 0 && currentIdx < topicItems.length - 1
      ? topicItems.slice(currentIdx + 1).find((it) => !it.cue)
      : undefined;

  const handleNextQuestion = () => {
    if (!lastSession || !lastSession.topicId || !nextItem) return;
    const singleItem: ExamItem = {
      ...nextItem,
      cue: undefined,
    };
    set({
      practice: {
        topicId: lastSession.topicId,
        title: lastSession.title,
        kind: lastSession.kind,
        items: [singleItem],
        singleQuestionId: nextItem.id,
        topicItems: lastSession.topicItems,
      },
      lastPracticeSession: null,
    });
    go("exam");
  };

  const handleRetakeWeakest = async () => {
    if (!scored) {
      set({ lastPracticeSession: null });
      go("select");
      return;
    }
    if (retaking) return;
    setRetaking(true);
    setRetakeError(null);
    try {
      const res = await trpcClient.attempt.start.mutate({ retakeOf: scored.attemptId });
      invalidateQuotaStatus();
      if (!("questionText" in res) || !res.questionKey || !res.part || !res.questionText) {
        throw new Error("Retake payload missing question");
      }
      const retakeItem: ExamItem = {
        id: res.questionKey,
        part: res.part,
        text: res.questionText,
        answer: "",
        ...(res.cue ? { cue: res.cue } : {}),
      };
      set({
        lastPracticeSession: null,
        practice: {
          topicId: res.topicId ?? null,
          title: res.topicTitle ?? "Luyện lại câu yếu",
          kind: res.kind ?? (res.part === 1 ? "p1" : "p23"),
          items: [retakeItem],
          singleQuestionId: res.questionKey,
          attemptId: res.attemptId,
          retakeOfAttemptId: scored.attemptId,
          hasLinkedPrompt: Boolean(res.hasLinkedPrompt),
        },
      });
      go("exam");
    } catch (err) {
      const quotaCode = parseQuotaErrorCode(err);
      if (quotaCode) {
        invalidateQuotaStatus();
        setRetakeError(getQuotaErrorMessage(quotaCode, "retake"));
      } else {
        setRetakeError("Không thể bắt đầu lượt luyện lại lúc này. Vui lòng thử lại.");
      }
    } finally {
      setRetaking(false);
    }
  };

  const eyebrow = scored
    ? scored.topicId
      ? `Kết quả · Luyện đề Forecast · ${new Date(scored.scoredAt).toLocaleDateString("vi-VN")}`
      : `Kết quả · ${apiModeLabel(scored.mode)} · ${new Date(scored.scoredAt).toLocaleDateString("vi-VN")}`
    : active
    ? `Kết quả · ${active.topic} · ${new Date(active.date).toLocaleDateString("vi-VN")}`
    : `Kết quả · ${lastSession ? `Forecast: ${lastSession.title}` : s.practice ? `Forecast: ${s.practice.title}` : modeLabel(s.mode)} · ${new Date().toLocaleDateString("vi-VN")}`;
  const crit = criteria?.find((c) => c.key === sel);
  const pickCriterion = (key: CritKey) => {
    setSel(key);
    setTab("criteria");
    if (!pro) openPaywall();
  };

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 text-xs font-semibold tracking-[0.14em] text-subtle uppercase">{eyebrow}</div>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[34px]">Bạn đạt band {band.toFixed(1)}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {disputeInfo?.dispute && (disputeInfo.dispute.status === "open" || disputeInfo.dispute.status === "reviewing") ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800">
              <span className="inline-block h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              Báo lỗi đang xử lý · Cam kết phản hồi trước{" "}
              {new Date(disputeInfo.dispute.dueAt).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              {new Date(disputeInfo.dispute.dueAt).toLocaleDateString("vi-VN")}
            </div>
          ) : disputeInfo?.dispute?.status === "resolved" ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              Báo lỗi đã xử lý
            </div>
          ) : disputeInfo?.dispute?.status === "rejected" ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-xs font-semibold text-zinc-700">
              <span className="inline-block h-2 w-2 rounded-full bg-zinc-400" />
              Báo lỗi không được chấp nhận
            </div>
          ) : disputeInfo?.enabled && !isDefaultLatest && attemptId && attemptId !== "latest" ? (
            <Button variant="outline" size="sm" onClick={() => setReport(true)}>
              <Flag size={14} /> Báo lỗi chấm
            </Button>
          ) : null}
          {isSinglePractice && nextItem && (
            <Button variant="accent" size="sm" onClick={handleNextQuestion} data-testid="next-question-btn">
              Luyện câu kế tiếp trong chủ đề <ArrowRight size={14} />
            </Button>
          )}
          {isSinglePractice && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (lastSession?.topicId) {
                  set({ reopenTopicId: lastSession.topicId });
                }
                go("forecast");
              }}
              data-testid="back-to-topic-btn"
            >
              Quay lại chủ đề
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => {
              set({ lastPracticeSession: null });
              go("select");
            }}
          >
            <Repeat size={14} /> Thi lại
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
        <BandHero
          band={band}
          range={range}
          previousOverall={scored?.previousOverall ?? null}
          target={s.target}
          runs={runs}
          oneLiner={oneLiner}
        />
        <CriteriaGrid criteria={criteria} sel={tab === "criteria" ? sel : null} pro={pro} onPick={pickCriterion} />
      </div>

      <div className="mt-10 flex gap-1 rounded-full bg-paper-2 p-1 sm:w-fit">
        {[
          ["criteria", "Bằng chứng theo tiêu chí"],
          ["review", "Xem lại từng câu"],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k as typeof tab)}
            className={cx("h-10 flex-1 rounded-full px-5 text-sm font-semibold transition-all sm:flex-none", tab === k ? "bg-white shadow-sm" : "text-ink-2")}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === "criteria" ? (
          <div className="space-y-5">
            {weakestQuestion && (
              <Card className="p-7" data-testid="weakest-question-card">
                <div className="font-mono text-xs font-semibold tracking-wider text-brand uppercase">
                  Câu cần cải thiện nhất · Part {weakestQuestion.partNumber}
                </div>
                <h3 className="mt-2 text-lg font-bold">{weakestQuestion.questionText}</h3>
                <p className="mt-3 rounded-2xl bg-paper p-4 text-[15px] leading-relaxed text-ink-2">
                  {weakestQuestion.transcript}
                </p>
                {weakestQuestion.evidence.length > 0 && (
                  <div className="mt-5 space-y-3">
                    {weakestQuestion.evidence.map((e, k) => (
                      <div key={k} className="flex gap-4 rounded-2xl bg-paper p-4">
                        <span
                          className={cx(
                            "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full",
                            e.kind === "plus" ? "bg-good text-white" : "bg-bad text-white",
                          )}
                        >
                          {e.kind === "plus" ? <Plus size={13} /> : <Minus size={13} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 text-[11px] font-semibold text-subtle">{e.criterionLabel}</div>
                          <p className="text-[15px] leading-snug font-medium">“{e.quote}”</p>
                          <p className="mt-1.5 text-[13px] text-ink-2">{e.note}</p>
                        </div>
                        {e.where && <span className="hidden shrink-0 text-[11px] text-subtle sm:block">{e.where}</span>}
                      </div>
                    ))}
                  </div>
                )}
                {weakestQuestion.improve.length > 0 && (
                  <div className="mt-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <Lightbulb size={15} className="text-warn" /> Gợi ý cải thiện
                    </div>
                    {weakestQuestion.improve.map((im, k) => (
                      <div key={k} className="rounded-2xl border border-line p-4">
                        <div className="flex flex-wrap items-center gap-2 text-[15px]">
                          <span className="text-subtle line-through decoration-bad/60">{im.from}</span>
                          <ArrowRight size={14} className="text-subtle" />
                          <span className="font-semibold text-good">{im.to}</span>
                        </div>
                        <div className="mt-1.5 text-[13px] text-ink-2">{im.why}</div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}
            <div className="relative">
              {!pro ? (
                scored ? (
                  <SoftPaywall inline attemptId={scored.attemptId} />
                ) : (
                  <>
                    <div className="pointer-events-none max-h-[420px] overflow-hidden select-none [mask-image:linear-gradient(to_bottom,black_30%,transparent)]">
                      {crit && <CriterionDetail key={sel} c={crit} />}
                    </div>
                    <SoftPaywall />
                  </>
                )
              ) : (
                crit && <CriterionDetail key={sel} c={crit} />
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <ReviewList pro={pro} items={reviewItems} playback={!scored} />
            {!pro && <SoftPaywall inline attemptId={scored?.attemptId} />}
          </div>
        )}
      </div>

      <Card className="mt-5 flex flex-wrap items-center gap-5 p-6">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand">
          <Repeat size={20} />
        </div>
        <div className="min-w-48 flex-1">
          <div className="font-bold">Luyện lại câu yếu nhất</div>
          <div className="text-sm text-ink-2">Thực hành nói lại câu yếu nhất để so sánh band trước và sau.</div>
          <div className="mt-1 text-xs text-subtle">
            Miễn phí 0 credit cho lần luyện lại đầu tiên của bài · từ lần thứ 2 tính 1 credit
          </div>
          {retakeError && (
            <div role="alert" className="mt-2 text-xs font-medium text-bad">
              {retakeError}
            </div>
          )}
        </div>
        <Button
          data-testid="retake-weakest-btn"
          className="w-full sm:w-auto"
          disabled={retaking || (Boolean(scored) && !scored?.weakestQuestionKey)}
          onClick={() => void handleRetakeWeakest()}
        >
          {retaking ? "Đang chuẩn bị..." : "Luyện ngay"} <ArrowRight size={16} />
        </Button>
      </Card>

      <ReportModal
        open={report}
        onClose={() => setReport(false)}
        attemptId={attemptId}
        onSubmitted={loadDispute}
      />
    </>
  );
}

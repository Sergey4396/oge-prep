"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import PageShell from "@/components/PageShell";
import ExamIntro from "@/components/exam/ExamIntro";
import ExamResultsView from "@/components/exam/ExamResultsView";
import ExamTaskInput, { ReadingTextCard } from "@/components/exam/ExamTaskInput";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  ClockIcon,
  ExamIcon,
} from "@/components/icons";
import { getSubject } from "@/content/subjects";
import type { SubjectId } from "@/content/subject";
import type { ExamTask } from "@/content/types";
import { useTestResults } from "@/hooks/useTestResults";
import {
  isAutoTask,
  isTaskAnswered,
  scoreTask,
  summarizeExam,
  type AnswersMap,
  type ExamScoreSummary,
  type TaskAnswer,
} from "@/lib/exam";
import { formatClock } from "@/lib/format";
import { newId } from "@/lib/ids";
import { localKey } from "@/lib/subjectStorage";
import { primaryButtonClass, secondaryButtonClass } from "@/lib/styles";

type ExamDraft = {
  variantId: string;
  startedAt: number;
  answers: AnswersMap;
  currentNumber: number;
};

function readDraft(variantId: string, draftKey: string): ExamDraft | null {
  try {
    const raw = window.localStorage.getItem(draftKey);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    const candidate = parsed as Partial<ExamDraft>;
    if (
      candidate.variantId !== variantId ||
      typeof candidate.startedAt !== "number" ||
      typeof candidate.currentNumber !== "number" ||
      typeof candidate.answers !== "object" ||
      candidate.answers === null
    ) {
      return null;
    }
    return {
      variantId,
      startedAt: candidate.startedAt,
      answers: candidate.answers as AnswersMap,
      currentNumber: candidate.currentNumber,
    };
  } catch {
    return null;
  }
}

function writeDraft(draft: ExamDraft, draftKey: string): void {
  try {
    window.localStorage.setItem(draftKey, JSON.stringify(draft));
  } catch {
    // localStorage может быть недоступен — экзамен всё равно можно продолжить до перезагрузки.
  }
}

function clearDraft(draftKey: string): void {
  try {
    window.localStorage.removeItem(draftKey);
  } catch {
    // не страшно
  }
}

function taskTypeLabel(task: ExamTask): string {
  switch (task.type) {
    case "choice":
      return "Выбор одного ответа";
    case "matching":
      return "Установление соответствия";
    case "compare":
      return "Сравнение, сходство и различия";
    case "multi":
      return "Выбор нескольких ответов";
    case "sequence":
      return "Хронологическая последовательность";
    case "fill":
      return "Краткий ответ: слово или название";
    case "extended":
      return "Развёрнутый ответ";
  }
}

function pointsLabel(points: number): string {
  const mod10 = points % 10;
  const mod100 = points % 100;
  if (mod10 === 1 && mod100 !== 11) return `${points} балл`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${points} балла`;
  return `${points} баллов`;
}

function countAnswered(tasks: ExamTask[], answers: AnswersMap): number {
  return tasks.filter((task) => isTaskAnswered(task, answers[task.number])).length;
}

function buildDetails(
  answers: AnswersMap,
  summary: ExamScoreSummary,
): Record<string, unknown> {
  return {
    autoEarned: summary.autoEarned,
    autoMax: summary.autoMax,
    selfEarned: summary.selfEarned,
    selfMax: summary.selfMax,
    selfAssessed: summary.selfAssessed,
    grade: summary.grade,
    bySection: summary.bySection,
    answers,
  };
}

export default function ExamView({ subjectId }: { subjectId: SubjectId }) {
  const subject = getSubject(subjectId);
  const variant = subject.mainExam;
  const draftKey = localKey(subjectId, "exam-draft");
  const { results, addResult, updateResult } = useTestResults(subjectId);

  const [phase, setPhase] = useState<"intro" | "running" | "results">("intro");
  const [answers, setAnswers] = useState<AnswersMap>({});
  const [currentNumber, setCurrentNumber] = useState(1);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(variant.timeMinutes * 60);
  const [resultId, setResultId] = useState<string | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [draftState, setDraftState] = useState<{
    data: ExamDraft;
    info: { startedAt: number; answeredCount: number; remainingSeconds: number };
  } | null>(null);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);

  const answersRef = useRef<AnswersMap>(answers);
  const finishingRef = useRef(false);
  const finishRef = useRef<() => void>(() => {});

  const totalSeconds = variant.timeMinutes * 60;
  const deadlineMs = startedAt !== null ? startedAt + totalSeconds * 1000 : null;

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Незавершённая попытка из localStorage (если таймер ещё не вышел).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readDraft(variant.id, draftKey);
      if (!stored) {
        return;
      }
      const leftMs = stored.startedAt + totalSeconds * 1000 - Date.now();
      if (leftMs <= 0) {
        clearDraft(draftKey);
        return;
      }
      setDraftState({
        data: stored,
        info: {
          startedAt: stored.startedAt,
          answeredCount: countAnswered(variant.tasks, stored.answers),
          remainingSeconds: Math.max(0, Math.ceil(leftMs / 1000)),
        },
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [totalSeconds, variant, draftKey]);

  // Сохраняем черновик, пока экзамен идёт.
  useEffect(() => {
    if (phase !== "running" || startedAt === null) {
      return;
    }
    writeDraft({ variantId: variant.id, startedAt, answers, currentNumber }, draftKey);
  }, [phase, startedAt, answers, currentNumber, variant.id, draftKey]);

  function startFresh() {
    const now = Date.now();
    finishingRef.current = false;
    clearDraft(draftKey);
    setAnswers({});
    setCurrentNumber(1);
    setStartedAt(now);
    setRemaining(totalSeconds);
    setResultId(null);
    setDraftState(null);
    setConfirmFinish(false);
    setMobilePaletteOpen(false);
    setPhase("running");
    window.scrollTo({ top: 0 });
  }

  function resumeDraft() {
    const data = draftState?.data;
    if (!data) {
      return;
    }
    const left = data.startedAt + totalSeconds * 1000 - Date.now();
    if (left <= 0) {
      clearDraft(draftKey);
      setDraftState(null);
      startFresh();
      return;
    }
    finishingRef.current = false;
    setAnswers(data.answers);
    setCurrentNumber(data.currentNumber);
    setStartedAt(data.startedAt);
    setRemaining(Math.max(0, Math.ceil(left / 1000)));
    setResultId(null);
    setDraftState(null);
    setConfirmFinish(false);
    setMobilePaletteOpen(false);
    setPhase("running");
    window.scrollTo({ top: 0 });
  }

  function finalizeExam(finalAnswers: AnswersMap) {
    if (finishingRef.current) {
      return;
    }
    finishingRef.current = true;

    const summary = summarizeExam(variant, finalAnswers);
    const autoTasks = variant.tasks.filter(isAutoTask);
    const autoCorrect = autoTasks.filter(
      (task) => scoreTask(task, finalAnswers[task.number]).full,
    ).length;
    const details = buildDetails(finalAnswers, summary);

    if (resultId) {
      updateResult(resultId, { points: summary.totalEarned, details });
    } else {
      const id = newId();
      setResultId(id);
      addResult({
        id,
        kind: "exam",
        scope: variant.id,
        title: variant.title,
        correct: autoCorrect,
        total: autoTasks.length,
        points: summary.totalEarned,
        maxPoints: variant.maxPoints,
        details,
      });
    }

    clearDraft(draftKey);
    setDraftState(null);
    setConfirmFinish(false);
    setMobilePaletteOpen(false);
    setPhase("results");
    window.scrollTo({ top: 0 });
  }

  // Актуальная функция завершения для таймера (замыкание обновляется каждый рендер).
  useEffect(() => {
    finishRef.current = () => finalizeExam(answersRef.current);
  });

  // Таймер на 180 минут: идёт по абсолютному времени старта, поэтому переживает перезагрузку.
  useEffect(() => {
    if (phase !== "running" || deadlineMs === null) {
      return;
    }
    function tick() {
      const left = Math.max(0, Math.ceil((deadlineMs! - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        finishRef.current();
      }
    }
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [phase, deadlineMs]);

  const summary = useMemo(() => summarizeExam(variant, answers), [variant, answers]);
  const answeredCount = countAnswered(variant.tasks, answers);
  const totalTasks = variant.tasks.length;

  const currentTask =
    variant.tasks.find((task) => task.number === currentNumber) ?? variant.tasks[0];
  const currentIndex = variant.tasks.findIndex((task) => task.number === currentTask.number);
  const firstReadingNumber = variant.tasks.find(
    (task) => task.type === "extended" && task.withReadingText,
  )?.number;

  const examResults = results.filter(
    (result) => result.kind === "exam" && result.scope === variant.id,
  );
  const lastExam = examResults[0];
  const bestPoints = examResults.reduce(
    (best, result) => Math.max(best, result.points ?? 0),
    0,
  );

  function updateAnswer(taskNumber: number, next: TaskAnswer) {
    setAnswers((previous) => ({ ...previous, [taskNumber]: next }));
  }

  function goToTask(taskNumber: number) {
    setCurrentNumber(taskNumber);
    setMobilePaletteOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSelfScore(taskNumber: number, points: number) {
    const existing = answers[taskNumber];
    const base =
      existing && existing.type === "extended"
        ? existing
        : ({ type: "extended", value: "" } as const);
    const nextAnswers: AnswersMap = {
      ...answers,
      [taskNumber]: { ...base, selfScore: points },
    };
    setAnswers(nextAnswers);
    if (resultId) {
      const nextSummary = summarizeExam(variant, nextAnswers);
      updateResult(resultId, {
        points: nextSummary.totalEarned,
        details: buildDetails(nextAnswers, nextSummary),
      });
    }
  }

  function paletteClass(task: ExamTask): string {
    const isCurrent = task.number === currentTask.number;
    const answered = isTaskAnswered(task, answers[task.number]);
    if (isCurrent) {
      return "border-transparent bg-foreground text-background shadow-sm";
    }
    if (answered) {
      return "border-indigo-500/30 bg-indigo-500/12 text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300";
    }
    return "border-foreground/12 text-foreground/55 hover:border-foreground/25 hover:bg-foreground/5";
  }

  const timerTone =
    remaining <= 300
      ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
      : remaining <= 900
        ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
        : "border-foreground/10 bg-foreground/[0.03] text-foreground/70";

  return (
    <PageShell active="exam" subjectId={subjectId}>
      {confirmFinish && (
        <ConfirmDialog
          title="Завершить экзамен?"
          description={
            answeredCount < totalTasks
              ? `Вы ответили на ${answeredCount} из ${totalTasks} заданий. Неотвеченные задания будут оценены в 0 баллов. После завершения часть 1 будет проверена автоматически, а часть 2 вы оцените по критериям.`
              : "Вы ответили на все 24 задания. После завершения часть 1 будет проверена автоматически, а часть 2 вы оцените по критериям ФИПИ."
          }
          confirmLabel="Завершить экзамен"
          cancelLabel="Вернуться к заданиям"
          onConfirm={() => finalizeExam(answersRef.current)}
          onCancel={() => setConfirmFinish(false)}
        />
      )}

      {phase === "intro" && (
        <ExamIntro
          variant={variant}
          basePath={subject.basePath}
          lastExam={lastExam}
          bestPoints={bestPoints}
          draft={draftState?.info ?? null}
          onStart={startFresh}
          onResume={resumeDraft}
          onDiscardDraft={startFresh}
        />
      )}

      {phase === "running" && (
        <div className="oge-rise">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`${subject.basePath}/`}
              className="inline-flex items-center gap-2 text-sm text-foreground/60 transition-colors hover:text-foreground"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              К обзору
            </Link>
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-foreground/10 bg-foreground/[0.03] px-3 py-1.5 text-xs text-foreground/60 sm:inline-flex">
                Отвечено: {answeredCount} из {totalTasks}
              </span>
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold tabular-nums ${timerTone}`}
                role="timer"
                aria-label={`Осталось времени: ${formatClock(remaining)}`}
              >
                <ClockIcon className="h-4 w-4" />
                {formatClock(remaining)}
              </span>
            </div>
          </div>

          <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_244px]">
            <div className="min-w-0">
              {variant.readingText && currentTask.type === "extended" && currentTask.withReadingText && (
                <ReadingTextCard
                  key={currentTask.number}
                  text={variant.readingText}
                  defaultOpen={currentTask.number === firstReadingNumber}
                />
              )}

              <section className="rounded-3xl border border-foreground/10 bg-background/80 p-5 shadow-xl shadow-foreground/[0.04] backdrop-blur sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-violet-500/12 px-2 text-xs font-bold tabular-nums text-violet-700 dark:text-violet-300">
                      № {currentTask.number}
                    </span>
                    <span className="text-sm font-semibold">
                      Задание {currentTask.number} из {totalTasks}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-foreground/10 px-2.5 py-1 text-[11px] text-foreground/55">
                      {taskTypeLabel(currentTask)}
                    </span>
                    <span className="rounded-full bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:text-violet-300">
                      {pointsLabel(currentTask.points)}
                    </span>
                  </span>
                </div>

                <div className="mt-5">
                  <ExamTaskInput
                    key={currentTask.number}
                    task={currentTask}
                    answer={answers[currentTask.number]}
                    onChange={(next) => updateAnswer(currentTask.number, next)}
                  />
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 border-t border-foreground/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => goToTask(variant.tasks[Math.max(0, currentIndex - 1)].number)}
                    disabled={currentIndex === 0}
                    className={`${secondaryButtonClass} rounded-full px-5`}
                  >
                    <ArrowLeftIcon className="h-4 w-4" />
                    Назад
                  </button>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    {currentIndex < variant.tasks.length - 1 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmFinish(true)}
                          className="text-center text-xs text-foreground/45 underline-offset-2 hover:text-foreground/70 hover:underline sm:mr-2"
                        >
                          Завершить экзамен
                        </button>
                        <button
                          type="button"
                          onClick={() => goToTask(variant.tasks[currentIndex + 1].number)}
                          className={`${primaryButtonClass} rounded-full px-5`}
                        >
                          Следующее задание
                          <ArrowRightIcon className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmFinish(true)}
                        className={`${primaryButtonClass} rounded-full px-5`}
                      >
                        <ExamIcon className="h-4 w-4" />
                        Завершить экзамен
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* Навигация по заданиям на мобильных */}
              <section className="mt-4 rounded-2xl border border-foreground/10 bg-background/75 p-4 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobilePaletteOpen((value) => !value)}
                  aria-expanded={mobilePaletteOpen}
                  className="flex w-full items-center justify-between gap-3 text-sm font-medium"
                >
                  <span>
                    Все задания · отвечено {answeredCount} из {totalTasks}
                  </span>
                  <ChevronDownIcon
                    className={`h-4 w-4 shrink-0 text-foreground/45 transition-transform ${
                      mobilePaletteOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {mobilePaletteOpen && (
                  <div className="mt-4 border-t border-foreground/10 pt-4">
                    <div className="grid grid-cols-6 gap-1.5">
                      {variant.tasks.map((task) => (
                        <button
                          key={task.number}
                          type="button"
                          onClick={() => goToTask(task.number)}
                          aria-label={`Задание ${task.number}`}
                          aria-current={task.number === currentTask.number ? "step" : undefined}
                          className={`flex h-10 items-center justify-center rounded-lg border text-sm font-medium tabular-nums transition-colors ${paletteClass(task)}`}
                        >
                          {task.number}
                        </button>
                      ))}
                    </div>
                    <div className="mt-4 flex flex-col gap-2">
                      <div className="flex items-center gap-4 text-[11px] text-foreground/45">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500/70" /> есть ответ
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-foreground" /> текущее
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmFinish(true)}
                        className="mt-1 inline-flex items-center justify-center gap-2 rounded-full border border-rose-500/30 px-4 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-300"
                      >
                        <ExamIcon className="h-4 w-4" />
                        Завершить экзамен
                      </button>
                    </div>
                  </div>
                )}
              </section>

              <p className="mt-4 text-xs leading-relaxed text-foreground/45">
                Ответы сохраняются в черновике автоматически. Если закроете страницу, сможете
                продолжить попытку с тем же таймером.
              </p>
            </div>

            {/* Палитра заданий на десктопе */}
            <aside className="sticky top-24 hidden lg:block">
              <div className="rounded-2xl border border-foreground/10 bg-background/80 p-4 shadow-sm backdrop-blur">
                <h2 className="text-sm font-semibold tracking-tight">Все задания</h2>
                <p className="mt-1 text-[11px] text-foreground/45">
                  Отвечено {answeredCount} из {totalTasks}
                </p>
                <div className="mt-3 grid grid-cols-6 gap-1.5">
                  {variant.tasks.map((task) => (
                    <button
                      key={task.number}
                      type="button"
                      onClick={() => goToTask(task.number)}
                      aria-label={`Задание ${task.number}`}
                      aria-current={task.number === currentTask.number ? "step" : undefined}
                      className={`flex h-8 items-center justify-center rounded-lg border text-xs font-medium tabular-nums transition-colors ${paletteClass(task)}`}
                    >
                      {task.number}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-col gap-1.5 text-[11px] text-foreground/45">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500/70" /> есть ответ
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-foreground" /> текущее задание
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmFinish(true)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-rose-500/30 px-4 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-300"
                >
                  <ExamIcon className="h-4 w-4" />
                  Завершить экзамен
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}

      {phase === "results" && (
        <ExamResultsView
          subjectId={subjectId}
          variant={variant}
          answers={answers}
          summary={summary}
          onSelfScore={handleSelfScore}
          onRestart={startFresh}
        />
      )}
    </PageShell>
  );
}

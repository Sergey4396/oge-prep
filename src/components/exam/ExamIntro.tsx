"use client";

import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  ExamIcon,
  InfoIcon,
  PlayIcon,
  RefreshIcon,
  SparklesIcon,
} from "@/components/icons";
import type { ExamVariant } from "@/content/types";
import type { TestResult } from "@/hooks/useTestResults";
import { gradeForPoints } from "@/lib/exam";
import { formatClock, formatDate } from "@/lib/format";
import { primaryButtonClass, secondaryButtonClass } from "@/lib/styles";

export type ExamDraftInfo = {
  startedAt: number;
  answeredCount: number;
  remainingSeconds: number;
};

export default function ExamIntro({
  variant,
  lastExam,
  bestPoints,
  draft,
  onStart,
  onResume,
  onDiscardDraft,
}: {
  variant: ExamVariant;
  lastExam: TestResult | undefined;
  bestPoints: number;
  draft: ExamDraftInfo | null;
  onStart: () => void;
  onResume: () => void;
  onDiscardDraft: () => void;
}) {
  const autoTasks = variant.tasks.filter((task) => task.type !== "extended");
  const extendedTasks = variant.tasks.filter((task) => task.type === "extended");
  const autoMax = autoTasks.reduce((sum, task) => sum + task.points, 0);
  const extendedMax = extendedTasks.reduce((sum, task) => sum + task.points, 0);
  const lastGrade =
    lastExam &&
    lastExam.details?.selfAssessed === true &&
    typeof lastExam.points === "number"
      ? gradeForPoints(variant, lastExam.points)
      : null;

  return (
    <div className="oge-rise">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-700 dark:text-violet-300">
          <ExamIcon className="h-3.5 w-3.5" />
          Пробный экзамен
        </span>
        <Link
          href="/obshchestvo/o-ekzamene/"
          className="inline-flex items-center gap-1.5 text-xs text-foreground/55 transition-colors hover:text-foreground"
        >
          <InfoIcon className="h-4 w-4" />
          Как устроен экзамен
        </Link>
      </div>

      <section className="relative mt-4 overflow-hidden rounded-3xl border border-foreground/10 bg-background/80 p-6 shadow-xl shadow-foreground/[0.04] backdrop-blur sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl"
        />
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.25fr_0.85fr] lg:items-start">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-violet-600 dark:text-violet-300">
              {variant.subtitle}
            </p>
            <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {variant.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/65 sm:text-base">
              {variant.description}
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              {draft ? (
                <>
                  <button
                    type="button"
                    onClick={onResume}
                    className={`${primaryButtonClass} rounded-full px-6 py-3`}
                  >
                    <PlayIcon className="h-4 w-4" />
                    Продолжить попытку
                  </button>
                  <button
                    type="button"
                    onClick={onDiscardDraft}
                    className={`${secondaryButtonClass} rounded-full px-5 py-3`}
                  >
                    <RefreshIcon className="h-4 w-4" />
                    Начать заново
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onStart}
                  className={`${primaryButtonClass} rounded-full px-6 py-3`}
                >
                  <PlayIcon className="h-4 w-4" />
                  Начать экзамен
                </button>
              )}
              <Link
                href="/obshchestvo/trenirovka/"
                className={`${secondaryButtonClass} rounded-full px-5 py-3`}
              >
                Сначала потренироваться
              </Link>
            </div>

            {draft && (
              <div className="mt-4 rounded-2xl border border-amber-500/25 bg-amber-500/[0.08] px-4 py-3 text-sm text-foreground/70">
                <span className="font-medium text-foreground">Есть незавершённая попытка.</span>{" "}
                Отвечено {draft.answeredCount} из {variant.tasks.length} заданий, осталось{" "}
                <span className="font-medium tabular-nums text-foreground">
                  {formatClock(draft.remainingSeconds)}
                </span>
                . Таймер продолжает идти, даже если вы закрыли страницу.
              </div>
            )}

            {!draft && (
              <p className="mt-4 text-xs leading-relaxed text-foreground/45">
                Вопросы идут по порядку, как в реальном экзамене. Ответы части 1 проверятся
                сразу после завершения, ответы части 2 вы оцените сами по критериям ФИПИ.
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
            <div className="rounded-2xl border border-foreground/10 bg-background/70 px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-foreground/45">
                <ExamIcon className="h-3.5 w-3.5" /> Задания
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight">
                {variant.tasks.length}
              </p>
              <p className="mt-0.5 text-[11px] text-foreground/45">
                {autoTasks.length} кратких + {extendedTasks.length} развёрнутых
              </p>
            </div>
            <div className="rounded-2xl border border-foreground/10 bg-background/70 px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-foreground/45">
                <ClockIcon className="h-3.5 w-3.5" /> Время
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight">
                {variant.timeMinutes} мин
              </p>
              <p className="mt-0.5 text-[11px] text-foreground/45">3 часа, как на ОГЭ</p>
            </div>
            <div className="rounded-2xl border border-foreground/10 bg-background/70 px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-foreground/45">
                <SparklesIcon className="h-3.5 w-3.5" /> Баллы
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight">
                {variant.maxPoints}
              </p>
              <p className="mt-0.5 text-[11px] text-foreground/45">первичных баллов</p>
            </div>
          </div>
        </div>
      </section>

      {lastExam && (
        <section className="mt-4 flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-background/75 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-foreground/45">
              Ваши попытки
            </p>
            <p className="mt-1 text-sm text-foreground/70">
              Последний результат:{" "}
              <span className="font-semibold text-foreground">
                {lastExam.points ?? 0} из {lastExam.maxPoints ?? variant.maxPoints} баллов
              </span>
              {lastGrade ? ` · оценка ${lastGrade}` : " · часть 2 ещё не проверена"} ·{" "}
              {formatDate(lastExam.createdAt)}
            </p>
          </div>
          <div className="shrink-0 rounded-2xl bg-violet-500/10 px-4 py-2.5 text-center">
            <p className="text-[11px] font-medium uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Лучший результат
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-violet-700 dark:text-violet-300">
              {bestPoints} из {variant.maxPoints}
            </p>
          </div>
        </section>
      )}

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <section className="rounded-2xl border border-foreground/10 bg-background/75 p-5">
          <h2 className="text-base font-semibold tracking-tight">Что внутри варианта</h2>
          <ul className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed text-foreground/70">
            <li className="flex gap-2.5">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
              <span>
                <span className="font-medium text-foreground">Часть 1</span> — {autoTasks.length}{" "}
                заданий с кратким ответом (2–4, 7–11, 13–20). Проверяются автоматически,
                максимум {autoMax} баллов.
              </span>
            </li>
            <li className="flex gap-2.5">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
              <span>
                <span className="font-medium text-foreground">Часть 2</span> — {extendedTasks.length}{" "}
                заданий с развёрнутым ответом (1, 5, 6, 12, 21–24). После завершения вы
                оцениваете их по критериям ФИПИ, максимум {extendedMax} баллов.
              </span>
            </li>
            <li className="flex gap-2.5">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
              <span>
                Задание 5 — работа с описанием семейной фотографии, задание 12 — анализ
                результатов социологического опроса, задания 21–24 — работа с текстом
                Д. С. Лихачёва.
              </span>
            </li>
            <li className="flex gap-2.5">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
              <span>
                Черновик ответов сохраняется в браузере: если страница закроется, попытку можно
                продолжить с тем же таймером.
              </span>
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-foreground/10 bg-background/75 p-5">
          <h2 className="text-base font-semibold tracking-tight">Шкала оценивания</h2>
          <p className="mt-1 text-xs leading-relaxed text-foreground/50">
            Шкала Рособрнадзора для ОГЭ-2026 (письмо от 25.02.2026 № 02-20). Регионы вправе
            уточнять границы отметок, поэтому перед экзаменом проверьте местный порядок.
          </p>
          <div className="mt-3 flex flex-col gap-1.5">
            {[...variant.scale].reverse().map((band) => (
              <div
                key={band.grade}
                className="flex items-center justify-between gap-4 rounded-xl border border-foreground/8 bg-foreground/[0.02] px-3.5 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      band.grade === 5
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : band.grade === 4
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : band.grade === 3
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                    }`}
                  >
                    {band.grade}
                  </span>
                  <span className="text-foreground/70">Оценка «{band.grade}»</span>
                </span>
                <span className="font-medium tabular-nums text-foreground/70">
                  {band.min}–{band.max} баллов
                </span>
              </div>
            ))}
          </div>
          <Link
            href="/obshchestvo/o-ekzamene/"
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-violet-600 transition-colors hover:text-violet-700 dark:text-violet-300"
          >
            Подробно о структуре и критериях
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}

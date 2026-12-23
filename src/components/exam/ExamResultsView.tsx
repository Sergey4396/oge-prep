"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ExamIcon,
  RefreshIcon,
  TargetIcon,
  XIcon,
} from "@/components/icons";
import { getSubject } from "@/content/subjects";
import type { SubjectId } from "@/content/subject";
import type { ExamTask, ExamVariant, OgeSection } from "@/content/types";
import {
  isAutoTask,
  scoreTask,
  type AnswersMap,
  type ExamScoreSummary,
  type TaskAnswer,
} from "@/lib/exam";
import { plural } from "@/lib/format";
import { itemHrefFor, sectionHrefFor } from "@/lib/progress";
import { primaryButtonClass, secondaryButtonClass } from "@/lib/styles";

const OPTION_LETTERS = ["А", "Б", "В", "Г", "Д"] as const;

function formatPoints(points: number): string {
  return `${points} ${plural(points, "балл", "балла", "баллов")}`;
}

function formatUserAutoAnswer(task: ExamTask, answer: TaskAnswer | undefined): string {
  if (task.type === "extended") {
    return "—";
  }
  if (!answer) {
    return "Нет ответа";
  }
  if (task.type === "choice" && answer.type === "choice") {
    return `${answer.selected + 1} — ${task.options[answer.selected] ?? ""}`;
  }
  if (task.type === "matching" && answer.type === "matching") {
    if (answer.values.every((value) => value === null)) {
      return "Нет ответа";
    }
    return answer.values.map((value) => value ?? "—").join("");
  }
  if (task.type === "multi" && answer.type === "multi") {
    if (answer.selected.length === 0) {
      return "Нет ответа";
    }
    return [...answer.selected]
      .sort((a, b) => a - b)
      .map((index) => index + 1)
      .join("");
  }
  if (task.type === "sequence" && answer.type === "sequence") {
    return answer.order.length > 0 ? answer.order.join("") : "Нет ответа";
  }
  if (task.type === "compare" && answer.type === "compare") {
    const same: number[] = [];
    const diff: number[] = [];
    for (let feature = 1; feature <= task.features.length; feature += 1) {
      if (answer.values[feature] === "same") same.push(feature);
      if (answer.values[feature] === "diff") diff.push(feature);
    }
    if (same.length + diff.length < task.features.length) {
      return "Отмечены не все черты";
    }
    return `${same.join("")}${diff.join("")}`;
  }
  if (task.type === "fill" && answer.type === "fill") {
    return answer.value.trim() || "Нет ответа";
  }
  return "Нет ответа";
}

function formatCorrectAutoAnswer(task: ExamTask): string {
  if (task.type === "choice") {
    return `${task.correct + 1} — ${task.options[task.correct]}`;
  }
  if (task.type === "matching") {
    const variants = [task.correct, ...(task.alternateCorrect ?? [])].map((variant) =>
      variant.join(""),
    );
    return [...new Set(variants)].join(" или ");
  }
  if (task.type === "multi") {
    return [...task.correct]
      .sort((a, b) => a - b)
      .map((index) => index + 1)
      .join("");
  }
  if (task.type === "sequence") {
    return task.correct.join("");
  }
  if (task.type === "compare") {
    return `${[...task.same].sort((a, b) => a - b).join("")}${[...task.diff]
      .sort((a, b) => a - b)
      .join("")}`;
  }
  if (task.type === "fill") {
    return task.accepted[0];
  }
  return "";
}

function ResultTable({ header, rows }: { header: string[]; rows: string[][] }) {
  return (
    <div className="mt-2 overflow-x-auto rounded-lg border border-foreground/10">
      <table className="w-full min-w-[360px] border-collapse text-left text-xs">
        <thead>
          <tr className="bg-foreground/[0.04] text-foreground/55">
            {header.map((cell, index) => (
              <th key={index} className="px-2.5 py-1.5 font-medium">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-foreground/10">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-2.5 py-1.5 text-foreground/65">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TaskPrompt({ task }: { task: ExamTask }) {
  if (task.type === "matching") {
    return (
      <div>
        <p className="whitespace-pre-line text-sm font-medium leading-relaxed">{task.prompt}</p>
        {task.table && <ResultTable header={task.table.header} rows={task.table.rows} />}
        <div
          className={`mt-2 grid gap-2 text-xs leading-relaxed text-foreground/60 ${
            task.leftLabels ? "" : "sm:grid-cols-2"
          }`}
        >
          {!task.leftLabels && (
            <div className="rounded-lg bg-foreground/[0.03] p-2.5">
              {task.left.map((item, index) => (
                <p key={index}>
                  {OPTION_LETTERS[index] ?? index + 1}) {item}
                </p>
              ))}
            </div>
          )}
          <div className="rounded-lg bg-foreground/[0.03] p-2.5">
            {task.right.map((item, index) => (
              <p key={index}>
                {index + 1}) {item}
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (task.type === "multi" || task.type === "sequence") {
    const options = task.type === "multi" ? task.options : task.items;
    return (
      <div>
        <p className="whitespace-pre-line text-sm font-medium leading-relaxed">{task.prompt}</p>
        {task.table && <ResultTable header={task.table.header} rows={task.table.rows} />}
        <div className="mt-2 flex flex-col gap-1 rounded-lg bg-foreground/[0.03] p-2.5 text-xs leading-relaxed text-foreground/60">
          {options.map((item, index) => (
            <p key={index}>
              {index + 1}) {item}
            </p>
          ))}
        </div>
      </div>
    );
  }
  if (task.type === "compare") {
    return (
      <div>
        <p className="whitespace-pre-line text-sm font-medium leading-relaxed">{task.prompt}</p>
        <div className="mt-2 flex flex-col gap-1 text-xs leading-relaxed text-foreground/60">
          {task.features.map((feature, index) => (
            <p key={index}>
              {index + 1}) {feature}
            </p>
          ))}
        </div>
      </div>
    );
  }
  if (task.type === "fill" && task.table) {
    return (
      <div>
        <p className="whitespace-pre-line text-sm font-medium leading-relaxed">{task.prompt}</p>
        <ResultTable header={task.table.header} rows={task.table.rows} />
      </div>
    );
  }
  return (
    <p className="whitespace-pre-line text-sm font-medium leading-relaxed">{task.prompt}</p>
  );
}

export default function ExamResultsView({
  subjectId,
  variant,
  answers,
  summary,
  onSelfScore,
  onRestart,
}: {
  subjectId: SubjectId;
  variant: ExamVariant;
  answers: AnswersMap;
  summary: ExamScoreSummary;
  onSelfScore: (taskNumber: number, points: number) => void;
  onRestart: () => void;
}) {
  const subject = getSubject(subjectId);
  const [openCheck, setOpenCheck] = useState<Set<number>>(() => new Set());

  const extendedTasks = useMemo(
    () => variant.tasks.filter((task) => task.type === "extended"),
    [variant.tasks],
  );
  const autoTasks = useMemo(() => variant.tasks.filter(isAutoTask), [variant.tasks]);

  const autoCorrect = autoTasks.filter((task) => scoreTask(task, answers[task.number]).full).length;
  const extendedScored = extendedTasks.filter((task) => {
    const answer = answers[task.number];
    return answer?.type === "extended" && typeof answer.selfScore === "number";
  }).length;

  const wrongAuto = autoTasks
    .map((task) => ({ task, score: scoreTask(task, answers[task.number]) }))
    .filter((item) => !item.score.full);

  const sectionRows = useMemo(() => {
    const rows = summary.bySection
      .map((entry) => {
        const section = subject.sections.find((item) => item.slug === entry.section);
        const ratio = entry.max > 0 ? entry.earned / entry.max : 0;
        return { ...entry, section, ratio };
      })
      .filter((entry): entry is typeof entry & { section: OgeSection } => Boolean(entry.section));
    return rows.sort((a, b) => a.ratio - b.ratio);
  }, [summary.bySection, subject.sections]);

  const grade = summary.selfAssessed ? summary.grade : null;
  const totalPercent =
    summary.totalMax > 0 ? Math.round((summary.totalEarned / summary.totalMax) * 100) : 0;

  const isPerfect = summary.totalMax > 0 && summary.totalEarned === summary.totalMax;

  const headline = isPerfect
    ? "Идеальный результат!"
    : grade
      ? grade === 5
        ? "Отличный результат!"
        : grade === 4
          ? "Хороший результат!"
          : grade === 3
            ? "Неплохо, но есть куда расти"
            : "Пока рано останавливаться"
      : "Часть 1 проверена";

  const headlineText = isPerfect
    ? `Все ${variant.tasks.length} заданий выполнены на максимальный балл. Можно закрепить результат тренировкой или пройти вариант ещё раз для уверенности.`
    : grade
      ? grade === 5
        ? "Вы уверенно готовы к экзамену. Разберите оставшиеся ошибки, чтобы закрепить результат."
        : grade === 4
          ? "До пятёрки не хватило совсем немного. Посмотрите разбор ошибок и попробуйте ещё раз."
          : grade === 3
            ? "Основа есть. Пройдитесь по ошибкам, повторите слабые темы в чек-листе и потренируйтесь по разделам."
            : "Не расстраивайтесь: разберите ошибки, вернитесь к теории по слабым разделам и попробуйте снова."
      : `Осталось проверить ${extendedTasks.length - extendedScored} ${plural(
          extendedTasks.length - extendedScored,
          "задание",
          "задания",
          "заданий",
        )} части 2 по критериям ниже — и появится итоговая оценка.`;

  function toggleCheck(taskNumber: number) {
    setOpenCheck((previous) => {
      const next = new Set(previous);
      if (next.has(taskNumber)) {
        next.delete(taskNumber);
      } else {
        next.add(taskNumber);
      }
      return next;
    });
  }

  return (
    <div className="oge-rise">
      {/* ===================== Итоги ===================== */}
      <section className="relative overflow-hidden rounded-3xl border border-foreground/10 bg-background/80 p-6 shadow-xl shadow-foreground/[0.04] backdrop-blur sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl"
        />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-700 dark:text-violet-300">
              <ExamIcon className="h-3.5 w-3.5" />
              {variant.title}
            </span>
            <span className="text-xs text-foreground/45">Результат части 1 — сразу</span>
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                {headline}
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-foreground/65">
                {headlineText}
              </p>

              <div className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-4xl font-bold tabular-nums tracking-tight">
                  {summary.totalEarned}
                </span>
                <span className="text-sm text-foreground/50">
                  из {summary.totalMax} первичных баллов
                </span>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-foreground/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                  style={{ width: `${totalPercent}%` }}
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {grade ? (
                  <span
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${
                      grade === 5
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : grade === 4
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : grade === 3
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                    }`}
                  >
                    Оценка «{grade}» · шкала 2026
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/12 px-4 py-1.5 text-sm font-medium text-amber-700 dark:text-amber-300">
                    Оценка появится после самопроверки части 2
                  </span>
                )}
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-2xl border border-foreground/10 bg-background/70 px-4 py-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-foreground/45">
                  Часть 1 · автопроверка
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight">
                  {summary.autoEarned}{" "}
                  <span className="text-sm font-medium text-foreground/45">
                    из {summary.autoMax}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-foreground/50">
                  Полностью верно: {autoCorrect} из {autoTasks.length} заданий
                </p>
              </div>
              <div className="rounded-2xl border border-foreground/10 bg-background/70 px-4 py-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-foreground/45">
                  Часть 2 · самопроверка
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight">
                  {summary.selfEarned}{" "}
                  <span className="text-sm font-medium text-foreground/45">
                    из {summary.selfMax}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-foreground/50">
                  Оценено: {extendedScored} из {extendedTasks.length} заданий
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== Часть 2: самопроверка ===================== */}
      <section className="mt-8" aria-labelledby="self-check-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="self-check-title" className="text-xl font-semibold tracking-tight">
              Часть 2. Проверьте себя по критериям
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-foreground/55">
              На реальном ОГЭ развёрнутые ответы проверяют эксперты по этим критериям. Сравните
              свой ответ с эталоном и честно выберите балл — оценка сразу пересчитается.
            </p>
          </div>
          <span className="rounded-full border border-foreground/10 bg-foreground/[0.03] px-3 py-1 text-xs text-foreground/55">
            {extendedScored} из {extendedTasks.length} проверено
          </span>
        </div>

        {summary.selfAssessed && grade && (
          <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] px-4 py-3.5 text-sm text-foreground/75 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-2">
              <CheckIcon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
              Часть 2 проверена. Итог: {summary.totalEarned} из {summary.totalMax} баллов,
              оценка «{grade}».
            </span>
            <button
              type="button"
              onClick={onRestart}
              className={`${primaryButtonClass} shrink-0 rounded-full px-4 py-2 text-xs`}
            >
              <RefreshIcon className="h-3.5 w-3.5" />
              Пройти ещё раз
            </button>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-3">
          {extendedTasks.map((task) => {
            if (task.type !== "extended") {
              return null;
            }
            const answer = answers[task.number];
            const answerText = answer?.type === "extended" ? answer.value : "";
            const selfScore =
              answer?.type === "extended" && typeof answer.selfScore === "number"
                ? answer.selfScore
                : null;
            const open = openCheck.has(task.number);
            const section = subject.sections.find((item) => item.slug === task.section);
            const isFull = selfScore === task.points;
            const isZero = selfScore === 0;

            return (
              <article
                key={task.number}
                className={`overflow-hidden rounded-2xl border bg-background/75 transition-colors ${
                  open ? "border-indigo-500/30" : "border-foreground/10"
                }`}
              >
                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-foreground/[0.06] px-2 text-xs font-bold tabular-nums">
                        № {task.number}
                      </span>
                      <span className="text-sm font-semibold">Задание с развёрнутым ответом</span>
                      <span className="rounded-full border border-foreground/10 px-2.5 py-0.5 text-[11px] text-foreground/55">
                        Максимум {formatPoints(task.points)}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        selfScore === null
                          ? "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                          : isFull
                            ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                            : isZero
                              ? "bg-rose-500/12 text-rose-700 dark:text-rose-300"
                              : "bg-sky-500/12 text-sky-700 dark:text-sky-300"
                      }`}
                    >
                      {selfScore === null
                        ? "Не оценено"
                        : `${selfScore} / ${task.points} ${plural(task.points, "балл", "балла", "баллов")}`}
                    </span>
                  </div>

                  {task.withReadingText && variant.readingText && (
                    <details className="mt-3 rounded-xl border border-foreground/10 bg-background/70">
                      <summary className="cursor-pointer list-none px-3.5 py-2.5 text-xs font-medium text-foreground/65 [&::-webkit-details-marker]:hidden">
                        {variant.readingText.title} — показать текст
                      </summary>
                      <div className="flex flex-col gap-2 border-t border-foreground/10 px-3.5 py-3 text-xs leading-relaxed text-foreground/70">
                        {variant.readingText.paragraphs.map((paragraph, index) => (
                          <p key={index}>{paragraph}</p>
                        ))}
                        <p className="text-right text-foreground/45">{variant.readingText.source}</p>
                      </div>
                    </details>
                  )}

                  <div className="mt-3">
                    <TaskPrompt task={task} />
                  </div>

                  <div className="mt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/45">
                      Ваш ответ
                    </p>
                    {answerText.trim() ? (
                      <p className="mt-1.5 whitespace-pre-line rounded-xl bg-foreground/[0.03] px-3.5 py-3 text-sm leading-relaxed text-foreground/75">
                        {answerText}
                      </p>
                    ) : (
                      <p className="mt-1.5 rounded-xl border border-dashed border-foreground/15 px-3.5 py-3 text-sm italic text-foreground/45">
                        Ответ не записан. На экзамене это 0 баллов.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCheck(task.number)}
                    aria-expanded={open}
                    className="mt-4 inline-flex items-center gap-2 rounded-full border border-foreground/15 px-4 py-2 text-sm font-medium transition-colors hover:bg-foreground/5"
                  >
                    {open ? "Скрыть эталон и критерии" : "Показать эталон и критерии"}
                    <ChevronDownIcon
                      className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                {open && (
                  <div className="border-t border-foreground/10 bg-foreground/[0.015] p-4 sm:p-5">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-foreground/45">
                      Эталонный ответ и указания
                    </h4>
                    <ul className="mt-2.5 flex flex-col gap-2">
                      {task.reference.map((line, index) => (
                        <li
                          key={index}
                          className="flex gap-2.5 text-sm leading-relaxed text-foreground/70"
                        >
                          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>

                    <h4 className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-foreground/45">
                      На сколько баллов выполнено задание?
                    </h4>
                    <div className="mt-2.5 flex flex-col gap-2" role="radiogroup" aria-label={`Критерии задания ${task.number}`}>
                      {task.criteria.map((criterion) => {
                        const active = selfScore === criterion.points;
                        return (
                          <button
                            key={criterion.points}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => onSelfScore(task.number, criterion.points)}
                            className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm leading-relaxed transition-colors ${
                              active
                                ? "border-indigo-500/60 bg-indigo-500/10"
                                : "border-foreground/10 bg-background/60 hover:border-foreground/25 hover:bg-background"
                            }`}
                          >
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                                active
                                  ? "bg-indigo-600 text-white"
                                  : "bg-foreground/8 text-foreground/60"
                              }`}
                            >
                              {criterion.points}
                            </span>
                            <span className="min-w-0 flex-1 text-foreground/70">
                              {criterion.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {section && task.itemId && (
                      <Link
                        href={itemHrefFor(subject, section.slug, task.itemId)}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 underline decoration-indigo-500/30 underline-offset-2 dark:text-indigo-300"
                      >
                        Повторить тему {task.itemId} в чек-листе
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* ===================== Разделы ===================== */}
      <section className="mt-8" aria-labelledby="by-section-title">
        <h2 id="by-section-title" className="text-xl font-semibold tracking-tight">
          По разделам — от слабых к сильным
        </h2>
        <p className="mt-1 text-sm text-foreground/55">
          Нажмите на раздел, чтобы открыть чек-лист и повторить темы.
        </p>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {sectionRows.map((row) => {
            const percent = Math.round(row.ratio * 100);
            const index = subject.sections.findIndex((item) => item.slug === row.section.slug);
            const isWeakest = index === sectionRows.findIndex((item) => item.ratio === row.ratio) && row.ratio < 1;
            return (
              <Link
                key={row.section.slug}
                href={sectionHrefFor(subject, row.section.slug)}
                className="group rounded-2xl border border-foreground/10 bg-background/70 p-4 transition-colors hover:border-foreground/25 hover:bg-foreground/[0.025]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-foreground/45">
                      Раздел {row.section.code}
                      {isWeakest ? " · слабое место" : ""}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold tracking-tight">
                      {row.section.shortTitle}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground/70">
                    {row.earned} / {row.max}
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                  <div
                    className={`h-full rounded-full transition-all ${
                      percent >= 80
                        ? "bg-emerald-500"
                        : percent >= 50
                          ? "bg-amber-400"
                          : "bg-rose-400"
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ===================== Ошибки части 1 ===================== */}
      <section className="mt-8" aria-labelledby="auto-review-title">
        <h2 id="auto-review-title" className="text-xl font-semibold tracking-tight">
          Часть 1: разбор заданий
        </h2>
        {wrongAuto.length === 0 ? (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-4">
            <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
            <p className="text-sm leading-relaxed text-foreground/75">
              В части 1 нет ошибок: все {autoTasks.length} заданий с кратким ответом выполнены
              верно и на полный балл. Отличная работа!
            </p>
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-foreground/55">
              Заданий с ошибками или неполным ответом: {wrongAuto.length} из {autoTasks.length}.
              Разберите каждое, прежде чем проходить вариант снова.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              {wrongAuto.map(({ task, score }) => {
                const section = subject.sections.find((item) => item.slug === task.section);
                const userAnswer = formatUserAutoAnswer(task, answers[task.number]);
                const correctAnswer = formatCorrectAutoAnswer(task);
                const unanswered = !score.answered;
                return (
                  <article
                    key={task.number}
                    className="rounded-2xl border border-rose-500/20 bg-background/75 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                        <XIcon className="h-3.5 w-3.5" />
                        Задание {task.number}
                        {unanswered
                          ? " · нет ответа"
                          : ` · ${score.earned} / ${score.max} ${plural(score.max, "балл", "балла", "баллов")}`}
                      </span>
                      {section && (
                        <span className="rounded-full border border-foreground/10 px-2.5 py-0.5 text-[11px] text-foreground/50">
                          {section.shortTitle}
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5">
                      <TaskPrompt task={task} />
                    </div>
                    <div className="mt-3 grid gap-1.5 text-sm">
                      <p className="text-foreground/65">
                        <span className="text-foreground/45">Ваш ответ: </span>
                        <span className="text-rose-600 dark:text-rose-300">{userAnswer}</span>
                      </p>
                      <p className="text-foreground/65">
                        <span className="text-foreground/45">Правильный ответ: </span>
                        <span className="font-medium text-emerald-700 dark:text-emerald-300">
                          {correctAnswer}
                        </span>
                      </p>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-foreground/65">
                      {task.explanation}
                    </p>
                    {section && task.itemId && (
                      <Link
                        href={itemHrefFor(subject, section.slug, task.itemId)}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 underline decoration-indigo-500/30 underline-offset-2 dark:text-indigo-300"
                      >
                        Повторить тему {task.itemId} в чек-листе
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* ===================== Действия ===================== */}
      <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={onRestart}
          className={`${primaryButtonClass} rounded-full px-5 py-3`}
        >
          <RefreshIcon className="h-4 w-4" />
          Пройти экзамен заново
        </button>
        <Link
          href={`${subject.basePath}/trenirovka/`}
          className={`${secondaryButtonClass} rounded-full px-5 py-3`}
        >
          <TargetIcon className="h-4 w-4" />
          Тренировка по темам
        </Link>
        <Link href={`${subject.basePath}/`} className={`${secondaryButtonClass} rounded-full px-5 py-3`}>
          <ArrowLeftIcon className="h-4 w-4" />
          К обзору
        </Link>
      </div>
      <p className="mt-4 text-xs text-foreground/45">
        Результат сохранён. Его можно найти в разделе «Обзор» — в истории последних результатов.
      </p>
    </div>
  );
}

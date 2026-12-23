"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  ExamIcon,
  RefreshIcon,
  XIcon,
} from "@/components/icons";
import { ISTORIYA_DATES, type HistoryDateEntry } from "@/content/istoriya/dates";
import { ISTORIYA_SUBJECT } from "@/content/istoriya";
import { useTestResults } from "@/hooks/useTestResults";
import { ACCENTS } from "@/lib/accents";
import { formatCount, formatDate } from "@/lib/format";
import { itemHrefFor } from "@/lib/progress";
import { primaryButtonClass, secondaryButtonClass } from "@/lib/styles";

const SESSION_SIZE = 20;
const DATES_SCOPE = "dates";
const OPTION_LETTERS = ["А", "Б", "В", "Г", "Д"] as const;

type DateMode = "mixed" | "event-to-date" | "date-to-event";
type QuestionMode = "event-to-date" | "date-to-event";

type DateQuestion = {
  entry: HistoryDateEntry;
  mode: QuestionMode;
  prompt: string;
  options: string[];
  correct: number;
  correctText: string;
};

type DateAnswer = {
  question: DateQuestion;
  selected: number;
};

type DateSession = {
  mode: DateMode;
  title: string;
  questions: DateQuestion[];
  index: number;
  selected: number | null;
  answers: DateAnswer[];
};

type DateSummary = {
  mode: DateMode;
  title: string;
  total: number;
  correct: number;
  mistakes: DateAnswer[];
};

const MODES: Array<{
  id: DateMode;
  eyebrow: string;
  title: string;
  description: string;
}> = [
  {
    id: "mixed",
    eyebrow: `Вся программа · ${SESSION_SIZE} случайных вопросов`,
    title: "Смешанная тренировка по датам",
    description:
      "Вопросы двух типов вперемешку: по событию нужно выбрать дату, а по дате — назвать событие.",
  },
  {
    id: "event-to-date",
    eyebrow: "Режим 1",
    title: "Событие → дата",
    description: "Дано событие — выберите подходящую дату из четырёх вариантов.",
  },
  {
    id: "date-to-event",
    eyebrow: "Режим 2",
    title: "Дата → событие",
    description: "Дана дата — выберите событие, которое с ней связано.",
  },
];

function modeTitle(mode: DateMode): string {
  if (mode === "mixed") return "Тренировка по датам";
  return mode === "event-to-date" ? "Даты: событие → дата" : "Даты: дата → событие";
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeQuestion(
  entry: HistoryDateEntry,
  mode: QuestionMode,
  pool: HistoryDateEntry[],
): DateQuestion {
  const field = mode === "event-to-date" ? "date" : "event";
  const correctText = entry[field];
  const sameSection = pool.filter((item) => item.id !== entry.id && item.section === entry.section);
  const otherSections = pool.filter((item) => item.id !== entry.id && item.section !== entry.section);
  const chosen: HistoryDateEntry[] = shuffle(sameSection).slice(0, 2);
  for (const candidate of shuffle(otherSections)) {
    if (chosen.length >= 3) break;
    chosen.push(candidate);
  }
  for (const candidate of shuffle(sameSection)) {
    if (chosen.length >= 3) break;
    if (!chosen.some((item) => item.id === candidate.id)) chosen.push(candidate);
  }
  const options = shuffle([entry, ...chosen].map((item) => item[field]));
  return {
    entry,
    mode,
    prompt:
      mode === "event-to-date"
        ? `Какая дата соответствует событию: «${entry.event}»?`
        : `Какое событие произошло в ${entry.date}?`,
    options,
    correct: options.indexOf(correctText),
    correctText,
  };
}

function createSession(mode: DateMode): DateSession {
  const entries = shuffle(ISTORIYA_DATES).slice(0, Math.min(SESSION_SIZE, ISTORIYA_DATES.length));
  const questions = entries.map((entry) => {
    const questionMode: QuestionMode =
      mode === "mixed"
        ? Math.random() < 0.5
          ? "event-to-date"
          : "date-to-event"
        : mode;
    return makeQuestion(entry, questionMode, ISTORIYA_DATES);
  });
  return {
    mode,
    title: modeTitle(mode),
    questions,
    index: 0,
    selected: null,
    answers: [],
  };
}

function getResultFeedback(percent: number): {
  title: string;
  text: string;
  tone: "emerald" | "amber" | "rose";
} {
  if (percent >= 90) {
    return {
      title: "Даты знаете отлично!",
      text: "Хронология уверенная. Можно переходить к тренировке по темам и пробному экзамену.",
      tone: "emerald",
    };
  }
  if (percent >= 70) {
    return {
      title: "Хороший результат",
      text: "Основные даты помните. Разберите ошибки ниже и повторите список дат перед следующей попыткой.",
      tone: "emerald",
    };
  }
  if (percent >= 50) {
    return {
      title: "Есть над чем поработать",
      text: "Посмотрите разбор ошибок и список дат внизу страницы, затем попробуйте ещё раз.",
      tone: "amber",
    };
  }
  return {
    title: "Даты стоит повторить",
    text: "Откройте список дат для повторения, свяжите каждую дату с событием и веком — и возвращайтесь на тренировку.",
    tone: "rose",
  };
}

export default function DatyView() {
  const { results, loaded: resultsLoaded, addResult } = useTestResults("istoriya");
  const [session, setSession] = useState<DateSession | null>(null);
  const [summary, setSummary] = useState<DateSummary | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const lastDateResult = resultsLoaded
    ? results.find((result) => result.kind === "practice" && result.scope === DATES_SCOPE)
    : undefined;

  useEffect(() => {
    if (session && session.selected !== null && feedbackRef.current) {
      feedbackRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [session?.selected, session]);

  function beginSession(mode: DateMode) {
    setSummary(null);
    setSession(createSession(mode));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function chooseOption(optionIndex: number) {
    setSession((previous) => {
      if (!previous || previous.selected !== null) return previous;
      return { ...previous, selected: optionIndex };
    });
  }

  function handleNext() {
    if (!session || session.selected === null) return;
    const current = session.questions[session.index];
    const answer: DateAnswer = { question: current, selected: session.selected };
    const answers = [...session.answers, answer];
    const isLast = session.index + 1 >= session.questions.length;

    if (!isLast) {
      setSession({ ...session, answers, index: session.index + 1, selected: null });
      return;
    }

    const correct = answers.filter((item) => item.selected === item.question.correct).length;
    const mistakes = answers.filter((item) => item.selected !== item.question.correct);
    const title = modeTitle(session.mode);

    addResult({
      kind: "practice",
      scope: DATES_SCOPE,
      title,
      correct,
      total: answers.length,
      details: {
        mode: session.mode,
        wrongEntryIds: [...new Set(mistakes.map((item) => item.question.entry.id))],
        entryIds: answers.map((item) => item.question.entry.id),
      },
    });
    setSummary({ mode: session.mode, title, total: answers.length, correct, mistakes });
    setSession({ ...session, answers, index: session.questions.length, selected: null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function requestExit() {
    if (!session) return;
    if (session.answers.length > 0 || session.selected !== null) {
      setConfirmExit(true);
    } else {
      setSession(null);
      setSummary(null);
    }
  }

  function resetToList() {
    setSession(null);
    setSummary(null);
    setConfirmExit(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <PageShell active="dates" subjectId="istoriya">
      {confirmExit && (
        <ConfirmDialog
          title="Прервать тренировку по датам?"
          description="Ответы текущей попытки не сохранятся. Результаты прошлых попыток останутся на месте."
          confirmLabel="Прервать"
          cancelLabel="Продолжить"
          tone="danger"
          onConfirm={resetToList}
          onCancel={() => setConfirmExit(false)}
        />
      )}

      {/* ===================== Выбор режима ===================== */}
      {!session && !summary && (
        <div className="oge-rise">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-700 dark:text-rose-300">
            <CalendarIcon className="h-3.5 w-3.5" />
            Даты · История
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Тренировка по датам
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/65 sm:text-base">
            Отдельный тренажёр по хронологии ОГЭ по истории: {formatCount(ISTORIYA_DATES.length, "дата", "даты", "дат")}{" "}
            из всех {ISTORIYA_SUBJECT.sections.length} разделов. В каждой попытке —{" "}
            {SESSION_SIZE} вопросов с мгновенной проверкой и разбором. Удобно для заданий 1 и 2,
            а также для всех заданий, где нужно узнать век или соотнести событие с датой.
          </p>

          <button
            type="button"
            onClick={() => beginSession("mixed")}
            className="group mt-6 flex w-full flex-col gap-4 rounded-3xl bg-foreground px-5 py-5 text-left text-background transition-opacity hover:opacity-92 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6"
          >
            <span className="min-w-0">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-background/60">
                {MODES[0].eyebrow}
              </span>
              <span className="mt-1 block text-lg font-semibold tracking-tight sm:text-xl">
                {MODES[0].title}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-background/70">
                {MODES[0].description}
              </span>
              {lastDateResult && (
                <span className="mt-2 block text-xs text-background/60">
                  Последний результат: {lastDateResult.correct} из {lastDateResult.total} ·{" "}
                  {formatDate(lastDateResult.createdAt)}
                </span>
              )}
            </span>
            <span className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-background px-5 py-2.5 text-sm font-medium text-foreground">
              Начать
              <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {MODES.slice(1).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => beginSession(mode.id)}
                className="group flex flex-col rounded-2xl border border-foreground/10 bg-background/70 p-5 text-left transition-colors hover:border-rose-500/35 hover:bg-rose-500/[0.04]"
              >
                <span className="text-[11px] font-medium uppercase tracking-wider text-foreground/45">
                  {mode.eyebrow}
                </span>
                <span className="mt-1 text-base font-semibold tracking-tight">{mode.title}</span>
                <span className="mt-1.5 text-sm leading-relaxed text-foreground/60">
                  {mode.description}
                </span>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-rose-600 dark:text-rose-300">
                  Начать
                  <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>

          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/45">
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="h-3.5 w-3.5" />
              Около 5 минут на попытку
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckIcon className="h-3.5 w-3.5" />
              Результаты сохраняются в прогрессе предмета
            </span>
          </p>

          <details className="mt-8 rounded-2xl border border-foreground/10 bg-background/70">
            <summary className="cursor-pointer list-none px-5 py-4 text-sm font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span>Список всех дат для повторения</span>
                <span className="text-xs font-normal text-foreground/45">
                  {formatCount(ISTORIYA_DATES.length, "дата", "даты", "дат")} · нажмите, чтобы открыть
                </span>
              </span>
            </summary>
            <div className="flex flex-col gap-6 border-t border-foreground/10 px-5 py-5">
              {ISTORIYA_SUBJECT.sections.map((section) => {
                const dates = ISTORIYA_DATES.filter((item) => item.section === section.slug);
                const accent = ACCENTS[section.accent];
                return (
                  <section key={section.slug} aria-labelledby={`dates-${section.slug}`}>
                    <h2
                      id={`dates-${section.slug}`}
                      className="flex items-center gap-2.5 text-sm font-semibold tracking-tight"
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold tabular-nums ${accent.icon}`}
                      >
                        {String(section.code).padStart(2, "0")}
                      </span>
                      {section.title}
                    </h2>
                    <ul className="mt-3 flex flex-col gap-2">
                      {dates.map((entry) => (
                        <li
                          key={entry.id}
                          className="grid gap-1 rounded-xl border border-foreground/8 bg-foreground/[0.02] px-3.5 py-2.5 text-sm sm:grid-cols-[9.5rem_1fr] sm:gap-4"
                        >
                          <span className="font-semibold tabular-nums text-foreground/75">
                            {entry.date}
                          </span>
                          <span className="leading-relaxed text-foreground/65">{entry.event}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          </details>

          <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <Link href="/istoriya/trenirovka/" className={`${secondaryButtonClass} rounded-full px-5`}>
              <ExamIcon className="h-4 w-4" />
              Тренировка по темам
            </Link>
            <Link href="/istoriya/ekzamen/" className={`${secondaryButtonClass} rounded-full px-5`}>
              <ExamIcon className="h-4 w-4" />
              Пробный экзамен
            </Link>
            <Link href="/istoriya/" className={`${secondaryButtonClass} rounded-full px-5`}>
              <ArrowLeftIcon className="h-4 w-4" />
              К обзору истории
            </Link>
          </div>
        </div>
      )}

      {/* ===================== Прохождение ===================== */}
      {session && !summary && (
        <DateRunner
          session={session}
          feedbackRef={feedbackRef}
          onExit={requestExit}
          onChoose={chooseOption}
          onNext={handleNext}
        />
      )}

      {/* ===================== Результат ===================== */}
      {session && summary && (
        <DateResult
          summary={summary}
          onRetry={() => beginSession(summary.mode)}
          onReset={resetToList}
        />
      )}
    </PageShell>
  );
}

function DateRunner({
  session,
  feedbackRef,
  onExit,
  onChoose,
  onNext,
}: {
  session: DateSession;
  feedbackRef: RefObject<HTMLDivElement | null>;
  onExit: () => void;
  onChoose: (optionIndex: number) => void;
  onNext: () => void;
}) {
  const question = session.questions[session.index];
  if (!question) return null;
  const answered = session.selected !== null;
  const isCorrect = session.selected === question.correct;
  const isLast = session.index + 1 >= session.questions.length;
  const section = ISTORIYA_SUBJECT.sections.find((item) => item.slug === question.entry.section);
  const accent = section ? ACCENTS[section.accent] : ACCENTS.rose;
  const correctCount = session.answers.filter(
    (item) => item.selected === item.question.correct,
  ).length;
  const progress = (session.index / session.questions.length) * 100;

  return (
    <div className="oge-rise">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 text-sm text-foreground/60 transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          К выбору режима
        </button>
        <span className="text-xs text-foreground/45">{session.title}</span>
      </div>

      <div className="mt-5 rounded-3xl border border-foreground/10 bg-background/80 p-5 shadow-xl shadow-foreground/[0.04] backdrop-blur sm:p-7">
        <div className="flex items-center justify-between gap-3 text-sm text-foreground/55">
          <span>
            Вопрос {session.index + 1} из {session.questions.length}
          </span>
          <span className="text-xs">
            Верно: {correctCount}
            {session.answers.length > 0 ? ` из ${session.answers.length}` : ""}
          </span>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
          <div
            className={`h-full rounded-full transition-all duration-300 ${accent.bar}`}
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-foreground/45">
          {question.mode === "event-to-date" ? "Событие → дата" : "Дата → событие"}
        </p>
        <p className="mt-2 text-lg font-semibold leading-snug tracking-tight sm:text-xl">
          {question.prompt}
        </p>

        <div className="mt-5 flex flex-col gap-2.5" role="group" aria-label="Варианты ответа">
          {question.options.map((option, index) => {
            let stateClass =
              "border-foreground/12 bg-foreground/[0.025] hover:border-rose-500/40 hover:bg-rose-500/[0.05]";
            let letterClass = "bg-foreground/8 text-foreground/60";
            let icon: ReactNode = null;

            if (answered) {
              const isCorrectOption = index === question.correct;
              const isSelected = index === session.selected;
              if (isCorrectOption) {
                stateClass = "border-emerald-500/60 bg-emerald-500/10 text-foreground";
                letterClass = "bg-emerald-600 text-white";
                icon = <CheckIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />;
              } else if (isSelected) {
                stateClass = "border-rose-500/60 bg-rose-500/10 text-foreground";
                letterClass = "bg-rose-600 text-white";
                icon = <XIcon className="h-5 w-5 text-rose-600 dark:text-rose-300" />;
              } else {
                stateClass = "border-foreground/8 bg-transparent text-foreground/45";
                letterClass = "bg-foreground/5 text-foreground/35";
              }
            }

            return (
              <button
                key={index}
                type="button"
                disabled={answered}
                onClick={() => onChoose(index)}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm leading-relaxed transition-colors disabled:cursor-default sm:text-[15px] ${stateClass}`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${letterClass}`}
                >
                  {OPTION_LETTERS[index] ?? index + 1}
                </span>
                <span className="min-w-0 flex-1">{option}</span>
                {icon}
              </button>
            );
          })}
        </div>

        {answered && (
          <div ref={feedbackRef} className="mt-5 scroll-mt-24">
            <div
              className={`rounded-2xl border px-4 py-3.5 ${
                isCorrect
                  ? "border-emerald-500/25 bg-emerald-500/[0.07]"
                  : "border-rose-500/25 bg-rose-500/[0.06]"
              }`}
            >
              <p
                className={`flex items-center gap-2 text-sm font-semibold ${
                  isCorrect
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-rose-700 dark:text-rose-300"
                }`}
              >
                {isCorrect ? (
                  <>
                    <CheckIcon className="h-4 w-4" /> Верно!
                  </>
                ) : (
                  <>
                    <XIcon className="h-4 w-4" /> Неверно. Правильный ответ: {question.correctText}
                  </>
                )}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                {question.entry.date} — {question.entry.event}.
              </p>
              <Link
                href={itemHrefFor(ISTORIYA_SUBJECT, question.entry.section, question.entry.itemId)}
                target="_blank"
                rel="noreferrer"
                className={`mt-2.5 inline-flex items-center gap-1 text-xs font-medium underline decoration-current/30 underline-offset-2 ${accent.text}`}
              >
                Открыть тему {question.entry.itemId} в чек-листе (новая вкладка)
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onExit}
                className="text-center text-xs text-foreground/45 underline-offset-2 hover:text-foreground/70 hover:underline"
              >
                Прервать тренировку
              </button>
              <button
                type="button"
                onClick={onNext}
                className={`${primaryButtonClass} rounded-full px-6`}
              >
                {isLast ? "Показать результат" : "Следующий вопрос"}
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DateResult({
  summary,
  onRetry,
  onReset,
}: {
  summary: DateSummary;
  onRetry: () => void;
  onReset: () => void;
}) {
  const percent = summary.total > 0 ? Math.round((summary.correct / summary.total) * 100) : 0;
  const feedback = getResultFeedback(percent);
  const ringColor =
    feedback.tone === "emerald"
      ? "text-emerald-500"
      : feedback.tone === "amber"
        ? "text-amber-500"
        : "text-rose-500";
  const circleLength = 2 * Math.PI * 52;

  return (
    <div className="oge-rise">
      <div className="rounded-3xl border border-foreground/10 bg-background/80 p-6 shadow-xl shadow-foreground/[0.04] backdrop-blur sm:p-8">
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeWidth="10"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circleLength}
                strokeDashoffset={circleLength * (1 - percent / 100)}
                className={ringColor}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold tabular-nums tracking-tight">{percent}%</span>
              <span className="text-[11px] text-foreground/45">
                {summary.correct} из {summary.total}
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium uppercase tracking-wider text-foreground/45">
              {summary.title}
            </span>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              {feedback.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-foreground/65">{feedback.text}</p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <button type="button" onClick={onRetry} className={`${primaryButtonClass} rounded-full px-5`}>
                <RefreshIcon className="h-4 w-4" />
                Пройти ещё раз
              </button>
              <button type="button" onClick={onReset} className={`${secondaryButtonClass} rounded-full px-5`}>
                <ArrowLeftIcon className="h-4 w-4" />
                К выбору режима
              </button>
              <Link href="/istoriya/ekzamen/" className={`${secondaryButtonClass} rounded-full px-5`}>
                <ExamIcon className="h-4 w-4" />
                Пробный экзамен
              </Link>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-7" aria-labelledby="date-mistakes-title">
        <h2 id="date-mistakes-title" className="text-lg font-semibold tracking-tight">
          {summary.mistakes.length > 0 ? "Разбор ошибок" : "Ошибок нет"}
        </h2>
        {summary.mistakes.length === 0 ? (
          <div className="mt-3 flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-4">
            <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
            <p className="text-sm leading-relaxed text-foreground/70">
              Все даты и события сопоставлены верно — отличная работа! Попробуйте другой режим
              или переходите к тренировке по темам.
            </p>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {summary.mistakes.map((mistake, index) => {
              const section = ISTORIYA_SUBJECT.sections.find(
                (item) => item.slug === mistake.question.entry.section,
              );
              const accent = section ? ACCENTS[section.accent] : ACCENTS.rose;
              return (
                <article
                  key={`${mistake.question.entry.id}-${index}`}
                  className="rounded-2xl border border-rose-500/20 bg-background/75 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                      <XIcon className="h-3.5 w-3.5" />
                      Ошибка · вопрос из раздела {section?.code ?? ""}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${accent.badge}`}>
                      Пункт {mistake.question.entry.itemId}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-semibold leading-snug sm:text-[15px]">
                    {mistake.question.prompt}
                  </p>
                  <div className="mt-3 grid gap-1.5 text-sm">
                    <p className="text-foreground/65">
                      <span className="text-foreground/45">Ваш ответ: </span>
                      <span className="text-rose-600 line-through decoration-rose-400/60 dark:text-rose-300">
                        {mistake.question.options[mistake.selected]}
                      </span>
                    </p>
                    <p className="text-foreground/65">
                      <span className="text-foreground/45">Правильный ответ: </span>
                      <span className="font-medium text-emerald-700 dark:text-emerald-300">
                        {mistake.question.correctText}
                      </span>
                    </p>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-foreground/65">
                    {mistake.question.entry.date} — {mistake.question.entry.event}.
                  </p>
                  <Link
                    href={itemHrefFor(
                      ISTORIYA_SUBJECT,
                      mistake.question.entry.section,
                      mistake.question.entry.itemId,
                    )}
                    className={`mt-3 inline-flex items-center gap-1 text-xs font-medium underline decoration-current/30 underline-offset-2 ${accent.text}`}
                  >
                    Повторить тему {mistake.question.entry.itemId} в чек-листе
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

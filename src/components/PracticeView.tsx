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
  ExamIcon,
  RefreshIcon,
  TargetIcon,
  XIcon,
} from "@/components/icons";
import { getSubject } from "@/content/subjects";
import type { SubjectConfig, SubjectId } from "@/content/subject";
import type { PracticeQuestion } from "@/content/types";
import { useTestResults } from "@/hooks/useTestResults";
import { ACCENTS } from "@/lib/accents";
import { formatCount, formatDate } from "@/lib/format";
import { itemHrefFor, sectionHrefFor } from "@/lib/progress";
import { primaryButtonClass, secondaryButtonClass } from "@/lib/styles";

const OPTION_LETTERS = ["А", "Б", "В", "Г", "Д"] as const;
const MIXED_SCOPE = "mixed";
const MIXED_COUNT = 12;
const SECTION_COUNT = 10;

type PracticeAnswer = {
  question: PracticeQuestion;
  selected: number;
};

type PracticeSession = {
  scope: string;
  title: string;
  questions: PracticeQuestion[];
  index: number;
  answers: PracticeAnswer[];
  selected: number | null;
};

type PracticeSummary = {
  scope: string;
  title: string;
  total: number;
  correct: number;
  mistakes: PracticeAnswer[];
};

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function createSession(scope: string, subject: SubjectConfig): PracticeSession | null {
  let title: string;
  let pool: PracticeQuestion[];
  let count: number;

  if (scope === MIXED_SCOPE) {
    title = "Смешанная тренировка";
    pool = subject.questions;
    count = MIXED_COUNT;
  } else {
    const section = subject.sections.find((item) => item.slug === scope);
    if (!section) {
      return null;
    }
    title = section.title;
    pool = subject.questions.filter((question) => question.section === section.slug);
    count = SECTION_COUNT;
  }

  const questions = shuffle(pool).slice(0, Math.min(count, pool.length));
  if (questions.length === 0) {
    return null;
  }

  return {
    scope,
    title,
    questions,
    index: 0,
    answers: [],
    selected: null,
  };
}

function getResultFeedback(percent: number): { title: string; text: string; tone: "emerald" | "amber" | "rose" } {
  if (percent >= 90) {
    return {
      title: "Отличный результат!",
      text: "Тема освоена уверенно. Можно двигаться дальше или проверить себя на пробном экзамене.",
      tone: "emerald",
    };
  }
  if (percent >= 70) {
    return {
      title: "Хороший результат",
      text: "Основа есть. Разберите ошибки ниже и вернитесь к этой тренировке через день-два.",
      tone: "emerald",
    };
  }
  if (percent >= 50) {
    return {
      title: "Есть над чем поработать",
      text: "Посмотрите разбор ошибок и короткую теорию по слабым пунктам, затем попробуйте ещё раз.",
      tone: "amber",
    };
  }
  return {
    title: "Стоит повторить теорию",
    text: "Пройдите по ссылкам к темам с ошибками, разберите теорию и попробуйте снова — вопросы каждый раз новые.",
    tone: "rose",
  };
}

export default function PracticeView({ subjectId }: { subjectId: SubjectId }) {
  const subject = getSubject(subjectId);
  const { results, loaded: resultsLoaded, addResult } = useTestResults(subjectId);
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [summary, setSummary] = useState<PracticeSummary | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);

  function beginPractice(scope: string) {
    const next = createSession(scope, subject);
    if (!next) {
      return;
    }
    setSummary(null);
    setSession(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Переход из раздела чек-листа: <предмет>/trenirovka/?section=slug — сразу начинаем тренировку.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const scope = params.get("section");
      if (!scope) {
        return;
      }
      const next = createSession(scope, subject);
      if (next) {
        setSummary(null);
        setSession(next);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [subject]);

  // После выбора ответа плавно показываем разбор.
  useEffect(() => {
    if (session && session.selected !== null && feedbackRef.current) {
      feedbackRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [session?.selected, session]);

  function chooseOption(optionIndex: number) {
    setSession((previous) => {
      if (!previous || previous.selected !== null) {
        return previous;
      }
      return { ...previous, selected: optionIndex };
    });
  }

  function handleNext() {
    if (!session || session.selected === null) {
      return;
    }
    const current = session.questions[session.index];
    const answer: PracticeAnswer = { question: current, selected: session.selected };
    const answers = [...session.answers, answer];
    const isLast = session.index + 1 >= session.questions.length;

    if (!isLast) {
      setSession({ ...session, answers, index: session.index + 1, selected: null });
      return;
    }

    const correct = answers.filter((item) => item.selected === item.question.correct).length;
    const mistakes = answers.filter((item) => item.selected !== item.question.correct);
    const wrongItemIds = [...new Set(mistakes.map((item) => item.question.itemId))];

    addResult({
      kind: "practice",
      scope: session.scope,
      title: session.title,
      correct,
      total: answers.length,
      details: { wrongItemIds, questionIds: answers.map((item) => item.question.id) },
    });

    setSummary({
      scope: session.scope,
      title: session.title,
      total: answers.length,
      correct,
      mistakes,
    });
    setSession({ ...session, answers, index: session.questions.length, selected: null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function requestExit() {
    if (!session) {
      return;
    }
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

  const lastResultFor = (scope: string) => {
    if (!resultsLoaded) {
      return undefined;
    }
    return results.find((result) => result.kind === "practice" && result.scope === scope);
  };

  return (
    <PageShell active="practice" subjectId={subjectId}>
      {confirmExit && (
        <ConfirmDialog
          title="Прервать тренировку?"
          description="Ответы текущей попытки не сохранятся. Результаты прошлых тренировок останутся на месте."
          confirmLabel="Прервать"
          cancelLabel="Продолжить"
          tone="danger"
          onConfirm={resetToList}
          onCancel={() => setConfirmExit(false)}
        />
      )}

      {/* ===================== Выбор раздела ===================== */}
      {!session && !summary && (
        <div className="oge-rise">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
            <TargetIcon className="h-3.5 w-3.5" />
            Тренировка
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Проверьте себя по темам
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/65 sm:text-base">
            Короткие тесты с мгновенной проверкой и разбором. Вопросы каждый раз
            перемешиваются, поэтому одну и ту же тренировку можно проходить сколько угодно
            раз. Всего в банке {formatCount(subject.questions.length, "задание", "задания", "заданий")}.
          </p>

          <button
            type="button"
            onClick={() => beginPractice(MIXED_SCOPE)}
            className="group mt-6 flex w-full flex-col gap-4 rounded-3xl bg-foreground px-5 py-5 text-left text-background transition-opacity hover:opacity-92 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6"
          >
            <span className="min-w-0">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-background/60">
                Вся программа · {MIXED_COUNT} случайных заданий
              </span>
              <span className="mt-1 block text-lg font-semibold tracking-tight sm:text-xl">
                Смешанная тренировка
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-background/70">
                Задания из всех {subject.sections.length} разделов вперемешку — проверьте, как
                знания работают вне одной темы.
              </span>
              {loadedLastMixed(resultsLoaded, results) && (
                <span className="mt-2 block text-xs text-background/60">
                  Последний результат: {lastResultFor(MIXED_SCOPE)?.correct} из{" "}
                  {lastResultFor(MIXED_SCOPE)?.total} ·{" "}
                  {formatDate(lastResultFor(MIXED_SCOPE)?.createdAt ?? "")}
                </span>
              )}
            </span>
            <span className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-background px-5 py-2.5 text-sm font-medium text-foreground">
              Начать
              <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>

          {subject.id === "istoriya" && (
            <Link
              href={`${subject.basePath}/daty/`}
              className="group mt-4 flex flex-col gap-4 rounded-3xl border border-rose-500/20 bg-rose-500/[0.05] px-5 py-5 transition-colors hover:border-rose-500/40 hover:bg-rose-500/[0.08] sm:flex-row sm:items-center sm:justify-between sm:px-6"
            >
              <span className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  Отдельный тренажёр по хронологии
                </span>
                <span className="mt-1 block text-lg font-semibold tracking-tight">
                  Тренировка по датам
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-foreground/60">
                  20 вопросов: выбрать дату по событию, событие по дате или пройти смешанный
                  режим из всех разделов.
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-rose-500/25 bg-background px-5 py-2.5 text-sm font-medium text-rose-700 transition-transform group-hover:translate-x-0.5 dark:text-rose-300">
                Перейти к датам
                <ArrowRightIcon className="h-4 w-4" />
              </span>
            </Link>
          )}

          <h2 className="mt-8 text-lg font-semibold tracking-tight">Тренировка по разделу</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {subject.sections.map((section) => {
              const accent = ACCENTS[section.accent];
              const pool = subject.questions.filter(
                (question) => question.section === section.slug,
              );
              const last = lastResultFor(section.slug);
              return (
                <button
                  key={section.slug}
                  type="button"
                  onClick={() => beginPractice(section.slug)}
                  className={`group flex flex-col rounded-2xl border border-foreground/10 bg-background/70 p-5 text-left transition-colors hover:bg-foreground/[0.025] ${accent.hoverBorder}`}
                >
                  <span className="flex items-start gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold tabular-nums ${accent.icon}`}
                    >
                      {String(section.code).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold leading-snug tracking-tight">
                        {section.title}
                      </span>
                      <span className="mt-1 block text-xs text-foreground/50">
                        {formatCount(pool.length, "задание", "задания", "заданий")} в банке · в
                        попытке {Math.min(SECTION_COUNT, pool.length)}
                      </span>
                    </span>
                  </span>
                  <span className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-foreground/50">
                      {last
                        ? `Последний раз: ${last.correct} из ${last.total} · ${formatDate(last.createdAt)}`
                        : "Ещё не проходили"}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-sm font-medium ${accent.text}`}>
                      Начать
                      <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-8 text-xs leading-relaxed text-foreground/45">
            Результаты тренировок сохраняются {resultsLoaded ? "в браузере и в профиле" : "автоматически"}.
            Ошибки разбираются сразу после ответа — так знания закрепляются лучше, чем при
            простом просмотре правильных ответов.
          </p>
        </div>
      )}

      {/* ===================== Прохождение тренировки ===================== */}
      {session && !summary && (
        <PracticeRunner
          session={session}
          subject={subject}
          feedbackRef={feedbackRef}
          onExit={requestExit}
          onChoose={chooseOption}
          onNext={handleNext}
        />
      )}

      {/* ===================== Результат ===================== */}
      {session && summary && (
        <PracticeResult
          summary={summary}
          subject={subject}
          onRetry={() => beginPractice(summary.scope)}
          onReset={resetToList}
        />
      )}
    </PageShell>
  );
}

function loadedLastMixed(
  loaded: boolean,
  results: ReturnType<typeof useTestResults>["results"],
): boolean {
  return loaded && results.some((result) => result.kind === "practice" && result.scope === MIXED_SCOPE);
}

function PracticeRunner({
  session,
  subject,
  feedbackRef,
  onExit,
  onChoose,
  onNext,
}: {
  session: PracticeSession;
  subject: SubjectConfig;
  feedbackRef: RefObject<HTMLDivElement | null>;
  onExit: () => void;
  onChoose: (optionIndex: number) => void;
  onNext: () => void;
}) {
  const question = session.questions[session.index];
  if (!question) {
    return null;
  }
  const answered = session.selected !== null;
  const isCorrect = session.selected === question.correct;
  const isLast = session.index + 1 >= session.questions.length;
  const section = subject.sections.find((item) => item.slug === question.section);
  const accent = section ? ACCENTS[section.accent] : ACCENTS[subject.accent];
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
          К выбору раздела
        </button>
        <span className="text-xs text-foreground/45">
          {section ? `Раздел ${section.code} · ` : ""}
          {session.title}
        </span>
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

        <p className="mt-6 text-lg font-semibold leading-snug tracking-tight sm:text-xl">
          {question.prompt}
        </p>

        <div className="mt-5 flex flex-col gap-2.5" role="group" aria-label="Варианты ответа">
          {question.options.map((option, index) => {
            let stateClass =
              "border-foreground/12 bg-foreground/[0.025] hover:border-indigo-500/40 hover:bg-indigo-500/[0.05]";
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
                    <XIcon className="h-4 w-4" /> Неверно. Правильный ответ:{" "}
                    {question.options[question.correct]}
                  </>
                )}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                {question.explanation}
              </p>
              <Link
                href={itemHrefFor(subject, question.section, question.itemId)}
                target="_blank"
                rel="noreferrer"
                className={`mt-2.5 inline-flex items-center gap-1 text-xs font-medium underline decoration-current/30 underline-offset-2 ${accent.text}`}
              >
                Открыть тему {question.itemId} в чек-листе (новая вкладка)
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

function PracticeResult({
  summary,
  subject,
  onRetry,
  onReset,
}: {
  summary: PracticeSummary;
  subject: SubjectConfig;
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
                К списку тренировок
              </button>
              {summary.scope !== MIXED_SCOPE && (
                <Link
                  href={sectionHrefFor(subject, summary.scope)}
                  className={`${secondaryButtonClass} rounded-full px-5`}
                >
                  К чек-листу раздела
                </Link>
              )}
              <Link
                href={`${subject.basePath}/ekzamen/`}
                className={`${secondaryButtonClass} rounded-full px-5`}
              >
                <ExamIcon className="h-4 w-4" />
                Пробный экзамен
              </Link>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-7" aria-labelledby="mistakes-title">
        <h2 id="mistakes-title" className="text-lg font-semibold tracking-tight">
          {summary.mistakes.length > 0 ? "Разбор ошибок" : "Ошибок нет"}
        </h2>
        {summary.mistakes.length === 0 ? (
          <div className="mt-3 flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-4">
            <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
            <p className="text-sm leading-relaxed text-foreground/70">
              Все ответы верные — отличная работа! Можно переходить к следующей теме или
              попробовать смешанную тренировку.
            </p>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {summary.mistakes.map((mistake, index) => {
              const section = subject.sections.find(
                (item) => item.slug === mistake.question.section,
              );
              const accent = section ? ACCENTS[section.accent] : ACCENTS[subject.accent];
              return (
                <article
                  key={`${mistake.question.id}-${index}`}
                  className="rounded-2xl border border-rose-500/20 bg-background/75 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                      <XIcon className="h-3.5 w-3.5" />
                      Ошибка · вопрос из раздела {section?.code ?? ""}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${accent.badge}`}>
                      Пункт {mistake.question.itemId}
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
                        {mistake.question.options[mistake.question.correct]}
                      </span>
                    </p>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-foreground/65">
                    {mistake.question.explanation}
                  </p>
                  <Link
                    href={itemHrefFor(subject, mistake.question.section, mistake.question.itemId)}
                    className={`mt-3 inline-flex items-center gap-1 text-xs font-medium underline decoration-current/30 underline-offset-2 ${accent.text}`}
                  >
                    Повторить тему {mistake.question.itemId} в чек-листе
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

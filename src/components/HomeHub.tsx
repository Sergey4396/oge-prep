"use client";

import { useState } from "react";
import Link from "next/link";
import AuthDialog, { type AuthMode } from "@/components/AuthDialog";
import { useAuth } from "@/components/AuthProvider";
import PageShell from "@/components/PageShell";
import {
  ArrowRightIcon,
  BookIcon,
  ExamIcon,
  ScaleIcon,
  SparklesIcon,
  TargetIcon,
} from "@/components/icons";
import { SUBJECTS } from "@/content/subjects";
import type { SubjectConfig } from "@/content/subject";
import { useChecklistProgress } from "@/hooks/useChecklistProgress";
import { useTestResults } from "@/hooks/useTestResults";
import { ACCENTS } from "@/lib/accents";
import { gradeForPoints } from "@/lib/exam";
import { formatCount } from "@/lib/format";
import { getAllItemIds, getOverallChecklistStats } from "@/lib/progress";
import { primaryButtonClass, secondaryButtonClass } from "@/lib/styles";

function SubjectCard({ subject }: { subject: SubjectConfig }) {
  const { marks, loaded: marksLoaded } = useChecklistProgress(subject.id);
  const { results } = useTestResults(subject.id);
  const overall = getOverallChecklistStats(subject, marks);
  const accent = ACCENTS[subject.accent];
  const base = subject.basePath;
  const Icon = subject.id === "obshchestvo" ? ScaleIcon : BookIcon;

  const total = overall.total;
  const solidW = total > 0 ? (overall.solid / total) * 100 : 0;
  const softW = total > 0 ? (overall.soft / total) * 100 : 0;
  const unknownW = total > 0 ? (overall.unknown / total) * 100 : 0;

  const latestExam = results.find((result) => result.kind === "exam");
  const examGrade =
    latestExam && latestExam.details?.selfAssessed === true && typeof latestExam.points === "number"
      ? gradeForPoints(subject.mainExam, latestExam.points)
      : null;

  return (
    <article className="relative flex flex-col overflow-hidden rounded-3xl border border-foreground/10 bg-background/80 p-6 shadow-xl shadow-foreground/[0.04] backdrop-blur sm:p-7">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full blur-3xl ${accent.glow}`}
      />
      <div className="relative z-10 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${accent.icon}`}
          >
            <Icon className="h-6 w-6" />
          </span>
          <span className={`rounded-full border px-3 py-1 text-[11px] font-medium ${accent.badge}`}>
            {subject.exam} · {subject.year} · {subject.grade}
          </span>
        </div>

        <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-[26px]">
          {subject.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-foreground/60">{subject.cardNote}</p>

        <div className="mt-5 rounded-2xl border border-foreground/10 bg-background/65 p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-foreground/55">
              Чек-лист: знаю твёрдо
            </span>
            <span className="text-sm font-semibold tabular-nums">
              {overall.solid} из {overall.total}
            </span>
          </div>
          <div
            className={`mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-foreground/10 ${
              marksLoaded ? "" : "opacity-50"
            }`}
            role="img"
            aria-label={`${subject.title}: знаю твёрдо ${overall.solid}, знаю, но не твёрдо ${overall.soft}, не знаю ${overall.unknown}, без отметки ${overall.unmarked} из ${overall.total}`}
          >
            <span className={`h-full transition-all ${accent.bar}`} style={{ width: `${solidW}%` }} />
            <span className="h-full bg-amber-400 transition-all" style={{ width: `${softW}%` }} />
            <span className="h-full bg-rose-400 transition-all" style={{ width: `${unknownW}%` }} />
          </div>
          <p className="mt-2 text-[11px] tabular-nums text-foreground/45">
            Не твёрдо: {overall.soft} · не знаю: {overall.unknown} · без отметки: {overall.unmarked}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-foreground/55">
          <span className="inline-flex items-center gap-1.5">
            <TargetIcon className="h-3.5 w-3.5" />
            {formatCount(subject.questions.length, "задание", "задания", "заданий")} для тренировки
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ExamIcon className="h-3.5 w-3.5" />
            пробный экзамен: {subject.examInfo.tasksTotal} задания · {subject.examInfo.maxPoints}{" "}
            баллов
          </span>
        </div>

        {latestExam && (
          <p className="mt-2 text-xs text-foreground/50">
            Последний экзамен:{" "}
            <span className="font-medium text-foreground/70">
              {latestExam.points ?? 0} из {latestExam.maxPoints ?? subject.examInfo.maxPoints} баллов
              {examGrade ? ` · оценка ${examGrade}` : " · часть 2 не проверена"}
            </span>
          </p>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-6">
          <Link
            href={`${base}/`}
            className={`${primaryButtonClass} w-full justify-between rounded-full px-5 py-3`}
          >
            Открыть предмет
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href={`${base}/trenirovka/`}
              className={`${secondaryButtonClass} rounded-full px-4 py-2.5 text-xs`}
            >
              <TargetIcon className="h-4 w-4" />
              Тренировка
            </Link>
            <Link
              href={`${base}/ekzamen/`}
              className={`${secondaryButtonClass} rounded-full px-4 py-2.5 text-xs`}
            >
              <ExamIcon className="h-4 w-4" />
              Пробный экзамен
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function HomeHub() {
  const { user, loading: authLoading, displayName } = useAuth();
  const [dialogMode, setDialogMode] = useState<AuthMode | null>(null);

  const totalItems = SUBJECTS.reduce((sum, subject) => sum + getAllItemIds(subject).length, 0);
  const totalQuestions = SUBJECTS.reduce((sum, subject) => sum + subject.questions.length, 0);

  return (
    <PageShell>
      <div className="oge-rise">
        <section className="relative overflow-hidden rounded-3xl border border-foreground/10 bg-background/80 p-6 shadow-xl shadow-foreground/[0.04] backdrop-blur sm:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl"
          />
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-700 dark:text-violet-300">
              <SparklesIcon className="h-3.5 w-3.5" />
              ОГЭ · 2026 · подготовка по шагам
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Готовимся к ОГЭ по школьным предметам
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/65 sm:text-base">
              Чек-листы по официальным кодификаторам ФИПИ, короткая теория к каждому пункту,
              тренировка с разбором и пробные экзамены в формате ОГЭ. Прогресс по каждому
              предмету хранится отдельно.
            </p>
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/50">
              <span>{formatCount(SUBJECTS.length, "предмет", "предмета", "предметов")}</span>
              <span>
                {formatCount(totalItems, "пункт", "пункта", "пунктов")} в чек-листах
              </span>
              <span>
                {formatCount(totalQuestions, "тренировочное задание", "тренировочных задания", "тренировочных заданий")}
              </span>
              <span>
                {formatCount(SUBJECTS.length, "пробный экзамен", "пробных экзамена", "пробных экзаменов")}
              </span>
            </p>
          </div>
        </section>

        {!authLoading && !user && (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
                <SparklesIcon className="h-4 w-4" />
              </span>
              <p className="text-sm leading-relaxed text-foreground/70">
                <span className="font-medium text-foreground">Можно готовиться без регистрации.</span>{" "}
                Войдите, чтобы прогресс по обоим предметам был доступен на телефоне и компьютере.
              </p>
            </div>
            <div className="flex shrink-0 gap-2 pl-11 sm:pl-0">
              <button
                type="button"
                onClick={() => setDialogMode("signin")}
                className={`${secondaryButtonClass} rounded-full px-4 py-2 text-xs`}
              >
                Войти
              </button>
              <button
                type="button"
                onClick={() => setDialogMode("signup")}
                className={`${primaryButtonClass} rounded-full px-4 py-2 text-xs`}
              >
                Регистрация
              </button>
            </div>
          </div>
        )}
        {!authLoading && user && (
          <p className="mt-4 flex items-center gap-2 px-1 text-xs text-foreground/50">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            Вы вошли как {displayName}. Прогресс по всем предметам синхронизируется с профилем.
          </p>
        )}

        <section className="mt-7" aria-label="Предметы">
          <div className="grid gap-4 md:grid-cols-2">
            {SUBJECTS.map((subject) => (
              <SubjectCard key={subject.id} subject={subject} />
            ))}
          </div>
        </section>

        <p className="mt-6 text-center text-xs leading-relaxed text-foreground/45">
          Сейчас доступны обществознание и история. Материалы следующих предметов можно добавлять
          на этой же платформе.
        </p>

        <footer className="mt-10 border-t border-foreground/10 pt-5 text-xs leading-relaxed text-foreground/45">
          <p>
            Тренажёр составлен по кодификаторам, спецификациям и демонстрационным вариантам ОГЭ
            2026 года. Материалы ФИПИ доступны на{" "}
            <a
              href="https://fipi.ru/oge/demoversii-specifikacii-kodifikatory"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-foreground/20 underline-offset-2 transition-colors hover:text-foreground/70"
            >
              официальном сайте
            </a>
            . Сайт не является официальным ресурсом ФИПИ; проверяйте актуальные документы.
          </p>
        </footer>
      </div>

      {dialogMode && (
        <AuthDialog initialMode={dialogMode} onClose={() => setDialogMode(null)} />
      )}
    </PageShell>
  );
}

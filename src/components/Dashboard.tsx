"use client";

import { useState } from "react";
import Link from "next/link";
import AuthDialog, { type AuthMode } from "@/components/AuthDialog";
import { useAuth } from "@/components/AuthProvider";
import PageShell from "@/components/PageShell";
import SubjectTabs from "@/components/SubjectTabs";
import {
  ArrowRightIcon,
  BookIcon,
  CalendarIcon,
  ClockIcon,
  ExamIcon,
  InfoIcon,
  SparklesIcon,
  TargetIcon,
} from "@/components/icons";
import { getSubject } from "@/content/subjects";
import { ISTORIYA_DATES } from "@/content/istoriya/dates";
import type { SubjectId } from "@/content/subject";
import type { ExamVariant } from "@/content/types";
import { useChecklistProgress } from "@/hooks/useChecklistProgress";
import { useTestResults, type TestResult } from "@/hooks/useTestResults";
import { ACCENTS } from "@/lib/accents";
import { gradeForPoints } from "@/lib/exam";
import { formatCount, formatDate } from "@/lib/format";
import {
  getAllSectionStats,
  getContinueTarget,
  getOverallChecklistStats,
  sectionHrefFor,
} from "@/lib/progress";
import { cardClass, primaryButtonClass, secondaryButtonClass } from "@/lib/styles";

function resultScoreLabel(result: TestResult, exam: ExamVariant): string {
  if (result.kind === "exam") {
    const points = result.points ?? 0;
    const max = result.maxPoints ?? exam.maxPoints;
    // Оценку пересчитываем по актуальной шкале, а не берём из сохранённого снимка:
    // так старые результаты остаются корректными, если шкала уточняется.
    const selfAssessed = result.details?.selfAssessed === true;
    const grade = selfAssessed ? gradeForPoints(exam, points) : null;
    return `${points} из ${max} баллов${grade ? ` · оценка ${grade}` : " · часть 2 не проверена"}`;
  }
  return `${result.correct} из ${result.total}`;
}

export default function Dashboard({ subjectId }: { subjectId: SubjectId }) {
  const subject = getSubject(subjectId);
  const base = subject.basePath;
  const { user, loading: authLoading, displayName } = useAuth();
  const { marks, loaded: marksLoaded } = useChecklistProgress(subjectId);
  const { results, loaded: resultsLoaded } = useTestResults(subjectId);
  const [dialogMode, setDialogMode] = useState<AuthMode | null>(null);

  const sectionStats = getAllSectionStats(subject, marks);
  const overall = getOverallChecklistStats(subject, marks);
  const continueTarget = getContinueTarget(subject, marks);

  const totalQuestions = subject.questions.length;
  const practiceResults = results.filter((result) => result.kind === "practice");
  const examResults = results.filter((result) => result.kind === "exam");
  const latestPractice = practiceResults.find((result) => result.scope !== "dates");
  const latestDates = practiceResults.find((result) => result.scope === "dates");
  const latestExam = examResults[0];
  const bestExamPoints = examResults.reduce(
    (best, result) => Math.max(best, result.points ?? 0),
    0,
  );

  const totalItems = overall.total;
  const solidPercent = totalItems > 0 ? (overall.solid / totalItems) * 100 : 0;
  const softPercent = totalItems > 0 ? (overall.soft / totalItems) * 100 : 0;
  const unknownPercent = totalItems > 0 ? (overall.unknown / totalItems) * 100 : 0;

  return (
    <PageShell active="overview" subjectId={subjectId}>
      <SubjectTabs current={subjectId} className="mb-4" />

      {/* ===================== Обложка ===================== */}
      <section className="relative overflow-hidden rounded-3xl border border-foreground/10 bg-background/80 p-6 shadow-xl shadow-foreground/[0.04] backdrop-blur sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl"
        />

        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_0.9fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-700 dark:text-violet-300">
              <SparklesIcon className="h-3.5 w-3.5" />
              {subject.exam} · {subject.year} · {subject.grade}
            </span>
            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {subject.title} к ОГЭ — по шагам
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-foreground/65 sm:text-base">
              {subject.description}
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <Link
                href={continueTarget.href}
                className={`${primaryButtonClass} whitespace-nowrap rounded-full px-5 py-3`}
              >
                Продолжить подготовку
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href={`${base}/ekzamen/`}
                className={`${secondaryButtonClass} rounded-full px-5 py-3`}
              >
                <ExamIcon className="h-4 w-4" />
                Пробный экзамен
              </Link>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-foreground/50">
              {continueTarget.eyebrow}: {continueTarget.title}
            </p>
          </div>

          <div className="rounded-2xl border border-foreground/10 bg-background/75 p-5 shadow-sm backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-foreground/45">
                  Готовность по чек-листу
                </p>
                <p className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold tabular-nums tracking-tight">
                    {overall.solid}
                  </span>
                  <span className="text-sm text-foreground/50">из {overall.total} пунктов</span>
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
                <BookIcon className="h-5 w-5" />
              </span>
            </div>

            <div
              className={`mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-foreground/10 ${
                marksLoaded ? "" : "opacity-50"
              }`}
              role="img"
              aria-label={`Знаю твёрдо ${overall.solid}, знаю, но не твёрдо ${overall.soft}, не знаю ${overall.unknown}, без отметки ${overall.unmarked} из ${overall.total}`}
            >
              <span className="h-full bg-emerald-500 transition-all" style={{ width: `${solidPercent}%` }} />
              <span className="h-full bg-amber-400 transition-all" style={{ width: `${softPercent}%` }} />
              <span className="h-full bg-rose-400 transition-all" style={{ width: `${unknownPercent}%` }} />
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-emerald-500/[0.08] px-2.5 py-2">
                <dt className="text-foreground/50">Твёрдо</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {overall.solid}
                </dd>
              </div>
              <div className="rounded-xl bg-amber-500/[0.09] px-2.5 py-2">
                <dt className="text-foreground/50">Не твёрдо</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                  {overall.soft}
                </dd>
              </div>
              <div className="rounded-xl bg-rose-500/[0.08] px-2.5 py-2">
                <dt className="text-foreground/50">Не знаю</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-rose-700 dark:text-rose-300">
                  {overall.unknown}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-foreground/50">
              Без отметки: {overall.unmarked} · отмечено: {overall.marked}
            </p>
          </div>
        </div>
      </section>

      {/* ===================== Синхронизация прогресса ===================== */}
      {!authLoading && !user && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
              <SparklesIcon className="h-4 w-4" />
            </span>
            <p className="text-sm leading-relaxed text-foreground/70">
              <span className="font-medium text-foreground">Можно готовиться без регистрации.</span>{" "}
              Прогресс пока хранится только в этом браузере. Войдите, чтобы открыть его на
              телефоне и компьютере.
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
          Прогресс синхронизируется с профилем {displayName}. Отмечайте темы и проходите
          тренировки с любого устройства.
        </p>
      )}

      {/* ===================== Быстрый старт ===================== */}
      <section className="mt-8" aria-labelledby="quick-start-title">
        <h2 id="quick-start-title" className="text-xl font-semibold tracking-tight">
          С чего продолжить
        </h2>
        <div
          className={`mt-4 grid gap-3 ${
            subjectId === "istoriya" ? "md:grid-cols-2" : "md:grid-cols-3"
          }`}
        >
          <Link
            href={`${base}/trenirovka/`}
            className={`group flex flex-col p-5 transition-colors hover:border-indigo-500/35 hover:bg-indigo-500/[0.04] ${cardClass}`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
              <TargetIcon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-semibold">Тренировка по темам</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground/60">
              Короткие тесты по каждому разделу с мгновенной проверкой и разбором. Всего{" "}
              {formatCount(totalQuestions, "задание", "задания", "заданий")}.
            </p>
            <p className="mt-3 text-xs text-foreground/50">
              {resultsLoaded && latestPractice
                ? `Последний результат: ${latestPractice.correct} из ${latestPractice.total} · ${latestPractice.title}`
                : "Выберите раздел или смешанную тренировку"}
            </p>
            <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-indigo-600 transition-transform group-hover:translate-x-0.5 dark:text-indigo-300">
              Перейти к тренировке <ArrowRightIcon className="h-4 w-4" />
            </span>
          </Link>

          {subjectId === "istoriya" && (
            <Link
              href={`${base}/daty/`}
              className={`group flex flex-col p-5 transition-colors hover:border-rose-500/35 hover:bg-rose-500/[0.04] ${cardClass}`}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-300">
                <CalendarIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold">Тренировка по датам</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground/60">
                Отдельный тренажёр по хронологии: событие → дата, дата → событие или
                смешанный режим.
              </p>
              <p className="mt-3 text-xs text-foreground/50">
                {resultsLoaded && latestDates
                  ? `Последний результат: ${latestDates.correct} из ${latestDates.total} · ${latestDates.title}`
                  : `${formatCount(ISTORIYA_DATES.length, "дата", "даты", "дат")} из всех разделов курса`}
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-rose-600 transition-transform group-hover:translate-x-0.5 dark:text-rose-300">
                Начать тренировку по датам <ArrowRightIcon className="h-4 w-4" />
              </span>
            </Link>
          )}

          <Link
            href={`${base}/ekzamen/`}
            className={`group flex flex-col p-5 transition-colors hover:border-violet-500/35 hover:bg-violet-500/[0.04] ${cardClass}`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
              <ExamIcon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-semibold">Пробный экзамен</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground/60">
              {subject.examInfo.tasksTotal} задания, {subject.examInfo.minutes} минут,{" "}
              {subject.examInfo.maxPoints} первичных баллов. Часть 1 проверяется автоматически,
              часть 2 — по критериям ФИПИ.
            </p>
            <p className="mt-3 text-xs text-foreground/50">
              {resultsLoaded && latestExam
                ? `Последний: ${latestExam.points ?? 0} из ${latestExam.maxPoints ?? subject.examInfo.maxPoints} · лучший: ${bestExamPoints}`
                : "Полный вариант по структуре демоверсии 2026"}
            </p>
            <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-violet-600 transition-transform group-hover:translate-x-0.5 dark:text-violet-300">
              Начать экзамен <ArrowRightIcon className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href={`${base}/o-ekzamene/`}
            className={`group flex flex-col p-5 transition-colors hover:border-sky-500/35 hover:bg-sky-500/[0.04] ${cardClass}`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-300">
              <InfoIcon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-semibold">Как устроен экзамен</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground/60">
              Структура КИМ 2026, типы заданий, первичные баллы, шкала оценок и советы, как
              распределить время.
            </p>
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/50">
              <span className="inline-flex items-center gap-1">
                <ClockIcon className="h-3.5 w-3.5" /> {subject.examInfo.minutes} минут
              </span>
              <span>{subject.examInfo.tasksTotal} задания</span>
              <span>{subject.examInfo.maxPoints} баллов</span>
            </p>
            <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-sky-600 transition-transform group-hover:translate-x-0.5 dark:text-sky-300">
              Смотреть структуру <ArrowRightIcon className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* ===================== Темы по кодификатору ===================== */}
      <section className="mt-10" aria-labelledby="topics-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="topics-title" className="text-xl font-semibold tracking-tight">
              Темы по кодификатору ФИПИ
            </h2>
            <p className="mt-1 text-sm text-foreground/55">
              {subject.sections.length} разделов · {overall.total} пунктов. В каждом — что нужно
              знать, ключевые термины и отметка уверенности.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {sectionStats.map(({ section, counts }) => {
            const accent = ACCENTS[section.accent];
            const total = counts.total;
            const solidW = total > 0 ? (counts.solid / total) * 100 : 0;
            const softW = total > 0 ? (counts.soft / total) * 100 : 0;
            const unknownW = total > 0 ? (counts.unknown / total) * 100 : 0;
            return (
              <Link
                key={section.slug}
                href={sectionHrefFor(subject, section.slug)}
                className={`group flex flex-col rounded-2xl border border-foreground/10 bg-background/70 p-5 transition-colors hover:bg-foreground/[0.025] ${accent.hoverBorder}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold tabular-nums ${accent.icon}`}
                  >
                    {String(section.code).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-semibold leading-snug tracking-tight">
                      {section.title}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-foreground/50">
                      {section.examTasks} · {formatCount(counts.total, "пункт", "пункта", "пунктов")}
                    </p>
                  </div>
                  <ArrowRightIcon className="mt-1 h-4 w-4 shrink-0 text-foreground/30 transition-all group-hover:translate-x-0.5 group-hover:text-foreground/60" />
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-foreground/55">Знаю твёрдо</span>
                    <span className="font-medium tabular-nums text-foreground/70">
                      {counts.solid} из {counts.total}
                    </span>
                  </div>
                  <div
                    className={`mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-foreground/10 ${
                      marksLoaded ? "" : "opacity-50"
                    }`}
                    role="img"
                    aria-label={`Твёрдо ${counts.solid}, не твёрдо ${counts.soft}, не знаю ${counts.unknown}, без отметки ${counts.unmarked} из ${counts.total}`}
                  >
                    <span className={`h-full transition-all ${accent.bar}`} style={{ width: `${solidW}%` }} />
                    <span className="h-full bg-amber-400 transition-all" style={{ width: `${softW}%` }} />
                    <span className="h-full bg-rose-400 transition-all" style={{ width: `${unknownW}%` }} />
                  </div>
                  <p className="mt-1.5 text-[11px] tabular-nums text-foreground/45">
                    Не твёрдо: {counts.soft} · не знаю: {counts.unknown} · без отметки:{" "}
                    {counts.unmarked}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ===================== Последние результаты ===================== */}
      {results.length > 0 && (
        <section className="mt-10" aria-labelledby="results-title">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="results-title" className="text-xl font-semibold tracking-tight">
              Последние результаты
            </h2>
            <span className="text-xs text-foreground/45">
              Хранятся {user ? "в профиле" : "в этом браузере"}
            </span>
          </div>
          <ul className="mt-4 flex flex-col gap-2">
            {results.slice(0, 5).map((result) => {
              const isExam = result.kind === "exam";
              return (
                <li
                  key={result.id}
                  className="flex items-center gap-3 rounded-2xl border border-foreground/10 bg-background/70 px-4 py-3"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isExam
                        ? "bg-violet-500/12 text-violet-600 dark:text-violet-300"
                        : "bg-indigo-500/12 text-indigo-600 dark:text-indigo-300"
                    }`}
                  >
                    {isExam ? <ExamIcon className="h-4 w-4" /> : <TargetIcon className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{result.title}</p>
                    <p className="mt-0.5 text-xs text-foreground/50">
                      {isExam ? "Пробный экзамен" : "Тренировка"} · {formatDate(result.createdAt)}
                    </p>
                  </div>
                  <span className="shrink-0 text-right text-xs font-medium tabular-nums text-foreground/70 sm:text-sm">
                    {resultScoreLabel(result, subject.mainExam)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* ===================== Подвал ===================== */}
      <footer className="mt-12 border-t border-foreground/10 pt-5 text-xs leading-relaxed text-foreground/45">
        <p>
          Тренажёр по предмету «{subject.title}» составлен по кодификатору, спецификации и
          демонстрационному варианту ОГЭ 2026 года. Материалы ФИПИ доступны на{" "}
          <a
            href={subject.examInfo.fipiUrl}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-foreground/20 underline-offset-2 transition-colors hover:text-foreground/70"
          >
            официальном сайте
          </a>
          . Сайт не является официальным ресурсом ФИПИ; проверяйте актуальные документы.
          {subjectId === "istoriya" && (
            <>
              {" "}
              Задания 8–14, опирающиеся в демоверсии на карту, схему и изображения, в пробном
              варианте даны в текстовой формулировке.
            </>
          )}
        </p>
      </footer>

      {dialogMode && (
        <AuthDialog initialMode={dialogMode} onClose={() => setDialogMode(null)} />
      )}
    </PageShell>
  );
}

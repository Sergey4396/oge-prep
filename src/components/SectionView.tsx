"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ExamIcon,
  LightbulbIcon,
  TargetIcon,
} from "@/components/icons";
import { getSubject } from "@/content/subjects";
import type { SubjectId } from "@/content/subject";
import type { OgeItem } from "@/content/types";
import { useChecklistProgress } from "@/hooks/useChecklistProgress";
import { ACCENTS } from "@/lib/accents";
import { CONFIDENCE_LABELS, countMarks, type Confidence } from "@/lib/checklist";
import { primaryButtonClass, secondaryButtonClass } from "@/lib/styles";
import { itemAnchor, sectionHrefFor } from "@/lib/progress";

const MARK_CHOICES: Array<{
  value: Confidence;
  label: string;
  shortLabel: string;
  activeClass: string;
}> = [
  {
    value: 3,
    label: "Знаю твёрдо",
    shortLabel: "Твёрдо",
    activeClass: "border-transparent bg-emerald-600 text-white shadow-sm",
  },
  {
    value: 2,
    label: "Знаю, но не твёрдо",
    shortLabel: "Не твёрдо",
    activeClass: "border-transparent bg-amber-500 text-white shadow-sm",
  },
  {
    value: 1,
    label: "Не знаю",
    shortLabel: "Не знаю",
    activeClass: "border-transparent bg-rose-500 text-white shadow-sm",
  },
];

function ItemMarkButton({
  item,
  value,
  current,
  onPick,
}: {
  item: OgeItem;
  value: Confidence;
  current: Confidence | undefined;
  onPick: (value: Confidence | null) => void;
}) {
  const choice = MARK_CHOICES.find((candidate) => candidate.value === value)!;
  const active = current === value;
  return (
    <button
      type="button"
      onClick={() => onPick(active ? null : value)}
      aria-pressed={active}
      title={
        active
          ? `Снять отметку «${choice.label}»`
          : `Отметить пункт ${item.id}: ${choice.label}`
      }
      className={`inline-flex min-h-9 items-center justify-center rounded-full border px-2.5 py-1.5 text-center text-[11px] font-medium leading-tight transition-colors sm:text-xs ${
        active
          ? choice.activeClass
          : "border-foreground/12 bg-transparent text-foreground/60 hover:border-foreground/25 hover:bg-foreground/[0.04] hover:text-foreground"
      }`}
    >
      <span className="sm:hidden">{choice.shortLabel}</span>
      <span className="hidden sm:inline">{choice.label}</span>
    </button>
  );
}

function SectionItemCard({
  item,
  accent,
  open,
  mark,
  onToggle,
  onMark,
}: {
  item: OgeItem;
  accent: (typeof ACCENTS)[keyof typeof ACCENTS];
  open: boolean;
  mark: Confidence | undefined;
  onToggle: () => void;
  onMark: (value: Confidence | null) => void;
}) {
  const anchor = itemAnchor(item.id);
  const detailsId = `${anchor}-details`;

  return (
    <article
      id={anchor}
      className={`scroll-mt-24 overflow-hidden rounded-2xl border bg-background/75 transition-colors ${
        open
          ? "border-indigo-500/30 shadow-lg shadow-indigo-500/[0.04]"
          : "border-foreground/10 hover:border-foreground/20"
      }`}
    >
      <div className="p-4 sm:p-5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={detailsId}
          className="group flex w-full items-start gap-3 text-left outline-none"
        >
          <span
            className={`mt-0.5 flex h-8 w-11 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${accent.icon}`}
          >
            {item.id}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold leading-snug tracking-tight transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
              {item.title}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-foreground/45">
              <span
                className={
                  mark === 3
                    ? "font-medium text-emerald-700 dark:text-emerald-300"
                    : mark === 2
                      ? "font-medium text-amber-700 dark:text-amber-300"
                      : mark === 1
                        ? "font-medium text-rose-600 dark:text-rose-300"
                        : ""
                }
              >
                {mark ? CONFIDENCE_LABELS[mark] : "Без отметки"}
              </span>
              <span aria-hidden="true">·</span>
              <span>{open ? "Свернуть теорию" : "Показать теорию"}</span>
            </span>
          </span>
          <ChevronDownIcon
            className={`mt-1 h-4 w-4 shrink-0 text-foreground/35 transition-transform duration-200 ${
              open ? "rotate-180 text-indigo-500" : ""
            }`}
          />
        </button>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 sm:pl-[56px]">
          <span className="hidden text-[11px] text-foreground/45 sm:inline">Уверенность:</span>
          <div className="grid w-full grid-cols-3 gap-1.5 sm:inline-flex sm:w-auto sm:flex-wrap">
            {MARK_CHOICES.map((choice) => (
              <ItemMarkButton
                key={choice.value}
                item={item}
                value={choice.value}
                current={mark}
                onPick={onMark}
              />
            ))}
          </div>
          {mark !== undefined && (
            <button
              type="button"
              onClick={() => onMark(null)}
              className="text-[11px] text-foreground/40 underline-offset-2 transition-colors hover:text-foreground/70 hover:underline"
            >
              сбросить
            </button>
          )}
        </div>
      </div>

      {open && (
        <div
          id={detailsId}
          className="border-t border-foreground/10 bg-foreground/[0.015] px-4 pb-5 pt-4 sm:px-5 sm:pl-[76px]"
        >
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-foreground/45">
            Коротко о главном
          </h4>
          <ul className="mt-2.5 flex flex-col gap-2.5">
            {item.summary.map((line, index) => (
              <li key={index} className="flex gap-2.5 text-sm leading-relaxed text-foreground/75">
                <CheckIcon className={`mt-0.5 h-4 w-4 shrink-0 ${accent.text}`} />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          {item.terms && item.terms.length > 0 && (
            <>
              <h4 className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-foreground/45">
                Ключевые термины
              </h4>
              <dl className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {item.terms.map((entry) => (
                  <div
                    key={entry.term}
                    className="rounded-xl border border-foreground/8 bg-background/70 px-3.5 py-3"
                  >
                    <dt className="text-[13px] font-semibold tracking-tight">{entry.term}</dt>
                    <dd className="mt-1 text-[12.5px] leading-relaxed text-foreground/60">
                      {entry.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          )}

          {item.hint && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-500/[0.08] px-3.5 py-2.5 text-xs leading-relaxed text-foreground/65">
              <LightbulbIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
              <span>
                <span className="font-medium text-foreground/80">Где в экзамене: </span>
                {item.hint}
              </span>
            </p>
          )}
        </div>
      )}
    </article>
  );
}

export default function SectionView({
  subjectId,
  slug,
}: {
  subjectId: SubjectId;
  slug: string;
}) {
  const subject = getSubject(subjectId);
  const section = subject.sections.find((item) => item.slug === slug);
  const { marks, loaded, setConfidence } = useChecklistProgress(subjectId);
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());

  // При открытии страницы (в том числе по ссылке из тренировки) разворачиваем пункт из якоря.
  useEffect(() => {
    const currentSection = getSubject(subjectId).sections.find((item) => item.slug === slug);
    if (!currentSection) {
      return;
    }
    const applyHash = () => {
      const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
      if (!hash) {
        return;
      }
      const item = currentSection.items.find((candidate) => itemAnchor(candidate.id) === hash);
      if (!item) {
        return;
      }
      setOpenIds((previous) => {
        if (previous.has(item.id)) {
          return previous;
        }
        const next = new Set(previous);
        next.add(item.id);
        return next;
      });
      window.setTimeout(() => {
        const element = document.getElementById(hash);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 80);
    };
    const timer = window.setTimeout(applyHash, 0);
    window.addEventListener("hashchange", applyHash);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", applyHash);
    };
  }, [subjectId, slug]);

  const counts = countMarks(
    marks,
    section ? section.items.map((item) => item.id) : [],
  );

  if (!section) {
    return null;
  }

  const accent = ACCENTS[section.accent];
  const sectionIndex = subject.sections.findIndex((item) => item.slug === section.slug);
  const prevSection = subject.sections[sectionIndex - 1];
  const nextSection = subject.sections[sectionIndex + 1];
  const allOpen = openIds.size === section.items.length;
  const total = counts.total;
  const solidW = total > 0 ? (counts.solid / total) * 100 : 0;
  const softW = total > 0 ? (counts.soft / total) * 100 : 0;
  const unknownW = total > 0 ? (counts.unknown / total) * 100 : 0;

  const toggleItem = (itemId: string) => {
    setOpenIds((previous) => {
      const next = new Set(previous);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (allOpen) {
      setOpenIds(new Set());
    } else {
      setOpenIds(new Set(section.items.map((item) => item.id)));
    }
  };

  return (
    <PageShell active="overview" subjectId={subjectId}>
      <div className="oge-rise">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`${subject.basePath}/`}
            className="inline-flex items-center gap-2 text-sm text-foreground/60 transition-colors hover:text-foreground"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Все темы
          </Link>
          <span className="text-xs text-foreground/45">
            Раздел {sectionIndex + 1} из {subject.sections.length}
          </span>
        </div>

        {/* ===================== Шапка раздела ===================== */}
        <section className="relative mt-5 overflow-hidden rounded-3xl border border-foreground/10 bg-background/80 p-6 shadow-xl shadow-foreground/[0.04] backdrop-blur sm:p-7">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl ${accent.glow}`}
          />
          <div className="relative z-10">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${accent.badge}`}
            >
              Раздел {section.code} кодификатора
            </span>
            <h1 className="mt-4 max-w-3xl text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              {section.title}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-foreground/65 sm:text-[15px]">
              {section.description}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-foreground/55">
              <span className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${accent.bar}`} aria-hidden="true" />
                {section.examTasks}
              </span>
              <span>{section.items.length} пунктов чек-листа</span>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <Link
                href={`${subject.basePath}/trenirovka/?section=${section.slug}`}
                className={`${primaryButtonClass} rounded-full px-5`}
              >
                <TargetIcon className="h-4 w-4" />
                Тренировка по разделу
              </Link>
              <Link
                href={`${subject.basePath}/ekzamen/`}
                className={`${secondaryButtonClass} rounded-full px-5`}
              >
                <ExamIcon className="h-4 w-4" />
                Пробный экзамен
              </Link>
            </div>
          </div>
        </section>

        {/* ===================== Прогресс раздела ===================== */}
        <section className="mt-4 rounded-2xl border border-foreground/10 bg-background/75 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-sm font-semibold">
              Отмечено: {counts.marked} из {counts.total} пунктов
            </h2>
            <span className="text-xs text-foreground/55">
              Твёрдо: {counts.solid} · Не твёрдо: {counts.soft} · Не знаю: {counts.unknown} · Без
              отметки: {counts.unmarked}
            </span>
          </div>
          <div
            className={`mt-3 flex h-2 w-full overflow-hidden rounded-full bg-foreground/10 ${
              loaded ? "" : "opacity-50"
            }`}
            role="img"
            aria-label={`Знаю твёрдо ${counts.solid}, знаю, но не твёрдо ${counts.soft}, не знаю ${counts.unknown}, без отметки ${counts.unmarked} из ${counts.total}`}
          >
            <span className={`h-full transition-all ${accent.bar}`} style={{ width: `${solidW}%` }} />
            <span className="h-full bg-amber-400 transition-all" style={{ width: `${softW}%` }} />
            <span className="h-full bg-rose-400 transition-all" style={{ width: `${unknownW}%` }} />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-foreground/50">
            Как работать с чек-листом: разберите теорию пункта, затем честно отметьте
            уверенность. «Знаю твёрдо» — можете объяснить тему и ответить на вопрос без
            подсказки. Вернуться к отметке можно в любой момент.
          </p>
        </section>

        {/* ===================== Список пунктов ===================== */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Чек-лист темы</h2>
            <p className="mt-0.5 text-xs text-foreground/50">
              Нажмите на пункт, чтобы раскрыть теорию и термины.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleAll}
            className="rounded-full border border-foreground/15 px-3.5 py-1.5 text-xs font-medium text-foreground/65 transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            {allOpen ? "Свернуть всё" : "Развернуть всё"}
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-2.5">
          {section.items.map((item) => (
            <SectionItemCard
              key={item.id}
              item={item}
              accent={accent}
              open={openIds.has(item.id)}
              mark={marks[item.id]}
              onToggle={() => toggleItem(item.id)}
              onMark={(value) => setConfidence(item.id, value)}
            />
          ))}
        </div>

        {/* ===================== Соседние разделы ===================== */}
        <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Соседние разделы">
          {prevSection ? (
            <Link
              href={sectionHrefFor(subject, prevSection.slug)}
              className="group flex items-center gap-3 rounded-2xl border border-foreground/10 bg-background/70 p-4 transition-colors hover:border-foreground/25 hover:bg-foreground/[0.025]"
            >
              <ArrowLeftIcon className="h-4 w-4 shrink-0 text-foreground/40 transition-transform group-hover:-translate-x-0.5" />
              <span className="min-w-0">
                <span className="block text-[11px] text-foreground/45">Предыдущий раздел</span>
                <span className="mt-0.5 block truncate text-sm font-medium">
                  {prevSection.code}. {prevSection.shortTitle}
                </span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {nextSection && (
            <Link
              href={sectionHrefFor(subject, nextSection.slug)}
              className="group flex items-center justify-end gap-3 rounded-2xl border border-foreground/10 bg-background/70 p-4 text-right transition-colors hover:border-foreground/25 hover:bg-foreground/[0.025]"
            >
              <span className="min-w-0">
                <span className="block text-[11px] text-foreground/45">Следующий раздел</span>
                <span className="mt-0.5 block truncate text-sm font-medium">
                  {nextSection.code}. {nextSection.shortTitle}
                </span>
              </span>
              <ArrowRightIcon className="h-4 w-4 shrink-0 text-foreground/40 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </nav>

        <p className="mt-8 text-center text-xs text-foreground/40">
          Пунктов в разделе: {section.items.length}. Материал соответствует кодификатору ОГЭ {subject.year}.
        </p>
      </div>
    </PageShell>
  );
}

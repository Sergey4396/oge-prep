import { OBSHCHESTVO_SECTIONS, getAllItemIds } from "@/content/obschestvo";
import { countMarks, CONFIDENCE_LABELS, type ChecklistCounts, type ChecklistMarks } from "@/lib/checklist";
import type { OgeSection } from "@/content/types";

export type SectionStats = {
  section: OgeSection;
  counts: ChecklistCounts;
  /** Доля пунктов, отмеченных «знаю твёрдо», в процентах. */
  solidPercent: number;
  /** Доля всех отмеченных пунктов (любая уверенность), в процентах. */
  markedPercent: number;
};

export function getSectionStats(section: OgeSection, marks: ChecklistMarks): SectionStats {
  const counts = countMarks(marks, section.items.map((item) => item.id));
  return {
    section,
    counts,
    solidPercent: counts.total > 0 ? (counts.solid / counts.total) * 100 : 0,
    markedPercent: counts.total > 0 ? (counts.marked / counts.total) * 100 : 0,
  };
}

export function getAllSectionStats(marks: ChecklistMarks): SectionStats[] {
  return OBSHCHESTVO_SECTIONS.map((section) => getSectionStats(section, marks));
}

export function getOverallChecklistStats(marks: ChecklistMarks): ChecklistCounts {
  return countMarks(marks, getAllItemIds());
}

export function itemAnchor(itemId: string): string {
  return `item-${itemId.replace(/\./g, "-")}`;
}

export function sectionHref(slug: string): string {
  return `/obshchestvo/tema/${slug}/`;
}

export function itemHref(slug: string, itemId: string): string {
  return `${sectionHref(slug)}#${itemAnchor(itemId)}`;
}

export type ContinueTarget = {
  href: string;
  eyebrow: string;
  title: string;
  subtitle: string;
};

/**
 * Что предложить открыть дальше: первый пункт чек-листа, который ещё не отмечен
 * «знаю твёрдо» (сначала неотмеченные и «не знаю», потом «знаю, но не твёрдо»),
 * а если всё в твёрдой отметке — пробный экзамен.
 */
export function getContinueTarget(marks: ChecklistMarks): ContinueTarget {
  const priority = (value: unknown): number => {
    if (value === undefined) return 1;
    if (value === 1) return 1;
    if (value === 2) return 2;
    return 99;
  };

  let best: { section: OgeSection; item: OgeSection["items"][number]; score: number } | null = null;
  for (const section of OBSHCHESTVO_SECTIONS) {
    for (const item of section.items) {
      const score = priority(marks[item.id]);
      if (score < 99 && (best === null || score < best.score)) {
        best = { section, item, score };
        if (score === 1) {
          break;
        }
      }
    }
    if (best?.score === 1) {
      break;
    }
  }

  if (best) {
    const value = marks[best.item.id];
    const status =
      value === undefined
        ? "Тема ещё не отмечена в чек-листе"
        : value === 2
          ? "Отмечено: знаю, но не твёрдо"
          : `Отмечено: ${CONFIDENCE_LABELS[value].toLowerCase()}`;
    return {
      href: itemHref(best.section.slug, best.item.id),
      eyebrow: `Продолжить подготовку · ${best.section.shortTitle}`,
      title: `${best.item.id} ${best.item.title}`,
      subtitle: status,
    };
  }

  const total = getAllItemIds().length;
  return {
    href: "/obshchestvo/ekzamen/",
    eyebrow: "Все темы в твёрдой отметке",
    title: "Пробный экзамен на 24 задания",
    subtitle: `Чек-лист пройден: ${total} из ${total} пунктов. Проверьте себя на полном варианте ОГЭ.`,
  };
}

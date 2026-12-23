import type { Accent } from "@/content/types";

export type AccentClasses = {
  /** Пилюля с кодом раздела. */
  badge: string;
  /** Иконка/номер раздела на цветном фоне. */
  icon: string;
  /** Заливка полосы прогресса. */
  bar: string;
  /** Заливка мягкого фона (кружки, подсветка). */
  soft: string;
  /** Текст акцентного цвета. */
  text: string;
  /** Рамка карточки при наведении. */
  hoverBorder: string;
  /** Цветной размытый блик на фоне. */
  glow: string;
};

export const ACCENTS: Record<Accent, AccentClasses> = {
  sky: {
    badge: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    icon: "bg-sky-500/12 text-sky-600 dark:text-sky-300",
    bar: "bg-sky-500",
    soft: "bg-sky-500/10",
    text: "text-sky-600 dark:text-sky-300",
    hoverBorder: "hover:border-sky-500/35",
    glow: "bg-sky-500/15",
  },
  indigo: {
    badge: "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
    icon: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-300",
    bar: "bg-indigo-500",
    soft: "bg-indigo-500/10",
    text: "text-indigo-600 dark:text-indigo-300",
    hoverBorder: "hover:border-indigo-500/35",
    glow: "bg-indigo-500/15",
  },
  fuchsia: {
    badge: "border-fuchsia-500/25 bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300",
    icon: "bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-300",
    bar: "bg-fuchsia-500",
    soft: "bg-fuchsia-500/10",
    text: "text-fuchsia-600 dark:text-fuchsia-300",
    hoverBorder: "hover:border-fuchsia-500/35",
    glow: "bg-fuchsia-500/15",
  },
  emerald: {
    badge: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    icon: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300",
    bar: "bg-emerald-500",
    soft: "bg-emerald-500/10",
    text: "text-emerald-600 dark:text-emerald-300",
    hoverBorder: "hover:border-emerald-500/35",
    glow: "bg-emerald-500/15",
  },
  amber: {
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    icon: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
    bar: "bg-amber-500",
    soft: "bg-amber-500/10",
    text: "text-amber-600 dark:text-amber-300",
    hoverBorder: "hover:border-amber-500/40",
    glow: "bg-amber-500/15",
  },
  blue: {
    badge: "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300",
    icon: "bg-blue-500/12 text-blue-600 dark:text-blue-300",
    bar: "bg-blue-500",
    soft: "bg-blue-500/10",
    text: "text-blue-600 dark:text-blue-300",
    hoverBorder: "hover:border-blue-500/35",
    glow: "bg-blue-500/15",
  },
  rose: {
    badge: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    icon: "bg-rose-500/12 text-rose-600 dark:text-rose-300",
    bar: "bg-rose-500",
    soft: "bg-rose-500/10",
    text: "text-rose-600 dark:text-rose-300",
    hoverBorder: "hover:border-rose-500/35",
    glow: "bg-rose-500/15",
  },
  violet: {
    badge: "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
    icon: "bg-violet-500/12 text-violet-600 dark:text-violet-300",
    bar: "bg-violet-500",
    soft: "bg-violet-500/10",
    text: "text-violet-600 dark:text-violet-300",
    hoverBorder: "hover:border-violet-500/35",
    glow: "bg-violet-500/15",
  },
};

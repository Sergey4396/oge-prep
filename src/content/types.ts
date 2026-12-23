// Общие типы контента ОГЭ. Сейчас предмет один — обществознание,
// но структура готова к добавлению других предметов (история, русский язык и т. д.).

export type Accent =
  | "sky"
  | "indigo"
  | "fuchsia"
  | "emerald"
  | "amber"
  | "blue"
  | "rose"
  | "violet";

export type Term = {
  term: string;
  definition: string;
};

/** Один пункт чек-листа = один элемент содержания из кодификатора ФИПИ. */
export type OgeItem = {
  /** Код элемента содержания из кодификатора, например «1.1» или «4.13». */
  id: string;
  /** Название темы для чек-листа. */
  title: string;
  /** Коротко: что нужно знать и уметь. */
  summary: string[];
  /** Ключевые термины темы. */
  terms?: Term[];
  /** Подсказка: где это встречается на экзамене. */
  hint?: string;
};

export type OgeSection = {
  slug: string;
  /** Номер раздела кодификатора: 1–8. */
  code: number;
  /** Полное название раздела. */
  title: string;
  /** Короткое название для плашек и навигации. */
  shortTitle: string;
  description: string;
  accent: Accent;
  /** Какие задания КИМ обычно проверяют этот раздел. */
  examTasks: string;
  items: OgeItem[];
};

/** Вопрос для тренировки (один вариант ответа). */
export type PracticeQuestion = {
  id: string;
  /** slug раздела чек-листа. */
  section: string;
  /** Код пункта чек-листа, к которому отсылает разбор. */
  itemId: string;
  prompt: string;
  options: string[];
  /** Индекс правильного варианта. */
  correct: number;
  explanation: string;
};

export type ExamChoiceTask = {
  number: number;
  type: "choice";
  section: string;
  itemId?: string;
  points: number;
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
};

export type ExamMatchingTask = {
  number: number;
  type: "matching";
  section: string;
  itemId?: string;
  points: number;
  /** Максимум баллов при одной ошибке (задание 15 — 1 балл). */
  partialPoints?: number;
  prompt: string;
  leftTitle: string;
  rightTitle: string;
  /** Элементы левого столбца в порядке А, Б, В, Г, Д. */
  left: string[];
  /** Элементы правого столбца в порядке 1, 2, 3… */
  right: string[];
  /** Правильный номер (1-based) для каждого элемента left. */
  correct: number[];
  explanation: string;
};

export type ExamCompareTask = {
  number: number;
  type: "compare";
  section: string;
  itemId?: string;
  points: number;
  prompt: string;
  intro?: string;
  /** Черты под номерами 1..N, которые нужно разнести на сходства и различия. */
  features: string[];
  /** Номера черт сходства (1-based). */
  same: number[];
  /** Номера черт различия (1-based). */
  diff: number[];
  explanation: string;
};

export type ExamFillTask = {
  number: number;
  type: "fill";
  section: string;
  itemId?: string;
  points: number;
  prompt: string;
  table?: { header: string[]; rows: string[][] };
  accepted: string[];
  explanation: string;
};

export type ExamCriteriaLevel = {
  points: number;
  text: string;
};

export type ExamExtendedTask = {
  number: number;
  type: "extended";
  section: string;
  itemId?: string;
  points: number;
  prompt: string;
  /** Таблица к условию (например, результаты опроса в задании 12). */
  table?: { header: string[]; rows: string[][] };
  /** Эталонный ответ и указания по оцениванию. */
  reference: string[];
  /** Критерии: от максимального балла к нулю. */
  criteria: ExamCriteriaLevel[];
  /** Показывать ли текст для чтения (задания 21–24). */
  withReadingText?: boolean;
};

export type ExamTask =
  | ExamChoiceTask
  | ExamMatchingTask
  | ExamCompareTask
  | ExamFillTask
  | ExamExtendedTask;

export type ReadingText = {
  title: string;
  source: string;
  paragraphs: string[];
};

export type ExamVariant = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  timeMinutes: number;
  maxPoints: number;
  /** Текст для заданий 21–24. */
  readingText?: ReadingText;
  tasks: ExamTask[];
  /** Шкала перевода первичных баллов в оценку (рекомендации Рособрнадзора на 2026 год). */
  scale: Array<{ grade: number; min: number; max: number }>;
};

// Общие типы контента ОГЭ (обществознание, история и будущие предметы).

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

export type ExamTableData = { header: string[]; rows: string[][] };

export type ExamMatchingTask = {
  number: number;
  type: "matching";
  section: string;
  itemId?: string;
  points: number;
  /** Сколько баллов начисляется, если неверна ровно одна позиция. */
  partialPoints?: number;
  prompt: string;
  /** Таблица или данные к условию (например, бюджет или результаты опроса). */
  table?: ExamTableData;
  leftTitle: string;
  rightTitle: string;
  /** Элементы левого столбца (по умолчанию нумеруются А, Б, В, Г, Д, Е). */
  left: string[];
  /** Свои подписи для строк левого столбца (например, «Тезис 1», «Факт 1»). */
  leftLabels?: string[];
  /** Элементы правого столбца в порядке 1, 2, 3… */
  right: string[];
  /** Правильный номер (1-based) для каждого элемента left. */
  correct: number[];
  /** Другие допустимые последовательности ответа (например, 3412 для задания 6 ОГЭ по истории). */
  alternateCorrect?: number[][];
  explanation: string;
};

/** Задание с выбором нескольких правильных ответов (например, два из пяти). */
export type ExamMultiChoiceTask = {
  number: number;
  type: "multi";
  section: string;
  itemId?: string;
  points: number;
  /** Балл при одной ошибке / одном пропуске / одном лишнем выбранном варианте. */
  partialPoints?: number;
  prompt: string;
  table?: ExamTableData;
  options: string[];
  /** Индексы правильных вариантов (с нуля). */
  correct: number[];
  explanation: string;
};

/** Задание на расположение событий в хронологической последовательности. */
export type ExamSequenceTask = {
  number: number;
  type: "sequence";
  section: string;
  itemId?: string;
  points: number;
  prompt: string;
  table?: ExamTableData;
  /** Элементы в том порядке, в каком они пронумерованы в задании. */
  items: string[];
  /** Правильный порядок: номера элементов (1-based) в нужной последовательности. */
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
  table?: ExamTableData;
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
  table?: ExamTableData;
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
  | ExamMultiChoiceTask
  | ExamSequenceTask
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
  /** Общий текст-источник для заданий с флагом withReadingText (например, 21–24 или 18–20). */
  readingText?: ReadingText;
  /** Что внутри варианта — список тезисов на стартовом экране экзамена. */
  notes?: string[];
  tasks: ExamTask[];
  /** Шкала перевода первичных баллов в оценку (рекомендации Рособрнадзора на 2026 год). */
  scale: Array<{ grade: number; min: number; max: number }>;
};

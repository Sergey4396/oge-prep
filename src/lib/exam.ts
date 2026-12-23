import type {
  ExamExtendedTask,
  ExamTask,
  ExamVariant,
} from "@/content/types";
import { normalizeFill } from "@/lib/format";

export type ChoiceAnswer = { type: "choice"; selected: number };
/** Для каждой строки левого столбца — выбранный номер (1-based) правого столбца. */
export type MatchingAnswer = { type: "matching"; values: Array<number | null> };
/** Выбранные индексы вариантов (с нуля). */
export type MultiAnswer = { type: "multi"; selected: number[] };
/** Номера элементов (1-based) в выбранном порядке. */
export type SequenceAnswer = { type: "sequence"; order: number[] };
/** Номер черты → «сходство» или «различие». */
export type CompareAnswer = { type: "compare"; values: Record<number, "same" | "diff"> };
export type FillAnswer = { type: "fill"; value: string };
export type ExtendedAnswer = { type: "extended"; value: string; selfScore?: number };

export type TaskAnswer =
  | ChoiceAnswer
  | MatchingAnswer
  | MultiAnswer
  | SequenceAnswer
  | CompareAnswer
  | FillAnswer
  | ExtendedAnswer;

export type AnswersMap = Record<number, TaskAnswer>;

export type TaskScore = {
  earned: number;
  max: number;
  answered: boolean;
  full: boolean;
};

export function isAutoTask(task: ExamTask): task is Exclude<ExamTask, ExamExtendedTask> {
  return task.type !== "extended";
}

export function isTaskAnswered(task: ExamTask, answer: TaskAnswer | undefined): boolean {
  if (!answer) {
    return false;
  }
  switch (task.type) {
    case "choice":
      return answer.type === "choice" && typeof answer.selected === "number";
    case "matching":
      return (
        answer.type === "matching" &&
        answer.values.length === task.left.length &&
        answer.values.every((value) => typeof value === "number")
      );
    case "multi":
      return answer.type === "multi" && answer.selected.length > 0;
    case "sequence": {
      if (answer.type !== "sequence" || answer.order.length !== task.items.length) {
        return false;
      }
      const unique = new Set(answer.order);
      return (
        unique.size === task.items.length &&
        answer.order.every((value) => value >= 1 && value <= task.items.length)
      );
    }
    case "compare":
      return (
        answer.type === "compare" &&
        task.features.every((_, index) => {
          const value = answer.values[index + 1];
          return value === "same" || value === "diff";
        })
      );
    case "fill":
      return answer.type === "fill" && answer.value.trim().length > 0;
    case "extended":
      return answer.type === "extended" && answer.value.trim().length > 0;
  }
}

export function scoreTask(task: ExamTask, answer: TaskAnswer | undefined): TaskScore {
  const max = task.points;

  if (!answer || !isTaskAnswered(task, answer)) {
    return { earned: 0, max, answered: false, full: false };
  }

  if (task.type === "choice" && answer.type === "choice") {
    const full = answer.selected === task.correct;
    return { earned: full ? max : 0, max, answered: true, full };
  }

  if (task.type === "matching" && answer.type === "matching") {
    const candidates = [task.correct, ...(task.alternateCorrect ?? [])];
    let minMistakes = Infinity;
    for (const candidate of candidates) {
      let mistakes = 0;
      for (let index = 0; index < task.left.length; index += 1) {
        if (answer.values[index] !== candidate[index]) {
          mistakes += 1;
        }
      }
      minMistakes = Math.min(minMistakes, mistakes);
    }
    if (minMistakes === 0) {
      return { earned: max, max, answered: true, full: true };
    }
    if (minMistakes === 1 && task.partialPoints) {
      return { earned: task.partialPoints, max, answered: true, full: false };
    }
    return { earned: 0, max, answered: true, full: false };
  }

  if (task.type === "multi" && answer.type === "multi") {
    const correctSet = new Set(task.correct);
    const selectedSet = new Set(
      answer.selected.filter((index) => index >= 0 && index < task.options.length),
    );
    const full =
      selectedSet.size === correctSet.size &&
      [...correctSet].every((index) => selectedSet.has(index));
    if (full) {
      return { earned: max, max, answered: true, full: true };
    }
    if (!task.partialPoints) {
      return { earned: 0, max, answered: true, full: false };
    }
    // Одна ошибка: один неверный вместо верного, один пропущенный верный
    // или один лишний выбранный наряду со всеми верными.
    const wrongSelected = [...selectedSet].filter((index) => !correctSet.has(index)).length;
    const missingCorrect = [...correctSet].filter((index) => !selectedSet.has(index)).length;
    const oneError =
      (wrongSelected === 1 && missingCorrect <= 1) ||
      (wrongSelected === 0 && missingCorrect === 1);
    return {
      earned: oneError ? task.partialPoints : 0,
      max,
      answered: true,
      full: false,
    };
  }

  if (task.type === "sequence" && answer.type === "sequence") {
    const full = answer.order.join(",") === task.correct.join(",");
    return { earned: full ? max : 0, max, answered: true, full };
  }

  if (task.type === "compare" && answer.type === "compare") {
    const same = [...task.same].sort((a, b) => a - b).join(",");
    const diff = [...task.diff].sort((a, b) => a - b).join(",");
    const userSame: number[] = [];
    const userDiff: number[] = [];
    for (const feature of task.features.map((_, index) => index + 1)) {
      const value = answer.values[feature];
      if (value === "same") {
        userSame.push(feature);
      } else if (value === "diff") {
        userDiff.push(feature);
      }
    }
    const full =
      userSame.sort((a, b) => a - b).join(",") === same &&
      userDiff.sort((a, b) => a - b).join(",") === diff;
    return { earned: full ? max : 0, max, answered: true, full };
  }

  if (task.type === "fill" && answer.type === "fill") {
    const normalized = normalizeFill(answer.value);
    const full = task.accepted.some((accepted) => normalizeFill(accepted) === normalized);
    return { earned: full ? max : 0, max, answered: true, full };
  }

  if (task.type === "extended" && answer.type === "extended") {
    const selfScore =
      typeof answer.selfScore === "number"
        ? Math.min(max, Math.max(0, answer.selfScore))
        : undefined;
    return {
      earned: selfScore ?? 0,
      max,
      answered: true,
      full: selfScore === max,
    };
  }

  return { earned: 0, max, answered: false, full: false };
}

export type SectionExamScore = {
  section: string;
  earned: number;
  max: number;
  autoEarned: number;
  selfEarned: number;
};

export type ExamScoreSummary = {
  autoEarned: number;
  autoMax: number;
  selfEarned: number;
  selfMax: number;
  totalEarned: number;
  totalMax: number;
  /** Все ли развёрнутые задания оценены пользователем. */
  selfAssessed: boolean;
  grade: number | null;
  answeredCount: number;
  totalTasks: number;
  bySection: SectionExamScore[];
};

export function gradeForPoints(
  variant: ExamVariant,
  points: number,
): number | null {
  const band = variant.scale.find((item) => points >= item.min && points <= item.max);
  return band ? band.grade : null;
}

export function summarizeExam(variant: ExamVariant, answers: AnswersMap): ExamScoreSummary {
  let autoEarned = 0;
  let autoMax = 0;
  let selfEarned = 0;
  let selfMax = 0;
  let answeredCount = 0;
  let extendedCount = 0;
  let extendedScored = 0;

  const sectionMap = new Map<string, SectionExamScore>();

  for (const task of variant.tasks) {
    const answer = answers[task.number];
    const score = scoreTask(task, answer);
    if (score.answered) {
      answeredCount += 1;
    }

    const current = sectionMap.get(task.section) ?? {
      section: task.section,
      earned: 0,
      max: 0,
      autoEarned: 0,
      selfEarned: 0,
    };
    current.max += score.max;

    if (task.type === "extended") {
      extendedCount += 1;
      selfMax += score.max;
      if (answer?.type === "extended" && typeof answer.selfScore === "number") {
        extendedScored += 1;
        selfEarned += score.earned;
        current.selfEarned += score.earned;
        current.earned += score.earned;
      }
    } else {
      autoMax += score.max;
      autoEarned += score.earned;
      current.autoEarned += score.earned;
      current.earned += score.earned;
    }
    sectionMap.set(task.section, current);
  }

  const totalEarned = autoEarned + selfEarned;
  const totalMax = autoMax + selfMax;
  const selfAssessed = extendedScored === extendedCount;

  return {
    autoEarned,
    autoMax,
    selfEarned,
    selfMax,
    totalEarned,
    totalMax,
    selfAssessed,
    grade: selfAssessed ? gradeForPoints(variant, totalEarned) : null,
    answeredCount,
    totalTasks: variant.tasks.length,
    bySection: [...sectionMap.values()],
  };
}

export function isTaskCorrect(task: ExamTask, answer: TaskAnswer | undefined): boolean {
  if (task.type === "extended") {
    return false;
  }
  return scoreTask(task, answer).full;
}

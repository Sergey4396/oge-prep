/** 1 — «Не знаю», 2 — «Знаю, но не твёрдо», 3 — «Знаю твёрдо». */
export type Confidence = 1 | 2 | 3;

/** Отметки чек-листа: id пункта → уверенность. */
export type ChecklistMarks = Record<string, Confidence>;

export function isConfidence(value: unknown): value is Confidence {
  return value === 1 || value === 2 || value === 3;
}

export type ChecklistCounts = {
  solid: number;
  soft: number;
  unknown: number;
  marked: number;
  unmarked: number;
  total: number;
};

/** Считает, сколько пунктов из списка отмечено каждым вариантом. */
export function countMarks(marks: ChecklistMarks, itemIds: string[]): ChecklistCounts {
  let solid = 0;
  let soft = 0;
  let unknown = 0;

  for (const id of itemIds) {
    const value = marks[id];
    if (value === 3) {
      solid += 1;
    } else if (value === 2) {
      soft += 1;
    } else if (value === 1) {
      unknown += 1;
    }
  }

  const marked = solid + soft + unknown;
  return {
    solid,
    soft,
    unknown,
    marked,
    unmarked: itemIds.length - marked,
    total: itemIds.length,
  };
}

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  3: "Знаю твёрдо",
  2: "Знаю, но не твёрдо",
  1: "Не знаю",
};

import type { ExamVariant, OgeSection, PracticeQuestion } from "@/content/types";
import type { SubjectConfig } from "@/content/subject";
import { SECTION_CHELOVEK } from "@/content/obschestvo/sections/01-chelovek";
import { SECTION_OBSHCHESTVO } from "@/content/obschestvo/sections/02-obshchestvo";
import { SECTION_KULTURA } from "@/content/obschestvo/sections/03-kultura";
import { SECTION_EKONOMIKA } from "@/content/obschestvo/sections/04-ekonomika";
import { SECTION_SOTSIALNAYA } from "@/content/obschestvo/sections/05-sotsialnye-otnosheniya";
import { SECTION_POLITIKA } from "@/content/obschestvo/sections/06-politika";
import { SECTION_GOSUDARSTVO } from "@/content/obschestvo/sections/07-grazhdanin-i-gosudarstvo";
import { SECTION_PRAVO } from "@/content/obschestvo/sections/08-pravo";
import { QUESTIONS_CHELOVEK } from "@/content/obschestvo/questions/01-chelovek";
import { QUESTIONS_OBSHCHESTVO } from "@/content/obschestvo/questions/02-obshchestvo";
import { QUESTIONS_KULTURA } from "@/content/obschestvo/questions/03-kultura";
import { QUESTIONS_EKONOMIKA } from "@/content/obschestvo/questions/04-ekonomika";
import { QUESTIONS_SOTSIALNYE } from "@/content/obschestvo/questions/05-sotsialnye-otnosheniya";
import { QUESTIONS_POLITIKA } from "@/content/obschestvo/questions/06-politika";
import { QUESTIONS_GOSUDARSTVO } from "@/content/obschestvo/questions/07-grazhdanin";
import { QUESTIONS_PRAVO } from "@/content/obschestvo/questions/08-pravo";
import { EXAM_VARIANT_1 } from "@/content/obschestvo/exam";

export const SUBJECT = {
  id: "obshchestvo",
  title: "Обществознание",
  shortTitle: "Обществознание",
  exam: "ОГЭ",
  year: 2026,
  grade: "9 класс",
  basePath: "/obshchestvo",
  description:
    "Подготовка к ОГЭ по обществознанию по кодификатору ФИПИ 2026 года: чек-лист тем, короткая теория, тренировочные задания и пробный экзамен на 24 задания.",
};

export const EXAM_INFO = {
  minutes: 180,
  tasksTotal: 24,
  shortTasks: 16,
  extendedTasks: 8,
  maxPoints: 37,
  shortPoints: 17,
  extendedPoints: 20,
  fipiUrl: "https://fipi.ru/oge/demoversii-specifikacii-kodifikatory",
};

export const OBSHCHESTVO_SECTIONS: OgeSection[] = [
  SECTION_CHELOVEK,
  SECTION_OBSHCHESTVO,
  SECTION_KULTURA,
  SECTION_EKONOMIKA,
  SECTION_SOTSIALNAYA,
  SECTION_POLITIKA,
  SECTION_GOSUDARSTVO,
  SECTION_PRAVO,
];

export const OBSHCHESTVO_QUESTIONS: PracticeQuestion[] = [
  ...QUESTIONS_CHELOVEK,
  ...QUESTIONS_OBSHCHESTVO,
  ...QUESTIONS_KULTURA,
  ...QUESTIONS_EKONOMIKA,
  ...QUESTIONS_SOTSIALNYE,
  ...QUESTIONS_POLITIKA,
  ...QUESTIONS_GOSUDARSTVO,
  ...QUESTIONS_PRAVO,
];

export const OBSHCHESTVO_EXAMS: ExamVariant[] = [EXAM_VARIANT_1];
export const MAIN_EXAM = EXAM_VARIANT_1;

export function getSection(slug: string): OgeSection | undefined {
  return OBSHCHESTVO_SECTIONS.find((section) => section.slug === slug);
}

export function getSectionByCode(code: number): OgeSection | undefined {
  return OBSHCHESTVO_SECTIONS.find((section) => section.code === code);
}

export function getAllItems(): Array<{ section: OgeSection; item: OgeSection["items"][number] }> {
  return OBSHCHESTVO_SECTIONS.flatMap((section) =>
    section.items.map((item) => ({ section, item })),
  );
}

export function getAllItemIds(): string[] {
  return OBSHCHESTVO_SECTIONS.flatMap((section) => section.items.map((item) => item.id));
}

export function findItem(itemId: string) {
  for (const section of OBSHCHESTVO_SECTIONS) {
    const item = section.items.find((candidate) => candidate.id === itemId);
    if (item) {
      return { section, item };
    }
  }
  return undefined;
}

export const OBSHCHESTVO_SUBJECT: SubjectConfig = {
  id: "obshchestvo",
  title: "Обществознание",
  shortTitle: "Обществознание",
  exam: "ОГЭ",
  year: 2026,
  grade: "9 класс",
  basePath: "/obshchestvo",
  description:
    "Чек-лист по официальному кодификатору ФИПИ, короткая теория к каждому пункту, тренировка с разбором и пробный экзамен на 24 задания.",
  accent: "indigo",
  storagePrefix: "",
  sections: OBSHCHESTVO_SECTIONS,
  questions: OBSHCHESTVO_QUESTIONS,
  exams: OBSHCHESTVO_EXAMS,
  mainExam: MAIN_EXAM,
  examInfo: {
    minutes: EXAM_INFO.minutes,
    tasksTotal: EXAM_INFO.tasksTotal,
    shortTasks: EXAM_INFO.shortTasks,
    extendedTasks: EXAM_INFO.extendedTasks,
    maxPoints: EXAM_INFO.maxPoints,
    shortPoints: EXAM_INFO.shortPoints,
    extendedPoints: EXAM_INFO.extendedPoints,
    profileMin: 29,
    fipiUrl: EXAM_INFO.fipiUrl,
  },
  cardNote: "Человек и общество, экономика, политика, право и социальные отношения.",
};

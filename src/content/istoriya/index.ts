import type { ExamVariant, OgeSection, PracticeQuestion } from "@/content/types";
import type { SubjectConfig } from "@/content/subject";
import { SECTION_RUS_DREVNYAYA } from "@/content/istoriya/sections/01-rus";
import { SECTION_RUS_XVI_XVII } from "@/content/istoriya/sections/02-russia-xvi-xvii";
import { SECTION_IMPERIYA_XVIII } from "@/content/istoriya/sections/03-imperiya-xviii";
import { SECTION_IMPERIYA_XIX } from "@/content/istoriya/sections/04-imperiya-xix";
import { SECTION_VSEOBShchAYA } from "@/content/istoriya/sections/05-vseobshchaya-istoriya";
import { QUESTIONS_ISTORIYA_RUS } from "@/content/istoriya/questions/01-rus";
import { QUESTIONS_ISTORIYA_XVI_XVII } from "@/content/istoriya/questions/02-russia-xvi-xvii";
import { QUESTIONS_ISTORIYA_XVIII } from "@/content/istoriya/questions/03-imperiya-xviii";
import { QUESTIONS_ISTORIYA_XIX } from "@/content/istoriya/questions/04-imperiya-xix";
import { QUESTIONS_ISTORIYA_VSEOB } from "@/content/istoriya/questions/05-vseobshchaya";
import { ISTORIYA_EXAM_1 } from "@/content/istoriya/exam";

export const ISTORIYA_SECTIONS: OgeSection[] = [
  SECTION_RUS_DREVNYAYA,
  SECTION_RUS_XVI_XVII,
  SECTION_IMPERIYA_XVIII,
  SECTION_IMPERIYA_XIX,
  SECTION_VSEOBShchAYA,
];

export const ISTORIYA_QUESTIONS: PracticeQuestion[] = [
  ...QUESTIONS_ISTORIYA_RUS,
  ...QUESTIONS_ISTORIYA_XVI_XVII,
  ...QUESTIONS_ISTORIYA_XVIII,
  ...QUESTIONS_ISTORIYA_XIX,
  ...QUESTIONS_ISTORIYA_VSEOB,
];

export const ISTORIYA_EXAMS: ExamVariant[] = [ISTORIYA_EXAM_1];
export const MAIN_EXAM = ISTORIYA_EXAM_1;

export const ISTORIYA_EXAM_INFO = {
  minutes: 180,
  tasksTotal: 24,
  shortTasks: 17,
  extendedTasks: 7,
  maxPoints: 37,
  shortPoints: 21,
  extendedPoints: 16,
  profileMin: 26,
  fipiUrl: "https://fipi.ru/oge/demoversii-specifikacii-kodifikatory",
};

export const ISTORIYA_SUBJECT: SubjectConfig = {
  id: "istoriya",
  title: "История",
  shortTitle: "История",
  exam: "ОГЭ",
  year: 2026,
  grade: "9 класс",
  basePath: "/istoriya",
  description:
    "Чек-лист по кодификатору ФИПИ 2026 года, короткая теория к каждому пункту, тренировка с разбором и пробный экзамен на 24 задания.",
  accent: "rose",
  storagePrefix: "history:",
  sections: ISTORIYA_SECTIONS,
  questions: ISTORIYA_QUESTIONS,
  exams: ISTORIYA_EXAMS,
  mainExam: MAIN_EXAM,
  examInfo: ISTORIYA_EXAM_INFO,
  cardNote: "История России и всеобщая история с древнейших времён до 1914 г.: чек-лист, тренировка, даты и пробный экзамен.",
};

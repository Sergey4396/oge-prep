import type { Accent, ExamVariant, OgeSection, PracticeQuestion } from "@/content/types";

export type SubjectId = "obshchestvo" | "istoriya";

export type SubjectExamInfo = {
  minutes: number;
  tasksTotal: number;
  shortTasks: number;
  extendedTasks: number;
  maxPoints: number;
  shortPoints: number;
  extendedPoints: number;
  /** Рекомендуемый минимальный первичный балл для профильных классов. */
  profileMin?: number;
  fipiUrl: string;
};

export type SubjectConfig = {
  id: SubjectId;
  /** Название предмета: «Обществознание», «История». */
  title: string;
  shortTitle: string;
  /** «ОГЭ». */
  exam: string;
  year: number;
  grade: string;
  /** Базовый путь маршрутов предмета: /obshchestvo или /istoriya. */
  basePath: string;
  description: string;
  accent: Accent;
  /**
   * Префикс для item_id и scope в общих таблицах Supabase.
   * У обществознания пустой — его данные уже лежат в базе без префикса.
   * У истории — «history:», чтобы не пересекаться с обществознанием.
   */
  storagePrefix: string;
  sections: OgeSection[];
  questions: PracticeQuestion[];
  exams: ExamVariant[];
  mainExam: ExamVariant;
  examInfo: SubjectExamInfo;
  /** Короткая подпись для карточки на главной. */
  cardNote: string;
};

import { OBSHCHESTVO_SUBJECT } from "@/content/obschestvo";
import { ISTORIYA_SUBJECT } from "@/content/istoriya";
import type { SubjectConfig, SubjectId } from "@/content/subject";

export type { SubjectConfig, SubjectExamInfo, SubjectId } from "@/content/subject";

export const SUBJECTS: SubjectConfig[] = [OBSHCHESTVO_SUBJECT, ISTORIYA_SUBJECT];
export const SUBJECT_IDS: SubjectId[] = ["obshchestvo", "istoriya"];

export function isSubjectId(value: string): value is SubjectId {
  return (SUBJECT_IDS as string[]).includes(value);
}

export function getSubject(id: SubjectId | string): SubjectConfig {
  const subject = SUBJECTS.find((item) => item.id === id);
  if (!subject) {
    throw new Error(`Неизвестный предмет: ${id}`);
  }
  return subject;
}

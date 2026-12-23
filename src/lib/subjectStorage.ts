import { getSubject } from "@/content/subjects";
import type { SubjectId } from "@/content/subject";

type LocalKeyName = "checklist-progress" | "checklist-owner" | "test-results" | "test-results-owner" | "exam-draft";

/**
 * Ключи localStorage. Для обществознания сохраняем прежние ключи (прогресс пользователей
 * не должен потеряться), для новых предметов — отдельные ключи с id предмета.
 */
export function localKey(subjectId: SubjectId, name: LocalKeyName): string {
  if (subjectId === "obshchestvo") {
    switch (name) {
      case "checklist-progress":
        return "oge-app:checklist-progress:v1";
      case "checklist-owner":
        return "oge-app:checklist-owner:v1";
      case "test-results":
        return "oge-app:test-results:v1";
      case "test-results-owner":
        return "oge-app:test-results-owner:v1";
      case "exam-draft":
        return "oge-app:exam-draft:v1";
    }
  }
  return `oge-app:${subjectId}:${name}:v1`;
}

/** Префикс item_id и scope в общих таблицах Supabase (у обществознания — пустой, исторический — history:). */
export function storagePrefix(subjectId: SubjectId): string {
  return getSubject(subjectId).storagePrefix;
}

export function hasStoragePrefix(subjectId: SubjectId): boolean {
  return storagePrefix(subjectId).length > 0;
}

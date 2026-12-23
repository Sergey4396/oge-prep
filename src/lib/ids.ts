/** Надёжный id для локальных записей и строк в Supabase (uuid, если доступен). */
export function newId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // ниже — запасной вариант
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

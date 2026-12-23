"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { newId } from "@/lib/ids";
import { supabase } from "@/lib/supabase";

// Результаты тренировок и пробных экзаменов. Гостям — localStorage,
// вошедшим — таблица Supabase oge_test_results (та же учётная запись, что в eng app
// и «Семейном бюджете»).
//
// Гостевые результаты при входе переносятся в профиль. Данные другого аккаунта
// на этом устройстве не смешиваются с новым (см. OWNER_KEY).
const STORAGE_KEY = "oge-app:test-results:v1";
const OWNER_KEY = "oge-app:test-results-owner:v1";
const GUEST = "guest";
const TABLE = "oge_test_results";
const MAX_LOCAL = 60;

export type TestResultKind = "practice" | "exam";

export type TestResult = {
  id: string;
  kind: TestResultKind;
  /** Раздел чек-листа, "mixed" для смешанной тренировки или id варианта экзамена. */
  scope: string;
  title: string;
  correct: number;
  total: number;
  /** Первичные баллы (для экзамена). */
  points?: number;
  maxPoints?: number;
  details?: Record<string, unknown>;
  createdAt: string;
};

export type NewTestResult = Omit<TestResult, "id" | "createdAt"> & {
  id?: string;
  createdAt?: string;
};

type RemoteRow = {
  id: string;
  kind: string;
  scope: string;
  title: string;
  correct: number;
  total: number;
  points: number | null;
  max_points: number | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

function readLocalResults(): TestResult[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is TestResult =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as TestResult).id === "string" &&
        ((item as TestResult).kind === "practice" || (item as TestResult).kind === "exam") &&
        typeof (item as TestResult).createdAt === "string",
    );
  } catch {
    return [];
  }
}

function writeLocalResults(results: TestResult[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(results.slice(0, MAX_LOCAL)));
  } catch {
    // localStorage может быть недоступен
  }
}

function readOwner(): string {
  try {
    return window.localStorage.getItem(OWNER_KEY) ?? GUEST;
  } catch {
    return GUEST;
  }
}

function writeOwner(owner: string): void {
  try {
    window.localStorage.setItem(OWNER_KEY, owner);
  } catch {
    // не страшно
  }
}

function mergeResults(local: TestResult[], remote: TestResult[]): TestResult[] {
  const byId = new Map<string, TestResult>();
  for (const item of local) {
    byId.set(item.id, item);
  }
  for (const item of remote) {
    byId.set(item.id, item);
  }
  return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function rowToResult(row: RemoteRow): TestResult {
  return {
    id: row.id,
    kind: row.kind === "exam" ? "exam" : "practice",
    scope: row.scope ?? "",
    title: row.title ?? "",
    correct: Number(row.correct) || 0,
    total: Number(row.total) || 0,
    points: typeof row.points === "number" ? row.points : undefined,
    maxPoints: typeof row.max_points === "number" ? row.max_points : undefined,
    details: row.details ?? undefined,
    createdAt: row.created_at,
  };
}

function resultToRow(result: TestResult, userId: string) {
  const row: Record<string, unknown> = {
    id: result.id,
    user_id: userId,
    kind: result.kind,
    scope: result.scope,
    title: result.title,
    correct: result.correct,
    total: result.total,
    points: result.points ?? null,
    max_points: result.maxPoints ?? null,
    details: result.details ?? {},
    created_at: result.createdAt,
  };
  return row;
}

export function useTestResults() {
  const { user, loading: authLoading } = useAuth();
  const [results, setResults] = useState<TestResult[]>([]);
  const [loaded, setLoaded] = useState(false);
  const resultsRef = useRef<TestResult[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      await Promise.resolve();
      if (cancelled) {
        return;
      }

      const owner = readOwner();
      let local = readLocalResults();

      if (!user) {
        // Гостевой режим или выход из аккаунта: не показываем чужие результаты.
        if (owner !== GUEST) {
          local = [];
          writeLocalResults(local);
          writeOwner(GUEST);
        }
        resultsRef.current = local;
        setResults(local);
        setLoaded(true);
        return;
      }

      // На устройстве данные другого аккаунта — не переносим их новому пользователю.
      if (owner !== GUEST && owner !== user.id) {
        local = [];
      }

      // С этого момента локальные данные принадлежат этому аккаунту.
      writeOwner(user.id);
      resultsRef.current = local;
      setResults(local);
      setLoaded(true);

      if (!supabase) {
        return;
      }
      const client = supabase;

      const { data, error } = await client
        .from(TABLE)
        .select("id, kind, scope, title, correct, total, points, max_points, details, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(MAX_LOCAL);
      if (cancelled) {
        return;
      }
      if (error) {
        console.error("Не удалось загрузить результаты из профиля:", error.message);
        return;
      }

      const remote = ((data ?? []) as RemoteRow[]).map(rowToResult);
      const remoteIds = new Set(remote.map((item) => item.id));

      // Гостевые результаты, созданные до входа, переносим в профиль.
      const toPush = local.filter((item) => !remoteIds.has(item.id));
      if (toPush.length > 0) {
        const { error: pushError } = await client
          .from(TABLE)
          .upsert(toPush.map((item) => resultToRow(item, user.id)), { onConflict: "id" });
        if (pushError) {
          console.error("Не удалось перенести результаты в профиль:", pushError.message);
        }
      }
      if (cancelled) {
        return;
      }

      const merged = mergeResults(local, remote).slice(0, MAX_LOCAL);
      resultsRef.current = merged;
      setResults(merged);
      writeOwner(user.id);
      writeLocalResults(merged);
    }

    if (!authLoading) {
      void load();
    }
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const addResult = useCallback(
    (input: NewTestResult): string => {
      const result: TestResult = {
        ...input,
        id: input.id ?? newId(),
        createdAt: input.createdAt ?? new Date().toISOString(),
      };
      const next = [result, ...resultsRef.current.filter((item) => item.id !== result.id)].slice(
        0,
        MAX_LOCAL,
      );
      resultsRef.current = next;
      setResults(next);
      writeLocalResults(next);

      if (user && supabase) {
        void supabase
          .from(TABLE)
          .upsert(resultToRow(result, user.id), { onConflict: "id" })
          .then(({ error }) => {
            if (error) {
              console.error("Не удалось сохранить результат в профиль:", error.message);
            }
          });
      }
      return result.id;
    },
    [user],
  );

  const updateResult = useCallback(
    (id: string, patch: Partial<Omit<TestResult, "id" | "createdAt">>) => {
      const existing = resultsRef.current.find((item) => item.id === id);
      if (!existing) {
        return;
      }
      const updated: TestResult = { ...existing, ...patch };
      const next = resultsRef.current.map((item) => (item.id === id ? updated : item));
      resultsRef.current = next;
      setResults(next);
      writeLocalResults(next);

      if (user && supabase) {
        void supabase
          .from(TABLE)
          .upsert(resultToRow(updated, user.id), { onConflict: "id" })
          .then(({ error }) => {
            if (error) {
              console.error("Не удалось обновить результат в профиле:", error.message);
            }
          });
      }
    },
    [user],
  );

  return { results, loaded, addResult, updateResult };
}

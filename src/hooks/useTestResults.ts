"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import {
  fetchResults,
  saveResult,
  type ApiResult,
  type ApiResultInput,
} from "@/lib/api";
import { isApiConfigured } from "@/lib/apiClient";
import { newId } from "@/lib/ids";
import type { SubjectId } from "@/content/subject";
import { localKey, storagePrefix } from "@/lib/subjectStorage";

// Результаты тренировок и пробных экзаменов. Гостям — localStorage,
// вошедшим — API и таблица oge_test_results в PostgreSQL на Timeweb.
//
// Предметы не пересекаются: у истории scope хранится с префиксом «history:»,
// у обществознания — без префикса (прежние записи остаются совместимыми).
// Гостевые результаты при входе переносятся в профиль.
const GUEST = "guest";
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

function readLocalResults(storageKey: string): TestResult[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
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

function writeLocalResults(storageKey: string, results: TestResult[]): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(results.slice(0, MAX_LOCAL)));
  } catch {
    // localStorage может быть недоступен
  }
}

function readOwner(ownerKey: string): string {
  try {
    return window.localStorage.getItem(ownerKey) ?? GUEST;
  } catch {
    return GUEST;
  }
}

function writeOwner(ownerKey: string, owner: string): void {
  try {
    window.localStorage.setItem(ownerKey, owner);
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

function apiResultToResult(row: ApiResult, prefix: string): TestResult {
  const rawScope =
    prefix && row.scope.startsWith(prefix) ? row.scope.slice(prefix.length) : row.scope;
  return {
    id: row.id,
    kind: row.kind,
    scope: rawScope,
    title: row.title,
    correct: row.correct,
    total: row.total,
    points: row.points,
    maxPoints: row.maxPoints,
    details: row.details,
    createdAt: row.createdAt,
  };
}

function resultToPayload(result: TestResult, prefix: string): ApiResultInput {
  return {
    id: result.id,
    kind: result.kind,
    scope: `${prefix}${result.scope}`,
    title: result.title,
    correct: result.correct,
    total: result.total,
    points: result.points,
    maxPoints: result.maxPoints,
    details: result.details ?? {},
    createdAt: result.createdAt,
  };
}

export function useTestResults(subjectId: SubjectId) {
  const { user, loading: authLoading } = useAuth();
  const [results, setResults] = useState<TestResult[]>([]);
  const [loaded, setLoaded] = useState(false);
  const resultsRef = useRef<TestResult[]>([]);

  const storageKey = localKey(subjectId, "test-results");
  const ownerKey = localKey(subjectId, "test-results-owner");
  const prefix = storagePrefix(subjectId);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      await Promise.resolve();
      if (cancelled) {
        return;
      }

      const owner = readOwner(ownerKey);
      let local = readLocalResults(storageKey);

      if (!user) {
        // Гостевой режим или выход из аккаунта: не показываем чужие результаты.
        if (owner !== GUEST) {
          local = [];
          writeLocalResults(storageKey, local);
          writeOwner(ownerKey, GUEST);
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
      writeOwner(ownerKey, user.id);
      resultsRef.current = local;
      setResults(local);
      setLoaded(true);

      if (!isApiConfigured) {
        return;
      }

      let rows: ApiResult[];
      try {
        rows = await fetchResults();
      } catch (err) {
        if (!cancelled) {
          console.error(
            "Не удалось загрузить результаты из профиля:",
            err instanceof Error ? err.message : String(err),
          );
        }
        return;
      }
      if (cancelled) {
        return;
      }

      const remote = rows
        .filter((row) => (prefix ? row.scope.startsWith(prefix) : !row.scope.includes(":")))
        .map((row) => apiResultToResult(row, prefix));
      const remoteIds = new Set(remote.map((item) => item.id));

      // Гостевые результаты, созданные до входа, переносим в профиль.
      const toPush = local.filter((item) => !remoteIds.has(item.id));
      if (toPush.length > 0) {
        try {
          await Promise.all(toPush.map((item) => saveResult(resultToPayload(item, prefix))));
        } catch (err) {
          console.error(
            "Не удалось перенести результаты в профиль:",
            err instanceof Error ? err.message : String(err),
          );
        }
      }
      if (cancelled) {
        return;
      }

      const merged = mergeResults(local, remote).slice(0, MAX_LOCAL);
      resultsRef.current = merged;
      setResults(merged);
      writeOwner(ownerKey, user.id);
      writeLocalResults(storageKey, merged);
    }

    if (!authLoading) {
      void load();
    }
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, subjectId, storageKey, ownerKey, prefix]);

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
      writeLocalResults(storageKey, next);

      if (user && isApiConfigured) {
        void saveResult(resultToPayload(result, prefix)).catch((err) => {
          console.error(
            "Не удалось сохранить результат в профиль:",
            err instanceof Error ? err.message : String(err),
          );
        });
      }
      return result.id;
    },
    [user, storageKey, prefix],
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
      writeLocalResults(storageKey, next);

      if (user && isApiConfigured) {
        void saveResult(resultToPayload(updated, prefix)).catch((err) => {
          console.error(
            "Не удалось обновить результат в профиле:",
            err instanceof Error ? err.message : String(err),
          );
        });
      }
    },
    [user, storageKey, prefix],
  );

  return { results, loaded, addResult, updateResult };
}

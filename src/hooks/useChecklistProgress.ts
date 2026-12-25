"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import {
  fetchChecklistItems,
  removeChecklistItem,
  saveChecklistItem,
} from "@/lib/api";
import { isApiConfigured } from "@/lib/apiClient";
import { isConfidence, type ChecklistMarks, type Confidence } from "@/lib/checklist";
import type { SubjectId } from "@/content/subject";
import { localKey, storagePrefix } from "@/lib/subjectStorage";

// Гостям прогресс хранится в браузере; вошедшим — в API и PostgreSQL на Timeweb
// (тогда он доступен на всех устройствах).
//
// Таблица общая для предметов. Чтобы предметы не пересекались, id пунктов истории
// хранятся с префиксом «history:» (у обществознания префикс пустой — его данные уже в базе).
// localStorage у каждого предмета свой: у обществознания — прежние ключи, у истории — новые.
const GUEST = "guest";

function readLocalMarks(storageKey: string): ChecklistMarks {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return {};
    }
    const result: ChecklistMarks = {};
    for (const [itemId, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (isConfidence(value)) {
        result[itemId] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function writeLocalMarks(storageKey: string, marks: ChecklistMarks): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(marks));
  } catch {
    // localStorage может быть недоступен — не страшно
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

export function useChecklistProgress(subjectId: SubjectId) {
  const { user, loading: authLoading } = useAuth();
  const [marks, setMarks] = useState<ChecklistMarks>({});
  const [loaded, setLoaded] = useState(false);
  const marksRef = useRef<ChecklistMarks>({});

  const storageKey = localKey(subjectId, "checklist-progress");
  const ownerKey = localKey(subjectId, "checklist-owner");
  const prefix = storagePrefix(subjectId);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      await Promise.resolve();
      if (cancelled) {
        return;
      }

      const owner = readOwner(ownerKey);
      let local = readLocalMarks(storageKey);

      if (!user) {
        // Вышли из аккаунта (или гостевой режим): не показываем чужие данные на устройстве.
        if (owner !== GUEST) {
          local = {};
          writeLocalMarks(storageKey, local);
          writeOwner(ownerKey, GUEST);
        }
        marksRef.current = local;
        setMarks(local);
        setLoaded(true);
        return;
      }

      // На устройстве остались данные другого аккаунта — не переносим их новому пользователю.
      if (owner !== GUEST && owner !== user.id) {
        local = {};
      }

      // С этого момента локальные данные принадлежат этому аккаунту.
      writeOwner(ownerKey, user.id);
      marksRef.current = local;
      setMarks(local);
      setLoaded(true);

      if (!isApiConfigured) {
        return;
      }

      let items;
      try {
        items = await fetchChecklistItems();
      } catch (err) {
        if (!cancelled) {
          console.error(
            "Не удалось загрузить прогресс чек-листа:",
            err instanceof Error ? err.message : String(err),
          );
        }
        return;
      }
      if (cancelled) {
        return;
      }

      const remote: ChecklistMarks = {};
      for (const row of items) {
        if (!isConfidence(row.confidence)) {
          continue;
        }
        if (prefix) {
          if (!row.itemId.startsWith(prefix)) {
            continue;
          }
          const rawId = row.itemId.slice(prefix.length);
          if (rawId) {
            remote[rawId] = row.confidence;
          }
        } else if (!row.itemId.includes(":") && row.itemId) {
          remote[row.itemId] = row.confidence;
        }
      }

      // Серверные отметки главнее, а гостевые локальные, которых ещё нет в профиле, переносим.
      const merged: ChecklistMarks = { ...local, ...remote };
      const toPush = Object.entries(local).filter(([itemId]) => remote[itemId] === undefined);
      if (toPush.length > 0) {
        try {
          await Promise.all(
            toPush.map(([itemId, confidence]) =>
              saveChecklistItem(`${prefix}${itemId}`, confidence),
            ),
          );
        } catch (err) {
          console.error(
            "Не удалось перенести отметки в профиль:",
            err instanceof Error ? err.message : String(err),
          );
        }
      }
      if (cancelled) {
        return;
      }

      marksRef.current = merged;
      setMarks(merged);
      writeOwner(ownerKey, user.id);
      writeLocalMarks(storageKey, merged);
    }

    if (!authLoading) {
      void load();
    }
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, subjectId, storageKey, ownerKey, prefix]);

  const setConfidence = useCallback(
    (itemId: string, confidence: Confidence | null) => {
      const next: ChecklistMarks = { ...marksRef.current };
      if (confidence === null) {
        delete next[itemId];
      } else {
        next[itemId] = confidence;
      }
      marksRef.current = next;
      setMarks(next);
      writeLocalMarks(storageKey, next);

      if (!user || !isApiConfigured) {
        return;
      }
      const remoteItemId = `${prefix}${itemId}`;

      if (confidence === null) {
        void removeChecklistItem(remoteItemId).catch((err) => {
          console.error(
            "Не удалось убрать отметку:",
            err instanceof Error ? err.message : String(err),
          );
        });
      } else {
        void saveChecklistItem(remoteItemId, confidence).catch((err) => {
          console.error(
            "Не удалось сохранить отметку:",
            err instanceof Error ? err.message : String(err),
          );
        });
      }
    },
    [user, storageKey, prefix],
  );

  return { marks, loaded, setConfidence };
}

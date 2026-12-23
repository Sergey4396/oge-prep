"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { isConfidence, type ChecklistMarks, type Confidence } from "@/lib/checklist";
import type { SubjectId } from "@/content/subject";
import { hasStoragePrefix, localKey, storagePrefix } from "@/lib/subjectStorage";

// Гостям прогресс хранится в браузере; вошедшим — в таблице Supabase oge_checklist_progress
// (тогда он доступен на всех устройствах).
//
// Таблица общая для предметов. Чтобы предметы не пересекались, id пунктов истории
// хранятся с префиксом «history:» (у обществознания префикс пустой — его данные уже в базе).
// localStorage у каждого предмета свой: у обществознания — прежние ключи, у истории — новые.
const TABLE = "oge_checklist_progress";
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

      if (!supabase) {
        return;
      }
      const client = supabase;

      let query = client
        .from(TABLE)
        .select("item_id, confidence")
        .eq("user_id", user.id);
      query = hasStoragePrefix(subjectId)
        ? query.like("item_id", `${prefix}%`)
        : query.not("item_id", "like", "%:%");
      const { data, error } = await query;
      if (cancelled) {
        return;
      }
      if (error) {
        console.error("Не удалось загрузить прогресс чек-листа:", error.message);
        return;
      }

      const remote: ChecklistMarks = {};
      for (const row of (data ?? []) as Array<{ item_id: string; confidence: number }>) {
        if (!isConfidence(row.confidence)) {
          continue;
        }
        const rawId = prefix ? row.item_id.slice(prefix.length) : row.item_id;
        if (rawId) {
          remote[rawId] = row.confidence;
        }
      }

      // Серверные отметки главнее, а гостевые локальные, которых ещё нет в профиле, переносим.
      const merged: ChecklistMarks = { ...local, ...remote };
      const toPush = Object.entries(local).filter(([itemId]) => remote[itemId] === undefined);
      if (toPush.length > 0) {
        const { error: pushError } = await client.from(TABLE).upsert(
          toPush.map(([itemId, confidence]) => ({
            user_id: user.id,
            item_id: `${prefix}${itemId}`,
            confidence,
            updated_at: new Date().toISOString(),
          })),
          { onConflict: "user_id,item_id" },
        );
        if (pushError) {
          console.error("Не удалось перенести отметки в профиль:", pushError.message);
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

      if (!user || !supabase) {
        return;
      }
      const client = supabase;
      const userId = user.id;
      const remoteItemId = `${prefix}${itemId}`;

      if (confidence === null) {
        void client
          .from(TABLE)
          .delete()
          .eq("user_id", userId)
          .eq("item_id", remoteItemId)
          .then(({ error }) => {
            if (error) {
              console.error("Не удалось убрать отметку:", error.message);
            }
          });
      } else {
        void client
          .from(TABLE)
          .upsert(
            {
              user_id: userId,
              item_id: remoteItemId,
              confidence,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,item_id" },
          )
          .then(({ error }) => {
            if (error) {
              console.error("Не удалось сохранить отметку:", error.message);
            }
          });
      }
    },
    [user, storageKey, prefix],
  );

  return { marks, loaded, setConfidence };
}

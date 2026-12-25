import { randomUUID } from "node:crypto";
import { Router } from "express";
import { currentUser, requireAuth } from "../auth";
import { pool } from "../db";
import { HttpError, handle } from "../http";

const router = Router();

const ITEM_ID_RE = /^[A-Za-z0-9._:-]+$/;
const RESULT_ID_RE = /^[A-Za-z0-9_-]+$/;
const MAX_RESULTS = 60;
const MAX_DETAILS_BYTES = 60_000;

type ChecklistRow = {
  item_id: string;
  confidence: number;
  updated_at: Date | string;
};

type ResultRow = {
  id: string;
  kind: "practice" | "exam";
  scope: string;
  title: string;
  correct: number;
  total: number;
  points: number | null;
  max_points: number | null;
  details: Record<string, unknown> | null;
  created_at: Date | string;
};

type ChecklistDto = {
  itemId: string;
  confidence: number;
  updatedAt: string;
};

type ResultDto = {
  id: string;
  kind: "practice" | "exam";
  scope: string;
  title: string;
  correct: number;
  total: number;
  points?: number;
  maxPoints?: number;
  details?: Record<string, unknown>;
  createdAt: string;
};

type ParsedResult = {
  id: string;
  kind: "practice" | "exam";
  scope: string;
  title: string;
  correct: number;
  total: number;
  points: number | null;
  maxPoints: number | null;
  details: Record<string, unknown>;
  createdAt: Date;
};

function toIso(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return date.toISOString();
}

function mapChecklistRow(row: ChecklistRow): ChecklistDto {
  return {
    itemId: row.item_id,
    confidence: Number(row.confidence),
    updatedAt: toIso(row.updated_at),
  };
}

function mapResultRow(row: ResultRow): ResultDto {
  return {
    id: row.id,
    kind: row.kind,
    scope: row.scope,
    title: row.title,
    correct: Number(row.correct),
    total: Number(row.total),
    points: typeof row.points === "number" ? Number(row.points) : undefined,
    maxPoints: typeof row.max_points === "number" ? Number(row.max_points) : undefined,
    details: row.details ?? {},
    createdAt: toIso(row.created_at),
  };
}

function parseItemId(raw: unknown): string {
  const itemId = typeof raw === "string" ? raw.trim() : "";
  if (!itemId || itemId.length > 64 || !ITEM_ID_RE.test(itemId)) {
    throw new HttpError(400, "invalid_item", "Некорректный идентификатор пункта чек-листа.");
  }
  return itemId;
}

function parseConfidence(raw: unknown): number {
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 1 || raw > 3) {
    throw new HttpError(400, "invalid_confidence", "Отметка должна быть числом от 1 до 3.");
  }
  return raw;
}

function parseString(
  raw: unknown,
  field: string,
  maxLength: number,
  required = false,
): string {
  if (raw === undefined || raw === null) {
    if (required) {
      throw new HttpError(400, "invalid_result", `Не заполнено поле ${field}.`);
    }
    return "";
  }
  if (typeof raw !== "string") {
    throw new HttpError(400, "invalid_result", `Поле ${field} должно быть строкой.`);
  }
  const value = raw.trim();
  if (required && !value) {
    throw new HttpError(400, "invalid_result", `Не заполнено поле ${field}.`);
  }
  if (value.length > maxLength) {
    throw new HttpError(400, "invalid_result", `Поле ${field} слишком длинное.`);
  }
  return value;
}

function parseInteger(
  raw: unknown,
  field: string,
  min: number,
  max: number,
): number {
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < min || raw > max) {
    throw new HttpError(400, "invalid_result", `Некорректное значение поля ${field}.`);
  }
  return raw;
}

function parseOptionalInteger(
  raw: unknown,
  field: string,
  min: number,
  max: number,
): number | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  return parseInteger(raw, field, min, max);
}

function parseResultInput(body: unknown): ParsedResult {
  const payload = (body ?? {}) as Record<string, unknown>;

  let id: string;
  if (payload.id === undefined || payload.id === null || payload.id === "") {
    id = randomUUID();
  } else if (
    typeof payload.id === "string" &&
    payload.id.length <= 64 &&
    RESULT_ID_RE.test(payload.id)
  ) {
    id = payload.id;
  } else {
    throw new HttpError(400, "invalid_result", "Некорректный идентификатор результата.");
  }

  const kind = payload.kind === "exam" ? "exam" : payload.kind === "practice" ? "practice" : null;
  if (!kind) {
    throw new HttpError(400, "invalid_result", "Неизвестный тип результата.");
  }

  const scope = parseString(payload.scope, "scope", 128);
  const title = parseString(payload.title, "title", 200);
  const correct = parseInteger(payload.correct, "correct", 0, 100_000);
  const total = parseInteger(payload.total, "total", 0, 100_000);
  if (correct > total) {
    throw new HttpError(400, "invalid_result", "Число верных ответов больше общего числа.");
  }
  const points = parseOptionalInteger(payload.points, "points", 0, 10_000);
  const maxPoints = parseOptionalInteger(payload.maxPoints, "maxPoints", 0, 10_000);
  if (points !== null && maxPoints !== null && points > maxPoints) {
    throw new HttpError(400, "invalid_result", "Баллов больше максимума.");
  }

  let details: Record<string, unknown> = {};
  if (payload.details !== undefined && payload.details !== null) {
    if (typeof payload.details !== "object" || Array.isArray(payload.details)) {
      throw new HttpError(400, "invalid_result", "Некорректные дополнительные данные.");
    }
    details = payload.details as Record<string, unknown>;
    let size = 0;
    try {
      size = Buffer.byteLength(JSON.stringify(details), "utf8");
    } catch {
      throw new HttpError(400, "invalid_result", "Некорректные дополнительные данные.");
    }
    if (size > MAX_DETAILS_BYTES) {
      throw new HttpError(400, "invalid_result", "Слишком большой объём дополнительных данных.");
    }
  }

  let createdAt = new Date();
  if (payload.createdAt !== undefined && payload.createdAt !== null) {
    if (typeof payload.createdAt !== "string") {
      throw new HttpError(400, "invalid_result", "Некорректная дата результата.");
    }
    const parsed = new Date(payload.createdAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new HttpError(400, "invalid_result", "Некорректная дата результата.");
    }
    createdAt = parsed;
  }

  return { id, kind, scope, title, correct, total, points, maxPoints, details, createdAt };
}

router.use(requireAuth);

router.get(
  "/checklist",
  handle(async (req, res) => {
    const user = currentUser(req);
    const result = await pool.query<ChecklistRow>(
      `select item_id, confidence, updated_at
       from oge_checklist_progress
       where user_id = $1
       order by item_id`,
      [user.id],
    );
    res.json({ items: result.rows.map(mapChecklistRow) });
  }),
);

router.put(
  "/checklist/:itemId",
  handle(async (req, res) => {
    const user = currentUser(req);
    const itemId = parseItemId(req.params.itemId);
    const confidence = parseConfidence((req.body ?? {}).confidence);

    const result = await pool.query<ChecklistRow>(
      `insert into oge_checklist_progress (user_id, item_id, confidence, updated_at)
       values ($1, $2, $3, now())
       on conflict (user_id, item_id) do update
         set confidence = excluded.confidence, updated_at = now()
       returning item_id, confidence, updated_at`,
      [user.id, itemId, confidence],
    );
    res.json({ item: mapChecklistRow(result.rows[0]) });
  }),
);

router.delete(
  "/checklist/:itemId",
  handle(async (req, res) => {
    const user = currentUser(req);
    const itemId = parseItemId(req.params.itemId);
    await pool.query(
      "delete from oge_checklist_progress where user_id = $1 and item_id = $2",
      [user.id, itemId],
    );
    res.status(204).end();
  }),
);

router.get(
  "/results",
  handle(async (req, res) => {
    const user = currentUser(req);
    const result = await pool.query<ResultRow>(
      `select id, kind, scope, title, correct, total, points, max_points, details, created_at
       from oge_test_results
       where user_id = $1
       order by created_at desc
       limit $2`,
      [user.id, MAX_RESULTS],
    );
    res.json({ results: result.rows.map(mapResultRow) });
  }),
);

router.post(
  "/results",
  handle(async (req, res) => {
    const user = currentUser(req);
    const result = parseResultInput(req.body);

    const saved = await pool.query<ResultRow>(
      `insert into oge_test_results
         (id, user_id, kind, scope, title, correct, total, points, max_points, details, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       on conflict (id) do update set
         kind = excluded.kind,
         scope = excluded.scope,
         title = excluded.title,
         correct = excluded.correct,
         total = excluded.total,
         points = excluded.points,
         max_points = excluded.max_points,
         details = excluded.details,
         created_at = excluded.created_at
       where oge_test_results.user_id = excluded.user_id
       returning id, kind, scope, title, correct, total, points, max_points, details, created_at`,
      [
        result.id,
        user.id,
        result.kind,
        result.scope,
        result.title,
        result.correct,
        result.total,
        result.points,
        result.maxPoints,
        result.details,
        result.createdAt,
      ],
    );

    if (!saved.rows[0]) {
      throw new HttpError(
        409,
        "conflict",
        "Запись с таким идентификатором уже существует. Обновите страницу и попробуйте ещё раз.",
      );
    }
    res.json({ result: mapResultRow(saved.rows[0]) });
  }),
);

export default router;

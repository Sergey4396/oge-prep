import { apiRequest } from "@/lib/apiClient";

// ---------------------------------------------------------------------------
// API «ОГЭ-тренажёра» (собственный бэкенд на Timeweb Cloud)
// ---------------------------------------------------------------------------

export type ApiChecklistItem = {
  itemId: string;
  confidence: number;
  updatedAt: string;
};

export type ApiResult = {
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

export type ApiResultInput = {
  id?: string;
  kind: "practice" | "exam";
  scope: string;
  title: string;
  correct: number;
  total: number;
  points?: number;
  maxPoints?: number;
  details?: Record<string, unknown>;
  createdAt?: string;
};

export async function fetchChecklistItems(): Promise<ApiChecklistItem[]> {
  const result = await apiRequest<{ items: ApiChecklistItem[] }>("/api/checklist");
  return result.items;
}

export async function saveChecklistItem(
  itemId: string,
  confidence: number,
): Promise<ApiChecklistItem> {
  const result = await apiRequest<{ item: ApiChecklistItem }>(
    `/api/checklist/${encodeURIComponent(itemId)}`,
    { method: "PUT", body: { confidence } },
  );
  return result.item;
}

export async function removeChecklistItem(itemId: string): Promise<void> {
  await apiRequest(`/api/checklist/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
  });
}

export async function fetchResults(): Promise<ApiResult[]> {
  const result = await apiRequest<{ results: ApiResult[] }>("/api/results");
  return result.results;
}

export async function saveResult(input: ApiResultInput): Promise<ApiResult> {
  const result = await apiRequest<{ result: ApiResult }>("/api/results", {
    method: "POST",
    body: input,
  });
  return result.result;
}

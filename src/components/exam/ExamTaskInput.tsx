"use client";

import type { ExamTask, ReadingText } from "@/content/types";
import type { TaskAnswer } from "@/lib/exam";
import { inputClass, selectClass } from "@/lib/styles";

const MATCH_LETTERS = ["А", "Б", "В", "Г", "Д", "Е"] as const;

export function ReadingTextCard({
  text,
  defaultOpen,
}: {
  text: ReadingText;
  defaultOpen: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group mb-4 rounded-2xl border border-foreground/10 bg-background/75"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-medium [&::-webkit-details-marker]:hidden sm:px-5">
        <span>
          {text.title}
          <span className="hidden text-xs font-normal text-foreground/45 sm:inline">
            {" · "}
            {text.source}
          </span>
        </span>
        <span className="text-xs font-normal text-foreground/45 group-open:hidden">
          показать
        </span>
        <span className="hidden text-xs font-normal text-foreground/45 group-open:inline">
          скрыть
        </span>
      </summary>
      <div className="border-t border-foreground/10 px-4 pb-5 pt-4 sm:px-5">
        <div className="flex flex-col gap-3 text-sm leading-relaxed text-foreground/75 sm:text-[15px]">
          {text.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
        <p className="mt-3 text-right text-xs text-foreground/45">{text.source}</p>
      </div>
    </details>
  );
}

export function TaskTable({
  header,
  rows,
}: {
  header: string[];
  rows: string[][];
}) {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-foreground/10">
      <table className="w-full min-w-[420px] border-collapse text-left text-sm">
        <thead>
          <tr className="bg-foreground/[0.04] text-xs text-foreground/55">
            {header.map((cell, index) => (
              <th key={index} className="px-3.5 py-2.5 font-medium">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-foreground/10 align-top">
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={`px-3.5 py-2.5 leading-relaxed ${
                    cellIndex === 0 ? "font-medium text-foreground/85" : "text-foreground/65"
                  }`}
                >
                  {cell || <span className="text-foreground/30">—</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ExamTaskInput({
  task,
  answer,
  onChange,
}: {
  task: ExamTask;
  answer: TaskAnswer | undefined;
  onChange: (next: TaskAnswer) => void;
}) {
  if (task.type === "choice") {
    const selected = answer?.type === "choice" ? answer.selected : null;
    return (
      <div>
        <p className="whitespace-pre-line text-base font-semibold leading-relaxed tracking-tight sm:text-lg">
          {task.prompt}
        </p>
        <div className="mt-5 flex flex-col gap-2.5" role="group" aria-label="Варианты ответа">
          {task.options.map((option, index) => {
            const active = selected === index;
            return (
              <button
                key={index}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ type: "choice", selected: index })}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm leading-relaxed transition-colors sm:text-[15px] ${
                  active
                    ? "border-indigo-500/60 bg-indigo-500/10 text-foreground"
                    : "border-foreground/12 bg-foreground/[0.02] hover:border-indigo-500/35 hover:bg-indigo-500/[0.04]"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    active ? "bg-indigo-600 text-white" : "bg-foreground/8 text-foreground/60"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">{option}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (task.type === "multi") {
    const selected = answer?.type === "multi" ? answer.selected : [];
    return (
      <div>
        <p className="whitespace-pre-line text-base font-semibold leading-relaxed tracking-tight sm:text-lg">
          {task.prompt}
        </p>
        {task.table && <TaskTable header={task.table.header} rows={task.table.rows} />}
        <p className="mt-2 text-xs text-foreground/50">
          Можно выбрать несколько вариантов. Нажмите на выбранный вариант ещё раз, чтобы снять
          отметку.
        </p>
        <div className="mt-4 flex flex-col gap-2.5" role="group" aria-label="Варианты ответа">
          {task.options.map((option, index) => {
            const active = selected.includes(index);
            return (
              <button
                key={index}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  const next = active
                    ? selected.filter((item) => item !== index)
                    : [...selected, index].sort((a, b) => a - b);
                  onChange({ type: "multi", selected: next });
                }}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm leading-relaxed transition-colors sm:text-[15px] ${
                  active
                    ? "border-indigo-500/60 bg-indigo-500/10 text-foreground"
                    : "border-foreground/12 bg-foreground/[0.02] hover:border-indigo-500/35 hover:bg-indigo-500/[0.04]"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    active ? "bg-indigo-600 text-white" : "bg-foreground/8 text-foreground/60"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">{option}</span>
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] font-bold ${
                    active
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-foreground/20 text-transparent"
                  }`}
                >
                  ✓
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs tabular-nums text-foreground/50">
          Выбрано: {selected.length}
        </p>
      </div>
    );
  }

  if (task.type === "sequence") {
    const order = answer?.type === "sequence" ? answer.order : [];
    return (
      <div>
        <p className="whitespace-pre-line text-base font-semibold leading-relaxed tracking-tight sm:text-lg">
          {task.prompt}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-foreground/50">
          Нажимайте на события в хронологической последовательности. Порядок можно изменить:
          нажмите на уже выбранное событие, чтобы убрать его из последовательности.
        </p>
        <div className="mt-4 flex flex-col gap-2.5" role="group" aria-label="События">
          {task.items.map((item, index) => {
            const itemNumber = index + 1;
            const position = order.indexOf(itemNumber);
            const active = position !== -1;
            return (
              <button
                key={itemNumber}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  const next = active
                    ? order.filter((value) => value !== itemNumber)
                    : [...order, itemNumber];
                  onChange({ type: "sequence", order: next });
                }}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm leading-relaxed transition-colors sm:text-[15px] ${
                  active
                    ? "border-indigo-500/60 bg-indigo-500/10 text-foreground"
                    : "border-foreground/12 bg-foreground/[0.02] hover:border-indigo-500/35 hover:bg-indigo-500/[0.04]"
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground/8 text-xs font-semibold text-foreground/60">
                  {itemNumber}
                </span>
                <span className="min-w-0 flex-1">{item}</span>
                <span
                  className={`flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-2 text-xs font-bold tabular-nums ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "border border-dashed border-foreground/20 text-foreground/30"
                  }`}
                >
                  {active ? position + 1 : "—"}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-foreground/50">
          <span className="tabular-nums">
            {order.length === task.items.length
              ? `Полученная последовательность: ${order.join("")}`
              : `Выбрано событий: ${order.length} из ${task.items.length}`}
          </span>
          {order.length > 0 && (
            <button
              type="button"
              onClick={() => onChange({ type: "sequence", order: [] })}
              className="text-foreground/45 underline-offset-2 transition-colors hover:text-foreground/70 hover:underline"
            >
              Сбросить порядок
            </button>
          )}
        </div>
      </div>
    );
  }

  if (task.type === "matching") {
    const values =
      answer?.type === "matching"
        ? answer.values
        : task.left.map(() => null as number | null);
    return (
      <div>
        <p className="whitespace-pre-line text-base font-semibold leading-relaxed tracking-tight sm:text-lg">
          {task.prompt}
        </p>
        {task.table && <TaskTable header={task.table.header} rows={task.table.rows} />}
        <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_0.95fr]">
          <div className="order-2 flex flex-col gap-2 lg:order-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/45">
              {task.leftTitle}
            </p>
            {task.left.map((item, index) => {
              const value = values[index] ?? null;
              const label = task.leftLabels?.[index] ?? MATCH_LETTERS[index] ?? String(index + 1);
              return (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-3"
                >
                  <span
                    className={`flex h-7 shrink-0 items-center justify-center rounded-lg bg-foreground/8 text-[11px] font-semibold text-foreground/65 ${
                      task.leftLabels ? "min-w-14 px-2" : "w-7"
                    }`}
                  >
                    {label}
                  </span>
                  <span className="min-w-0 flex-1 text-sm leading-relaxed">{item}</span>
                  <select
                    aria-label={`Соответствие для «${label}»`}
                    value={value ?? ""}
                    onChange={(event) => {
                      const raw = event.target.value;
                      const next = [...values];
                      next[index] = raw === "" ? null : Number(raw);
                      onChange({ type: "matching", values: next });
                    }}
                    className={`${selectClass} w-16 shrink-0 py-1.5 pl-2 pr-6 text-center text-sm`}
                  >
                    <option value="">—</option>
                    {task.right.map((_, rightIndex) => (
                      <option key={rightIndex} value={rightIndex + 1}>
                        {rightIndex + 1}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>

          <div className="order-1 lg:order-2">
            <div className="rounded-2xl border border-foreground/10 bg-background/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/45">
                {task.rightTitle}
              </p>
              <ul className="mt-2.5 flex flex-col gap-2">
                {task.right.map((option, index) => (
                  <li key={index} className="flex gap-2.5 text-sm leading-relaxed text-foreground/75">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground/8 text-[11px] font-semibold text-foreground/60">
                      {index + 1}
                    </span>
                    <span className="min-w-0">{option}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] text-foreground/45">
                Выберите номер для каждой позиции слева.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (task.type === "compare") {
    const values = answer?.type === "compare" ? answer.values : {};
    const allChosen = task.features.every((_, index) => {
      const value = values[index + 1];
      return value === "same" || value === "diff";
    });
    return (
      <div>
        <p className="text-base font-semibold leading-relaxed tracking-tight sm:text-lg">
          {task.prompt}
        </p>
        {task.intro && (
          <p className="mt-2 text-sm leading-relaxed text-foreground/60">{task.intro}</p>
        )}
        <div className="mt-5 flex flex-col gap-2.5">
          {task.features.map((feature, index) => {
            const number = index + 1;
            const value = values[number];
            return (
              <div
                key={number}
                className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground/8 text-xs font-semibold text-foreground/60">
                    {number}
                  </span>
                  <span className="text-sm leading-relaxed">{feature}</span>
                </div>
                <div className="grid shrink-0 grid-cols-2 gap-1.5 sm:flex">
                  <button
                    type="button"
                    aria-pressed={value === "same"}
                    onClick={() =>
                      onChange({
                        type: "compare",
                        values: { ...values, [number]: "same" },
                      })
                    }
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      value === "same"
                        ? "border-transparent bg-indigo-600 text-white"
                        : "border-foreground/15 text-foreground/60 hover:bg-foreground/5"
                    }`}
                  >
                    Сходство
                  </button>
                  <button
                    type="button"
                    aria-pressed={value === "diff"}
                    onClick={() =>
                      onChange({
                        type: "compare",
                        values: { ...values, [number]: "diff" },
                      })
                    }
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      value === "diff"
                        ? "border-transparent bg-amber-500 text-white"
                        : "border-foreground/15 text-foreground/60 hover:bg-foreground/5"
                    }`}
                  >
                    Различие
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-foreground/50">
          {allChosen
            ? "Все черты распределены. В экзаменационном бланке ответ записывается последовательностью цифр: сначала сходства, затем различия."
            : "Отметьте каждую черту как «сходство» или «различие»."}
        </p>
      </div>
    );
  }

  if (task.type === "fill") {
    const value = answer?.type === "fill" ? answer.value : "";
    return (
      <div>
        <p className="whitespace-pre-line text-base font-semibold leading-relaxed tracking-tight sm:text-lg">
          {task.prompt}
        </p>
        {task.table && <TaskTable header={task.table.header} rows={task.table.rows} />}
        <label className="mt-4 flex flex-col gap-1.5 text-sm font-medium">
          Ваш ответ
          <input
            type="text"
            value={value}
            onChange={(event) => onChange({ type: "fill", value: event.target.value })}
            placeholder="Введите слово, имя или название"
            autoComplete="off"
            spellCheck={false}
            className={`${inputClass} h-11 rounded-xl text-base`}
          />
        </label>
        <p className="mt-2 text-xs leading-relaxed text-foreground/50">
          Запишите ответ словом или словосочетанием, как в бланке ответов № 1. Регистр букв не
          важен; букву «ё» можно писать как «е».
        </p>
      </div>
    );
  }

  // task.type === "extended"
  const value = answer?.type === "extended" ? answer.value : "";
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  return (
    <div>
      <p className="whitespace-pre-line text-base font-semibold leading-relaxed tracking-tight sm:text-lg">
        {task.prompt}
      </p>
      {task.table && <TaskTable header={task.table.header} rows={task.table.rows} />}
      <label className="mt-4 flex flex-col gap-1.5 text-sm font-medium">
        Ваш развёрнутый ответ
        <textarea
          value={value}
          onChange={(event) => onChange({ type: "extended", value: event.target.value })}
          rows={task.withReadingText ? 6 : 7}
          placeholder="Пишите так, как ответили бы эксперту на бланке ответов № 2…"
          className={`${inputClass} min-h-36 resize-y rounded-2xl px-3.5 py-3 text-sm leading-relaxed`}
        />
      </label>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-foreground/50">
        <span>
          На экзамене ответы на задания части 2 записываются на бланке ответов № 2.
        </span>
        <span className="tabular-nums">{wordCount > 0 ? `Слов: ${wordCount}` : ""}</span>
      </div>
    </div>
  );
}

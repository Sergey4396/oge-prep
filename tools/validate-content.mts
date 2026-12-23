/* eslint-disable @typescript-eslint/no-explicit-any */
// Проверка целостности контента ОГЭ: id пунктов, вопросы, баллы и структура пробного варианта.
// Запуск: npm run check:content (нужен Node 22.18+ / 24+ с поддержкой TypeScript из коробки).
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/content/obschestvo");
const secFiles = [
  "sections/01-chelovek.ts","sections/02-obshchestvo.ts","sections/03-kultura.ts","sections/04-ekonomika.ts",
  "sections/05-sotsialnye-otnosheniya.ts","sections/06-politika.ts","sections/07-grazhdanin-i-gosudarstvo.ts","sections/08-pravo.ts",
];
const qFiles = [
  "questions/01-chelovek.ts","questions/02-obshchestvo.ts","questions/03-kultura.ts","questions/04-ekonomika.ts",
  "questions/05-sotsialnye-otnosheniya.ts","questions/06-politika.ts","questions/07-grazhdanin.ts","questions/08-pravo.ts",
];
const errors: string[] = [];
const sections = [];
for (const f of secFiles) {
  const mod = await import(pathToFileURL(path.join(root, f)).href);
  const sec = Object.values(mod)[0] as any;
  sections.push(sec);
}
const secSlugs = new Set<string>();
const itemIds = new Set<string>();
let totalItems = 0;
for (const sec of sections) {
  if (secSlugs.has(sec.slug)) errors.push(`dup slug ${sec.slug}`);
  secSlugs.add(sec.slug);
  for (const item of sec.items) {
    totalItems++;
    if (itemIds.has(item.id)) errors.push(`dup item ${item.id}`);
    itemIds.add(item.id);
    if (!item.title?.trim()) errors.push(`empty title ${item.id}`);
    if (!Array.isArray(item.summary) || item.summary.length === 0) errors.push(`empty summary ${item.id}`);
    if (!item.hint?.trim()) errors.push(`item ${item.id}: no exam hint`);
    if (!Array.isArray(item.terms) || item.terms.length === 0) errors.push(`item ${item.id}: no terms`);
    if (!item.id.startsWith(`${sec.code}.`)) errors.push(`item ${item.id} wrong section code ${sec.code}`);
  }
  console.log(`Section ${sec.code}: ${sec.slug} (${sec.items.length} items)`);
}
console.log("TOTAL ITEMS:", totalItems);
const questions = [];
for (const f of qFiles) {
  const mod = await import(pathToFileURL(path.join(root, f)).href);
  questions.push(...(Object.values(mod)[0] as any[]));
}
const qIds = new Set<string>();
const perSection: Record<string, number> = {};
for (const q of questions) {
  if (qIds.has(q.id)) errors.push(`dup question ${q.id}`);
  qIds.add(q.id);
  const sec = sections.find((s) => s.slug === q.section);
  if (!sec) { errors.push(`question ${q.id}: unknown section ${q.section}`); continue; }
  if (!sec.items.some((i: any) => i.id === q.itemId)) errors.push(`question ${q.id}: item ${q.itemId} not in ${q.section}`);
  if (!Array.isArray(q.options) || q.options.length !== 4) errors.push(`question ${q.id}: expected 4 options`);
  if (new Set(q.options).size !== q.options.length) errors.push(`question ${q.id}: duplicate options`);
  if (typeof q.correct !== "number" || q.correct < 0 || q.correct >= q.options.length) errors.push(`question ${q.id}: bad correct ${q.correct}`);
  if (!q.explanation?.trim()) errors.push(`question ${q.id}: no explanation`);
  if (!q.prompt?.trim()) errors.push(`question ${q.id}: no prompt`);
  perSection[q.section] = (perSection[q.section] ?? 0) + 1;
}
console.log("TOTAL QUESTIONS:", questions.length, perSection);

const examMod = await import(pathToFileURL(path.join(root, "exam.ts")).href);
const exam = (Object.values(examMod)[0] as any);
const tasks = exam.tasks as any[];
let sum = 0; let autoSum = 0; let extSum = 0;
const nums = new Set<number>();
for (const t of tasks) {
  if (nums.has(t.number)) errors.push(`dup task ${t.number}`);
  nums.add(t.number);
  sum += t.points;
  if (t.type === "extended") extSum += t.points; else autoSum += t.points;
  if (!secSlugs.has(t.section)) errors.push(`task ${t.number}: unknown section ${t.section}`);
  if (t.type === "choice") {
    if (!Array.isArray(t.options) || t.correct < 0 || t.correct >= t.options.length) errors.push(`task ${t.number}: bad choice`);
  } else if (t.type === "matching") {
    if (t.correct.length !== t.left.length) errors.push(`task ${t.number}: matching length`);
    for (const c of t.correct) if (c < 1 || c > t.right.length) errors.push(`task ${t.number}: bad match ${c}`);
  } else if (t.type === "compare") {
    const all = [...t.same, ...t.diff].sort((a,b)=>a-b).join(",");
    const expected = t.features.map((_: any, i: number) => i+1).join(",");
    if (all !== expected) errors.push(`task ${t.number}: compare sets ${all} vs ${expected}`);
  } else if (t.type === "fill") {
    if (!t.accepted?.length) errors.push(`task ${t.number}: no accepted`);
  } else if (t.type === "extended") {
    if (!t.reference?.length) errors.push(`task ${t.number}: no reference`);
    if (!t.criteria?.length) errors.push(`task ${t.number}: no criteria`);
    if (t.criteria[0].points !== t.points) errors.push(`task ${t.number}: first criterion ${t.criteria[0].points} != ${t.points}`);
    if (t.criteria[t.criteria.length-1].points !== 0) errors.push(`task ${t.number}: no zero criterion`);
    const scores = t.criteria.map((c: any) => c.points);
    if (new Set(scores).size !== scores.length) errors.push(`task ${t.number}: dup criteria scores`);
    if (t.withReadingText && !exam.readingText) errors.push(`task ${t.number}: no reading text`);
  } else errors.push(`task ${t.number}: unknown type ${t.type}`);
}
for (let n = 1; n <= 24; n++) if (!nums.has(n)) errors.push(`missing task ${n}`);
console.log("EXAM:", { tasks: tasks.length, sum, autoSum, extSum, maxPoints: exam.maxPoints });
if (tasks.length !== 24) errors.push(`exam tasks ${tasks.length} != 24`);
if (sum !== exam.maxPoints) errors.push(`sum ${sum} != maxPoints ${exam.maxPoints}`);
if (exam.maxPoints !== 37) errors.push(`maxPoints ${exam.maxPoints} != 37`);
if (autoSum !== 17) errors.push(`autoSum ${autoSum} != 17`);
if (extSum !== 20) errors.push(`extSum ${extSum} != 20`);
const covered = new Set<number>();
for (const b of exam.scale) for (let p = b.min; p <= b.max; p++) { if (covered.has(p)) errors.push(`scale overlap ${p}`); covered.add(p); }
for (let p = 0; p <= exam.maxPoints; p++) if (!covered.has(p)) errors.push(`scale missing ${p}`);
const extNums = tasks.filter(t => t.type === "extended").map(t => t.number).sort((a,b)=>a-b).join(",");
if (extNums !== "1,5,6,12,21,22,23,24") errors.push(`extended task numbers: ${extNums}`);
// Шкала Рособрнадзора на 2026 год (письмо от 25.02.2026 № 02-20).
const scaleStr = [...exam.scale].sort((a, b) => a.grade - b.grade).map((b) => `${b.grade}:${b.min}-${b.max}`).join("|");
if (scaleStr !== "2:0-13|3:14-23|4:24-31|5:32-37") errors.push(`unexpected 2026 scale: ${scaleStr}`);
const fill20 = tasks.find((t) => t.number === 20);
if (!fill20?.accepted?.includes("распоряжение")) errors.push("task 20: expected answer «распоряжение»");

if (errors.length) { console.error("ERRORS:\n" + errors.join("\n")); process.exit(1); }
console.log("ALL CONTENT CHECKS PASSED");

/* eslint-disable @typescript-eslint/no-explicit-any */
// Проверка целостности контента ОГЭ по всем предметам: id пунктов, вопросы,
// типы заданий, баллы и структура пробных вариантов.
// Запуск: npm run check:content (нужен Node 22.18+ / 24+ с поддержкой TypeScript из коробки).
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/content");
const load = async (rel: string) => {
  const mod = await import(pathToFileURL(path.join(root, rel)).href);
  return Object.values(mod)[0] as any;
};

const subjects: Array<{
  id: string;
  title: string;
  sectionFiles: string[];
  questionFiles: string[];
  examFile: string;
  minItems: number;
  scale: string;
  autoPoints: number;
  extendedPoints: number;
  extendedNumbers: string;
}> = [
  {
    id: "obshchestvo",
    title: "Обществознание",
    sectionFiles: [
      "obschestvo/sections/01-chelovek.ts",
      "obschestvo/sections/02-obshchestvo.ts",
      "obschestvo/sections/03-kultura.ts",
      "obschestvo/sections/04-ekonomika.ts",
      "obschestvo/sections/05-sotsialnye-otnosheniya.ts",
      "obschestvo/sections/06-politika.ts",
      "obschestvo/sections/07-grazhdanin-i-gosudarstvo.ts",
      "obschestvo/sections/08-pravo.ts",
    ],
    questionFiles: [
      "obschestvo/questions/01-chelovek.ts",
      "obschestvo/questions/02-obshchestvo.ts",
      "obschestvo/questions/03-kultura.ts",
      "obschestvo/questions/04-ekonomika.ts",
      "obschestvo/questions/05-sotsialnye-otnosheniya.ts",
      "obschestvo/questions/06-politika.ts",
      "obschestvo/questions/07-grazhdanin.ts",
      "obschestvo/questions/08-pravo.ts",
    ],
    examFile: "obschestvo/exam.ts",
    minItems: 78,
    scale: "2:0-13|3:14-23|4:24-31|5:32-37",
    autoPoints: 17,
    extendedPoints: 20,
    extendedNumbers: "1,5,6,12,21,22,23,24",
  },
  {
    id: "istoriya",
    title: "История",
    sectionFiles: [
      "istoriya/sections/01-rus.ts",
      "istoriya/sections/02-russia-xvi-xvii.ts",
      "istoriya/sections/03-imperiya-xviii.ts",
      "istoriya/sections/04-imperiya-xix.ts",
      "istoriya/sections/05-vseobshchaya-istoriya.ts",
    ],
    questionFiles: [
      "istoriya/questions/01-rus.ts",
      "istoriya/questions/02-russia-xvi-xvii.ts",
      "istoriya/questions/03-imperiya-xviii.ts",
      "istoriya/questions/04-imperiya-xix.ts",
      "istoriya/questions/05-vseobshchaya.ts",
    ],
    examFile: "istoriya/exam.ts",
    minItems: 61,
    // Шкала Рособрнадзора на 2026 год (письмо от 25.02.2026 № 02-20).
    scale: "2:0-10|3:11-20|4:21-29|5:30-37",
    autoPoints: 21,
    extendedPoints: 16,
    extendedNumbers: "18,19,20,21,22,23,24",
  },
];

const errors: string[] = [];
let totalItems = 0;
let totalQuestions = 0;

for (const meta of subjects) {
  const sections: any[] = [];
  for (const file of meta.sectionFiles) {
    sections.push(await load(file));
  }

  const slugs = new Set<string>();
  const itemIds = new Set<string>();
  let subjectItems = 0;
  for (const sec of sections) {
    if (slugs.has(sec.slug)) errors.push(`[${meta.id}] dup section slug ${sec.slug}`);
    slugs.add(sec.slug);
    for (const item of sec.items) {
      subjectItems += 1;
      if (itemIds.has(item.id)) errors.push(`[${meta.id}] dup item ${item.id}`);
      itemIds.add(item.id);
      if (!item.title?.trim()) errors.push(`[${meta.id}] empty title ${item.id}`);
      if (!Array.isArray(item.summary) || item.summary.length === 0) errors.push(`[${meta.id}] empty summary ${item.id}`);
      if (!item.hint?.trim()) errors.push(`[${meta.id}] item ${item.id}: no exam hint`);
      if (!Array.isArray(item.terms) || item.terms.length === 0) errors.push(`[${meta.id}] item ${item.id}: no terms`);
      if (!item.id.startsWith(`${sec.code}.`)) errors.push(`[${meta.id}] item ${item.id} wrong section code ${sec.code}`);
    }
  }
  totalItems += subjectItems;

  const questions: any[] = [];
  for (const file of meta.questionFiles) {
    questions.push(...((await load(file)) as any[]));
  }
  totalQuestions += questions.length;

  const qIds = new Set<string>();
  const perSection: Record<string, number> = {};
  for (const q of questions) {
    if (qIds.has(q.id)) errors.push(`[${meta.id}] dup question ${q.id}`);
    qIds.add(q.id);
    const sec = sections.find((s) => s.slug === q.section);
    if (!sec) {
      errors.push(`[${meta.id}] question ${q.id}: unknown section ${q.section}`);
      continue;
    }
    if (!sec.items.some((i: any) => i.id === q.itemId)) {
      errors.push(`[${meta.id}] question ${q.id}: item ${q.itemId} not in ${q.section}`);
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) errors.push(`[${meta.id}] question ${q.id}: expected 4 options`);
    if (new Set(q.options.map((o: string) => o.toLowerCase())).size !== q.options.length) errors.push(`[${meta.id}] question ${q.id}: duplicate options`);
    if (typeof q.correct !== "number" || q.correct < 0 || q.correct >= q.options.length) errors.push(`[${meta.id}] question ${q.id}: bad correct ${q.correct}`);
    if (!q.explanation?.trim()) errors.push(`[${meta.id}] question ${q.id}: no explanation`);
    if (!q.prompt?.trim()) errors.push(`[${meta.id}] question ${q.id}: no prompt`);
    // Правильный ответ не должен повторяться в вопросе (например, год в вопросе и в ответе).
    const correctOption = q.options[q.correct] ?? "";
    const answerYears = correctOption.match(/\b(1[0-9]{3}|20[0-9]{2})\b/g) ?? [];
    for (const year of answerYears) {
      if (new RegExp(`(^|\\D)${year}(\\D|$)`).test(q.prompt)) {
        errors.push(`[${meta.id}] question ${q.id}: prompt repeats year ${year} from the correct option`);
      }
    }
    const norm = (value: string) => value.toLowerCase().replace(/[«»"'(),.:;!?–—-]/g, " ").replace(/\s+/g, " ").trim();
    const correctNorm = norm(correctOption);
    if (correctNorm.length >= 8 && norm(q.prompt).includes(correctNorm)) {
      errors.push(`[${meta.id}] question ${q.id}: correct option is contained in prompt`);
    }
    perSection[q.section] = (perSection[q.section] ?? 0) + 1;
  }
  for (const sec of sections) {
    if (!perSection[sec.slug]) errors.push(`[${meta.id}] section ${sec.slug} has no questions`);
  }

  const exam = await load(meta.examFile);
  const tasks = exam.tasks as any[];
  let sum = 0;
  let autoSum = 0;
  let extSum = 0;
  const nums = new Set<number>();
  for (const t of tasks) {
    if (nums.has(t.number)) errors.push(`[${meta.id}] dup task ${t.number}`);
    nums.add(t.number);
    sum += t.points;
    if (t.type === "extended") extSum += t.points;
    else autoSum += t.points;
    if (!slugs.has(t.section)) errors.push(`[${meta.id}] task ${t.number}: unknown section ${t.section}`);
    if (t.itemId && !itemIds.has(t.itemId)) errors.push(`[${meta.id}] task ${t.number}: unknown item ${t.itemId}`);
    if (t.type === "extended") {
      if (!t.reference?.length) errors.push(`[${meta.id}] task ${t.number}: no reference`);
      if (!t.criteria?.length) errors.push(`[${meta.id}] task ${t.number}: no criteria`);
      if (t.criteria[0]?.points !== t.points) errors.push(`[${meta.id}] task ${t.number}: first criterion ${t.criteria[0]?.points} != ${t.points}`);
      if (t.criteria[t.criteria.length - 1]?.points !== 0) errors.push(`[${meta.id}] task ${t.number}: no zero criterion`);
      if (new Set(t.criteria.map((c: any) => c.points)).size !== t.criteria.length) errors.push(`[${meta.id}] task ${t.number}: dup criteria scores`);
      if (t.withReadingText && !exam.readingText) errors.push(`[${meta.id}] task ${t.number}: no reading text`);
    } else if (t.type === "choice") {
      if (!Array.isArray(t.options) || t.options.length < 2) errors.push(`[${meta.id}] task ${t.number}: bad choice options`);
      if (t.correct < 0 || t.correct >= t.options.length) errors.push(`[${meta.id}] task ${t.number}: bad choice correct`);
    } else if (t.type === "multi") {
      if (!Array.isArray(t.options) || t.options.length < 2) errors.push(`[${meta.id}] task ${t.number}: bad multi options`);
      if (!Array.isArray(t.correct) || t.correct.length === 0) errors.push(`[${meta.id}] task ${t.number}: no multi correct`);
      if (new Set(t.correct).size !== t.correct.length) errors.push(`[${meta.id}] task ${t.number}: dup multi correct`);
      for (const c of t.correct ?? []) if (c < 0 || c >= t.options.length) errors.push(`[${meta.id}] task ${t.number}: multi index ${c}`);
    } else if (t.type === "sequence") {
      if (!Array.isArray(t.items) || t.items.length < 2) errors.push(`[${meta.id}] task ${t.number}: bad sequence items`);
      const expected = t.items.map((_: any, i: number) => i + 1).join(",");
      const got = [...(t.correct ?? [])].sort((a, b) => a - b).join(",");
      if (got !== expected) errors.push(`[${meta.id}] task ${t.number}: sequence is not a permutation`);
    } else if (t.type === "matching") {
      if (!Array.isArray(t.left) || t.left.length < 2) errors.push(`[${meta.id}] task ${t.number}: bad matching left`);
      if (!Array.isArray(t.right) || t.right.length < 2) errors.push(`[${meta.id}] task ${t.number}: bad matching right`);
      if (t.correct?.length !== t.left?.length) errors.push(`[${meta.id}] task ${t.number}: matching length`);
      if (t.leftLabels && t.leftLabels.length !== t.left.length) errors.push(`[${meta.id}] task ${t.number}: leftLabels length`);
      for (const c of [...(t.correct ?? []), ...((t.alternateCorrect ?? []).flat())]) {
        if (c < 1 || c > t.right.length) errors.push(`[${meta.id}] task ${t.number}: bad match ${c}`);
      }
      for (const alt of t.alternateCorrect ?? []) {
        if (alt.length !== t.left.length) errors.push(`[${meta.id}] task ${t.number}: alternateCorrect length`);
      }
    } else if (t.type === "compare") {
      const all = [...t.same, ...t.diff].sort((a, b) => a - b).join(",");
      const expected = t.features.map((_: any, i: number) => i + 1).join(",");
      if (all !== expected) errors.push(`[${meta.id}] task ${t.number}: compare sets ${all} vs ${expected}`);
    } else if (t.type === "fill") {
      if (!t.accepted?.length) errors.push(`[${meta.id}] task ${t.number}: no accepted`);
    } else {
      errors.push(`[${meta.id}] task ${t.number}: unknown type ${t.type}`);
    }
  }
  for (let n = 1; n <= 24; n += 1) if (!nums.has(n)) errors.push(`[${meta.id}] missing task ${n}`);
  if (tasks.length !== 24) errors.push(`[${meta.id}] exam tasks ${tasks.length} != 24`);
  if (sum !== exam.maxPoints) errors.push(`[${meta.id}] sum ${sum} != maxPoints ${exam.maxPoints}`);
  if (exam.maxPoints !== 37) errors.push(`[${meta.id}] maxPoints ${exam.maxPoints} != 37`);
  if (autoSum !== meta.autoPoints) errors.push(`[${meta.id}] autoSum ${autoSum} != ${meta.autoPoints}`);
  if (extSum !== meta.extendedPoints) errors.push(`[${meta.id}] extSum ${extSum} != ${meta.extendedPoints}`);
  const extNums = tasks.filter((t) => t.type === "extended").map((t) => t.number).sort((a, b) => a - b).join(",");
  if (extNums !== meta.extendedNumbers) errors.push(`[${meta.id}] extended task numbers: ${extNums} != ${meta.extendedNumbers}`);
  const scaleStr = [...exam.scale].sort((a, b) => a.grade - b.grade).map((b) => `${b.grade}:${b.min}-${b.max}`).join("|");
  if (scaleStr !== meta.scale) errors.push(`[${meta.id}] unexpected 2026 scale: ${scaleStr}`);
  const covered = new Set<number>();
  for (const b of exam.scale) for (let p = b.min; p <= b.max; p += 1) {
    if (covered.has(p)) errors.push(`[${meta.id}] scale overlap ${p}`);
    covered.add(p);
  }
  for (let p = 0; p <= exam.maxPoints; p += 1) if (!covered.has(p)) errors.push(`[${meta.id}] scale missing ${p}`);
  if (!exam.notes?.length) errors.push(`[${meta.id}] exam has no notes`);

  console.log(
    `[${meta.id}] ${meta.title}: разделов ${sections.length}, пунктов ${subjectItems}, вопросов ${questions.length}; ` +
      `экзамен: 24 задания, ${sum} баллов (часть 1 — ${autoSum}, часть 2 — ${extSum}), шкала ${scaleStr}`,
  );
  console.log(`  вопросы по разделам: ${JSON.stringify(perSection)}`);
}

if (totalItems < 139) errors.push(`total items ${totalItems} < 139`);
if (totalQuestions < 150) errors.push(`total questions ${totalQuestions} < 150`);

// Тренажёр по датам истории: уникальные даты и события, корректные ссылки на пункты.
const dates: any[] = await load("istoriya/dates.ts");
if (!Array.isArray(dates) || dates.length < 60) errors.push(`[istoriya] dates: expected at least 60 entries, got ${dates?.length}`);
const dateIds = new Set<string>();
const dateStrings = new Set<string>();
const dateEvents = new Set<string>();
const dateSections: Record<string, number> = {};
const dateSectionFiles: Record<string, string> = {
  "ot-rusi-k-rossii": "istoriya/sections/01-rus.ts",
  "russia-v-xvi-xvii": "istoriya/sections/02-russia-xvi-xvii.ts",
  "rossiyskaya-imperiya-xviii": "istoriya/sections/03-imperiya-xviii.ts",
  "rossiyskaya-imperiya-xix-nachalo-xx": "istoriya/sections/04-imperiya-xix.ts",
  "vseobshchaya-istoriya": "istoriya/sections/05-vseobshchaya-istoriya.ts",
};
const dateSectionsData = new Map<string, any>();
for (const [slug, file] of Object.entries(dateSectionFiles)) dateSectionsData.set(slug, await load(file));
for (const entry of dates ?? []) {
  if (!entry.id?.trim()) errors.push(`[istoriya] date: empty id`);
  if (dateIds.has(entry.id)) errors.push(`[istoriya] date: dup id ${entry.id}`);
  dateIds.add(entry.id);
  if (!entry.date?.trim()) errors.push(`[istoriya] date ${entry.id}: empty date`);
  if (!entry.event?.trim()) errors.push(`[istoriya] date ${entry.id}: empty event`);
  if (dateStrings.has(entry.date)) errors.push(`[istoriya] date ${entry.id}: duplicate date value «${entry.date}»`);
  dateStrings.add(entry.date);
  if (dateEvents.has(entry.event)) errors.push(`[istoriya] date ${entry.id}: duplicate event`);
  dateEvents.add(entry.event);
  const sec = dateSectionsData.get(entry.section);
  if (!sec) {
    errors.push(`[istoriya] date ${entry.id}: unknown section ${entry.section}`);
    continue;
  }
  if (!sec.items.some((item: any) => item.id === entry.itemId)) {
    errors.push(`[istoriya] date ${entry.id}: item ${entry.itemId} not in ${entry.section}`);
  }
  // В событии не должно быть года — иначе вопрос «Какая дата соответствует событию?» подсказывает ответ.
  if (/\b(1[0-9]{3}|20[0-9]{2})\b/.test(entry.event)) {
    errors.push(`[istoriya] date ${entry.id}: event contains a year: «${entry.event}»`);
  }
  dateSections[entry.section] = (dateSections[entry.section] ?? 0) + 1;
}
for (const slug of Object.keys(dateSectionFiles)) {
  if ((dateSections[slug] ?? 0) < 5) errors.push(`[istoriya] dates: too few entries for section ${slug} (${dateSections[slug] ?? 0})`);
}
console.log(`[istoriya] даты: ${dates.length} записей; по разделам: ${JSON.stringify(dateSections)}`);

if (errors.length) {
  console.error("ERRORS:\n" + errors.join("\n"));
  process.exit(1);
}
console.log(`ALL CONTENT CHECKS PASSED (предметов: ${subjects.length}, пунктов: ${totalItems}, вопросов: ${totalQuestions})`);

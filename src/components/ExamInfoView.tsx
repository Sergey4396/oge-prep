import Link from "next/link";
import PageShell from "@/components/PageShell";
import {
  ArrowRightIcon,
  BookIcon,
  CheckIcon,
  ClockIcon,
  ExamIcon,
  InfoIcon,
  LightbulbIcon,
  SparklesIcon,
} from "@/components/icons";
import { EXAM_INFO, MAIN_EXAM, OBSHCHESTVO_SECTIONS, OBSHCHESTVO_SUBJECT, SUBJECT } from "@/content/obschestvo";
import { sectionHrefFor } from "@/lib/progress";
import { primaryButtonClass, secondaryButtonClass } from "@/lib/styles";

const TASK_TYPES = [
  {
    numbers: "2–4, 7–11, 13, 14, 16–18",
    kind: "Выбор одного правильного ответа из четырёх",
    points: "1 балл",
    check: "Автоматически",
  },
  {
    numbers: "15",
    kind: "Установление соответствия, ответ — последовательность цифр",
    points: "2 балла; 1 балл — если неверна одна позиция",
    check: "Автоматически",
  },
  {
    numbers: "19",
    kind: "Сравнение: черты сходства и различия, ответ — последовательность цифр",
    points: "1 балл",
    check: "Автоматически",
  },
  {
    numbers: "20",
    kind: "Заполнение пропуска в таблице: слово или словосочетание",
    points: "1 балл",
    check: "Автоматически",
  },
  {
    numbers: "1, 6, 21, 22, 24",
    kind: "Развёрнутый ответ: понятия и их смысл, задачи, план и работа с текстом",
    points: "до 2 баллов",
    check: "По критериям",
  },
  {
    numbers: "5, 23",
    kind: "Развёрнутый ответ: анализ фотографии (5), примеры (23)",
    points: "до 3 баллов",
    check: "По критериям",
  },
  {
    numbers: "12",
    kind: "Развёрнутый ответ: анализ диаграммы или таблицы, выводы и предположения",
    points: "до 4 баллов",
    check: "По критериям",
  },
];

const TIPS = [
  {
    title: "Распределите 180 минут",
    text: "Около 60–70 минут на задания части 1, 90–100 минут на развёрнутые ответы и 5–10 минут на проверку бланков. Не застревайте на одном задании дольше 4–5 минут.",
  },
  {
    title: "Сначала исключайте лишнее",
    text: "В заданиях с выбором ответа отбросьте варианты, которые явно противоречат обществоведческим знаниям или условию. Из двух оставшихся выбирайте тот, который точнее отвечает на вопрос.",
  },
  {
    title: "Задание 1: понятия и смысл",
    text: "Из пяти понятий выберите два, которые относятся к одной теме из задания. Затем раскройте смысл хотя бы одного из них одним-двумя предложениями: сначала родовое понятие, затем существенный признак.",
  },
  {
    title: "Задания 5 и 12: отвечайте на каждый вопрос",
    text: "Сосчитайте, сколько вопросов в задании, и дайте ответ на каждый отдельным предложением или абзацем. В задании 12 обязательно сформулируйте вывод о сходстве, вывод о различии и предположения о причинах.",
  },
  {
    title: "Задания 21–24: работа с текстом",
    text: "План в задании 21 — 3–5 пунктов, каждый отражает законченный смысловой фрагмент. В 22 отвечайте строго по тексту, в 23 приводите конкретные примеры, в 24 — два самостоятельных суждения с опорой на текст и знания.",
  },
  {
    title: "Пишите развёрнуто",
    text: "Эксперт оценивает ответ по критериям и может зачесть отдельные верные элементы, даже если ответ неполный. Не оставляйте развёрнутые задания пустыми: сформулируйте хотя бы то, в чём уверены.",
  },
];

export default function ExamInfoView() {
  return (
    <PageShell active="info" subjectId="obshchestvo">
      <div className="oge-rise">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-700 dark:text-sky-300">
          <InfoIcon className="h-3.5 w-3.5" />
          Об экзамене · {SUBJECT.year}
        </span>
        <h1 className="mt-4 max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          ОГЭ по обществознанию: как устроен экзамен
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-foreground/65 sm:text-base">
          Всё, что нужно знать о структуре работы 2026 года: сколько заданий и баллов, какие
          темы проверяются, как оценивается каждая часть и на что обратить внимание при
          подготовке.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-foreground/10 bg-background/75 p-4">
            <ExamIcon className="h-5 w-5 text-violet-600 dark:text-violet-300" />
            <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight">
              {EXAM_INFO.tasksTotal}
            </p>
            <p className="text-xs text-foreground/50">задания</p>
          </div>
          <div className="rounded-2xl border border-foreground/10 bg-background/75 p-4">
            <ClockIcon className="h-5 w-5 text-sky-600 dark:text-sky-300" />
            <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight">
              {EXAM_INFO.minutes} мин
            </p>
            <p className="text-xs text-foreground/50">на выполнение</p>
          </div>
          <div className="rounded-2xl border border-foreground/10 bg-background/75 p-4">
            <SparklesIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />
            <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight">
              {EXAM_INFO.maxPoints}
            </p>
            <p className="text-xs text-foreground/50">первичных баллов</p>
          </div>
          <div className="rounded-2xl border border-foreground/10 bg-background/75 p-4">
            <BookIcon className="h-5 w-5 text-amber-600 dark:text-amber-300" />
            <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight">
              {OBSHCHESTVO_SECTIONS.length}
            </p>
            <p className="text-xs text-foreground/50">разделов кодификатора</p>
          </div>
        </div>

        {/* ===================== Структура ===================== */}
        <section className="mt-8" aria-labelledby="structure-title">
          <h2 id="structure-title" className="text-xl font-semibold tracking-tight">
            Структура работы
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-foreground/60">
            В 2026 году структура и содержание КИМ не изменились по сравнению с 2025 годом;
            уточнена система оценивания заданий 5 и 12. Работа состоит из двух частей.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold">Часть 1 · краткий ответ</h3>
                <span className="rounded-full bg-indigo-500/12 px-2.5 py-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                  {EXAM_INFO.shortTasks} заданий · {EXAM_INFO.shortPoints} баллов
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-foreground/65">
                Задания 2–4, 7–11, 13–20. Ответы записываются в бланк ответов № 1: одна цифра,
                последовательность цифр или слово (словосочетание). Проверяются
                автоматически.
              </p>
              <ul className="mt-3 flex flex-col gap-1.5 text-xs leading-relaxed text-foreground/60">
                <li>• 13 заданий с выбором одного ответа из четырёх — по 1 баллу</li>
                <li>• задание 15 на соответствие — до 2 баллов</li>
                <li>• задания 19 и 20 — по 1 баллу</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.04] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold">Часть 2 · развёрнутый ответ</h3>
                <span className="rounded-full bg-violet-500/12 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:text-violet-300">
                  {EXAM_INFO.extendedTasks} заданий · {EXAM_INFO.extendedPoints} баллов
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-foreground/65">
                Задания 1, 5, 6, 12, 21–24. Ответы записываются на бланке ответов № 2 и
                оцениваются экспертами по специальным критериям.
              </p>
              <ul className="mt-3 flex flex-col gap-1.5 text-xs leading-relaxed text-foreground/60">
                <li>• задание 1 — понятия и их смысл — до 2 баллов</li>
                <li>• задание 5 — анализ фотографии — до 3 баллов</li>
                <li>• задание 6 — задача по экономике — до 2 баллов</li>
                <li>• задание 12 — анализ диаграммы или таблицы — до 4 баллов</li>
                <li>• задания 21–24 — работа с текстом — 2 + 2 + 3 + 2 балла</li>
              </ul>
            </div>
          </div>
        </section>

        {/* ===================== Типы заданий ===================== */}
        <section className="mt-8" aria-labelledby="types-title">
          <h2 id="types-title" className="text-xl font-semibold tracking-tight">
            Типы заданий и оценивание
          </h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-foreground/10">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-foreground/[0.04] text-xs text-foreground/55">
                  <th className="px-4 py-3 font-medium">№ задания</th>
                  <th className="px-4 py-3 font-medium">Что нужно сделать</th>
                  <th className="px-4 py-3 font-medium">Максимум</th>
                  <th className="px-4 py-3 font-medium">Проверка</th>
                </tr>
              </thead>
              <tbody>
                {TASK_TYPES.map((row) => (
                  <tr key={row.numbers} className="border-t border-foreground/10 align-top">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-foreground/80">
                      {row.numbers}
                    </td>
                    <td className="px-4 py-3 leading-relaxed text-foreground/70">{row.kind}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-foreground/70">{row.points}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          row.check === "Автоматически"
                            ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                            : "bg-violet-500/12 text-violet-700 dark:text-violet-300"
                        }`}
                      >
                        {row.check}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-foreground/45">
            В демоверсии задание 5 дано с фотографией, задание 12 — с диаграммой. В пробном
            экзамене на сайте задание 5 представлено словесным описанием фотографии, а
            задание 12 — таблицей с теми же результатами опроса.
          </p>
        </section>

        {/* ===================== Разделы ===================== */}
        <section className="mt-8" aria-labelledby="sections-title">
          <h2 id="sections-title" className="text-xl font-semibold tracking-tight">
            Какие темы проверяются
          </h2>
          <p className="mt-1 text-sm text-foreground/60">
            Кодификатор включает {OBSHCHESTVO_SECTIONS.length} разделов. В каждом варианте
            задания охватывают все основные содержательные линии курса.
          </p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {OBSHCHESTVO_SECTIONS.map((section) => (
              <Link
                key={section.slug}
                href={sectionHrefFor(OBSHCHESTVO_SUBJECT, section.slug)}
                className="group flex items-start gap-3 rounded-2xl border border-foreground/10 bg-background/70 p-4 transition-colors hover:border-foreground/25 hover:bg-foreground/[0.025]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-foreground/[0.05] text-xs font-bold tabular-nums text-foreground/60">
                  {String(section.code).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug tracking-tight">
                    {section.title}
                  </span>
                  <span className="mt-1 block text-[11px] text-foreground/50">
                    {section.examTasks} · {section.items.length} пунктов
                  </span>
                </span>
                <ArrowRightIcon className="mt-1 h-4 w-4 shrink-0 text-foreground/30 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground/60" />
              </Link>
            ))}
          </div>
        </section>

        {/* ===================== Шкала ===================== */}
        <section className="mt-8" aria-labelledby="scale-title">
          <h2 id="scale-title" className="text-xl font-semibold tracking-tight">
            Шкала перевода баллов
          </h2>
          <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1.1fr]">
            <div className="rounded-2xl border border-foreground/10 bg-background/75 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-foreground/45">
                Шкала Рособрнадзора на 2026 год
              </p>
              <div className="mt-3 flex flex-col gap-1.5">
                {[...MAIN_EXAM.scale].reverse().map((band) => (
                  <div
                    key={band.grade}
                    className="flex items-center justify-between gap-4 rounded-xl border border-foreground/8 bg-foreground/[0.02] px-3.5 py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          band.grade === 5
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : band.grade === 4
                              ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                              : band.grade === 3
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {band.grade}
                      </span>
                      Оценка «{band.grade}»
                    </span>
                    <span className="font-medium tabular-nums text-foreground/70">
                      {band.min}–{band.max} баллов
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-foreground/45">
                Шкала соответствует рекомендациям Рособрнадзора на 2026 год (письмо от
                25.02.2026 № 02-20). Региональные органы управления образованием вправе
                уточнять границы отметок — перед экзаменом проверьте местный порядок.
                Рекомендуемый минимальный балл для отбора в профильные классы — 29.
              </p>
            </div>
            <div className="rounded-2xl border border-foreground/10 bg-background/75 p-5">
              <div className="flex items-center gap-2">
                <LightbulbIcon className="h-5 w-5 text-amber-600 dark:text-amber-300" />
                <h3 className="text-base font-semibold">На что обратить внимание</h3>
              </div>
              <ul className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed text-foreground/70">
                <li className="flex gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    «Дорогие» задания части 2: задание 12 — 4 балла, задания 5 и 23 — по 3
                    балла. Даже частичный ответ может принести баллы.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    Задание 15 оценивается частично: одна ошибка в последовательности — всё
                    равно 1 балл.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    В заданиях 15, 19 и 20 ответ записывается без пробелов, запятых и других
                    символов.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    Развёрнутые ответы без опоры на текст или без примеров оцениваются ниже:
                    следите за числом требуемых элементов («назовите два», «приведите три
                    примера»).
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* ===================== Советы ===================== */}
        <section className="mt-8" aria-labelledby="tips-title">
          <h2 id="tips-title" className="text-xl font-semibold tracking-tight">
            Как выполнять задания
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {TIPS.map((tip, index) => (
              <div
                key={tip.title}
                className="rounded-2xl border border-foreground/10 bg-background/75 p-5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-500/12 text-xs font-bold text-sky-700 dark:text-sky-300">
                    {index + 1}
                  </span>
                  <h3 className="text-sm font-semibold tracking-tight">{tip.title}</h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-foreground/65">{tip.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ===================== Источники и CTA ===================== */}
        <section className="mt-8 rounded-3xl border border-foreground/10 bg-background/80 p-6 sm:p-7">
          <h2 className="text-lg font-semibold tracking-tight">Официальные документы</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-foreground/65">
            Структура, темы и критерии на сайте сверены со спецификацией, кодификатором и
            демонстрационным вариантом ОГЭ 2026 года по обществознанию, опубликованными
            Федеральным институтом педагогических измерений (ФИПИ). Перед экзаменом
            обязательно проверьте актуальные документы на официальном сайте.
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <Link href="/obshchestvo/ekzamen/" className={`${primaryButtonClass} rounded-full px-5 py-3`}>
              <ExamIcon className="h-4 w-4" />
              Проверить себя на пробном экзамене
            </Link>
            <Link href="/obshchestvo/" className={`${secondaryButtonClass} rounded-full px-5 py-3`}>
              Открыть чек-лист тем
            </Link>
            <a
              href={EXAM_INFO.fipiUrl}
              target="_blank"
              rel="noreferrer"
              className={`${secondaryButtonClass} rounded-full px-5 py-3`}
            >
              Документы ФИПИ
              <ArrowRightIcon className="h-4 w-4" />
            </a>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-foreground/45">
            Сайт «ОГЭ-тренажёр» не является официальным ресурсом ФИПИ и создан для
            самостоятельной подготовки. При расхождении с официальными документами
            ориентируйтесь на документы ФИПИ.
          </p>
        </section>
      </div>
    </PageShell>
  );
}

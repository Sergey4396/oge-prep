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
import { ISTORIYA_EXAM_INFO, ISTORIYA_SUBJECT, MAIN_EXAM } from "@/content/istoriya";
import { formatCount } from "@/lib/format";
import { sectionHrefFor } from "@/lib/progress";
import { primaryButtonClass, secondaryButtonClass } from "@/lib/styles";

const TASK_TYPES = [
  {
    numbers: "1, 7",
    kind: "Установление соответствия; ответ — последовательность цифр",
    points: "2 балла; 1 балл — если неверна одна позиция",
    check: "Автоматически",
  },
  {
    numbers: "2",
    kind: "Расположение событий в хронологической последовательности",
    points: "1 балл",
    check: "Автоматически",
  },
  {
    numbers: "4, 13",
    kind: "Выбор двух правильных ответов из пяти",
    points: "2 балла; 1 балл — если допущена одна ошибка или пропущен один ответ",
    check: "Автоматически",
  },
  {
    numbers: "3, 5, 6, 8–12, 14–17",
    kind: "Выбор одного ответа, соответствие тезисов и фактов, термин, имя или название",
    points: "1 балл за задание",
    check: "Автоматически",
  },
  {
    numbers: "18, 19, 20, 21, 23",
    kind: "Развёрнутый ответ: работа с историческим источником, причины и следствия, сравнение",
    points: "до 2 баллов",
    check: "По критериям",
  },
  {
    numbers: "22, 24",
    kind: "Развёрнутый ответ: поиск ошибок в тексте, анализ исторической ситуации",
    points: "до 3 баллов",
    check: "По критериям",
  },
];

const TIPS = [
  {
    title: "Хронология и даты",
    text: "Задания 1 и 2 проверяют знание дат и умение выстраивать события по порядку. Учите даты не списком, а в связке с веком, правителем и событием; полезно составлять хронологические таблицы по периодам.",
  },
  {
    title: "Термины, имена, названия",
    text: "Задания 3, 5, 6, 8–12, 14–17 требуют точно записать слово, имя, название или выбрать ответ. Обращайте внимание на формулировку: «выпадающий» термин, «два из пяти», «соответствие тезисов и фактов».",
  },
  {
    title: "Карта, схема, изображение",
    text: "В демоверсии задания 8–14 опираются на карту, схему, медаль и изображения памятников культуры. В нашем пробном варианте они даны в текстовой формулировке, но на реальном экзамене обязательно тренируйтесь работать с картами и иллюстрациями учебника.",
  },
  {
    title: "Задания 18–20: работа с источником",
    text: "Сначала прочитайте вопросы, затем текст. В 18-м обычно нужно определить век и назвать монарха или деятеля, в 19-м — найти в тексте две причины или обстоятельства, в 20-м — привлечь собственные знания. Отвечайте на каждый вопрос отдельно.",
  },
  {
    title: "Задание 22: две ошибки в тексте",
    text: "Ошибки обычно касаются имени деятеля, даты, названия учреждения, термина или периода. Выпишите ошибочное положение и рядом дайте исправление — оценивается и найденная ошибка, и правильная замена.",
  },
  {
    title: "Задания 21, 23 и 24",
    text: "В задании 21 недостаточно выбрать положение — его нужно объяснить. В задании 23 приводите не менее двух общих черт с опорой на факты. В задании 24 отвечайте на все три вопроса: деятель, год и причина.",
  },
];

export default function IstoriyaExamInfoView() {
  const base = ISTORIYA_SUBJECT.basePath;

  return (
    <PageShell active="info" subjectId="istoriya">
      <div className="oge-rise">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-700 dark:text-rose-300">
          <InfoIcon className="h-3.5 w-3.5" />
          Об экзамене · {ISTORIYA_SUBJECT.year}
        </span>
        <h1 className="mt-4 max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          ОГЭ по истории: как устроен экзамен
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-foreground/65 sm:text-base">
          Всё, что нужно знать о структуре работы 2026 года: сколько заданий и баллов, какие
          периоды истории проверяются, как оценивается каждая часть и на что обратить внимание
          при подготовке.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-foreground/10 bg-background/75 p-4">
            <ExamIcon className="h-5 w-5 text-violet-600 dark:text-violet-300" />
            <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight">
              {ISTORIYA_EXAM_INFO.tasksTotal}
            </p>
            <p className="text-xs text-foreground/50">задания</p>
          </div>
          <div className="rounded-2xl border border-foreground/10 bg-background/75 p-4">
            <ClockIcon className="h-5 w-5 text-sky-600 dark:text-sky-300" />
            <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight">
              {ISTORIYA_EXAM_INFO.minutes} мин
            </p>
            <p className="text-xs text-foreground/50">на выполнение</p>
          </div>
          <div className="rounded-2xl border border-foreground/10 bg-background/75 p-4">
            <SparklesIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />
            <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight">
              {ISTORIYA_EXAM_INFO.maxPoints}
            </p>
            <p className="text-xs text-foreground/50">первичных баллов</p>
          </div>
          <div className="rounded-2xl border border-foreground/10 bg-background/75 p-4">
            <BookIcon className="h-5 w-5 text-amber-600 dark:text-amber-300" />
            <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight">
              {ISTORIYA_SUBJECT.sections.length}
            </p>
            <p className="text-xs text-foreground/50">разделов кодификатора</p>
          </div>
        </div>

        <section className="mt-8" aria-labelledby="structure-title">
          <h2 id="structure-title" className="text-xl font-semibold tracking-tight">
            Структура работы
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-foreground/60">
            В 2026 году структура и содержание КИМ по истории не изменились по сравнению с
            2025 годом. Работа охватывает историю России и всеобщую историю с древнейших времён
            до 1914 г. и состоит из двух частей.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold">Часть 1 · краткий ответ</h3>
                <span className="rounded-full bg-indigo-500/12 px-2.5 py-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                  {formatCount(ISTORIYA_EXAM_INFO.shortTasks, "задание", "задания", "заданий")} ·{" "}
                  {formatCount(ISTORIYA_EXAM_INFO.shortPoints, "балл", "балла", "баллов")}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-foreground/65">
                Задания 1–17: выбор одного или нескольких ответов, установление соответствия,
                хронологическая последовательность, слово или название. Ответы записываются в
                бланк ответов № 1 и проверяются автоматически.
              </p>
              <ul className="mt-3 flex flex-col gap-1.5 text-xs leading-relaxed text-foreground/60">
                <li>• задания 1 и 7 — соответствие, до 2 баллов</li>
                <li>• задания 4 и 13 — выбор двух ответов из пяти, до 2 баллов</li>
                <li>• задание 2 — последовательность, 1 балл</li>
                <li>• остальные задания части 1 — по 1 баллу</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.04] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold">Часть 2 · развёрнутый ответ</h3>
                <span className="rounded-full bg-violet-500/12 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:text-violet-300">
                  {formatCount(ISTORIYA_EXAM_INFO.extendedTasks, "задание", "задания", "заданий")} ·{" "}
                  {formatCount(ISTORIYA_EXAM_INFO.extendedPoints, "балл", "балла", "баллов")}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-foreground/65">
                Задания 18–24: работа с историческим источником, поиск и исправление ошибок в
                тексте, установление причинно-следственных связей, сравнение, анализ исторической
                ситуации. Оцениваются экспертами по критериям.
              </p>
              <ul className="mt-3 flex flex-col gap-1.5 text-xs leading-relaxed text-foreground/60">
                <li>• задания 18–20 — работа с одним источником, по 2 балла</li>
                <li>• задание 21 — причины и следствия, 2 балла</li>
                <li>• задание 22 — две фактические ошибки в тексте, до 3 баллов</li>
                <li>• задание 23 — сравнение, 2 балла</li>
                <li>• задание 24 — историческая ситуация, до 3 баллов</li>
              </ul>
            </div>
          </div>
        </section>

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
                    <td className="px-4 py-3 text-foreground/70">{row.points}</td>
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
            Задания 8–14 в демоверсии опираются на карту, схему, изображение медали и портреты
            памятников культуры. В пробном экзамене на сайте они переформулированы как текстовые
            задания с теми же проверяемыми знаниями, ответами и баллами.
          </p>
        </section>

        <section className="mt-8" aria-labelledby="sections-title">
          <h2 id="sections-title" className="text-xl font-semibold tracking-tight">
            Какие темы проверяются
          </h2>
          <p className="mt-1 text-sm text-foreground/60">
            Кодификатор включает {ISTORIYA_SUBJECT.sections.length} разделов — от Древней Руси до
            России начала XX в. и всеобщей истории. Раздел «Новейшая история России» в КИМ ОГЭ
            2026 г. заданиями не представлен.
          </p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {ISTORIYA_SUBJECT.sections.map((section) => (
              <Link
                key={section.slug}
                href={sectionHrefFor(ISTORIYA_SUBJECT, section.slug)}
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
                Рекомендуемый минимальный балл для отбора в профильные классы — 26.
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
                    Часть 1 приносит 21 балл из 37, часть 2 — 16 баллов. «Дорогие» задания части
                    2: № 22 и № 24 — по 3 балла, № 18–21 и 23 — по 2 балла.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    В заданиях 1, 7 и 4, 13 можно получить 1 балл при одной ошибке — внимательно
                    проверяйте последовательность цифр.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    Имена государей в бланке записываются буквами (например, Николай Второй);
                    в нашем тренажёре регистр и пробелы не важны.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    В части 2 даже частичный ответ может принести баллы: пишите конкретно,
                    называйте факты, имена, даты и причины.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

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
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-500/12 text-xs font-bold text-rose-700 dark:text-rose-300">
                    {index + 1}
                  </span>
                  <h3 className="text-sm font-semibold tracking-tight">{tip.title}</h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-foreground/65">{tip.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-3xl border border-foreground/10 bg-background/80 p-6 sm:p-7">
          <h2 className="text-lg font-semibold tracking-tight">Официальные документы</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-foreground/65">
            Структура, темы и критерии на сайте сверены со спецификацией, кодификатором и
            демонстрационным вариантом ОГЭ 2026 года по истории, опубликованными Федеральным
            институтом педагогических измерений (ФИПИ). Перед экзаменом проверьте актуальные
            документы на официальном сайте.
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <Link
              href={`${base}/ekzamen/`}
              className={`${primaryButtonClass} rounded-full px-5 py-3`}
            >
              <ExamIcon className="h-4 w-4" />
              Проверить себя на пробном экзамене
            </Link>
            <Link href={`${base}/`} className={`${secondaryButtonClass} rounded-full px-5 py-3`}>
              Открыть чек-лист тем
            </Link>
            <a
              href={ISTORIYA_EXAM_INFO.fipiUrl}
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

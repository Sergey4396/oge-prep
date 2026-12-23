import type { Metadata } from "next";
import ExamInfoView from "@/components/ExamInfoView";

export const metadata: Metadata = {
  title: "Об экзамене — Обществознание 2026",
  description:
    "Структура ОГЭ по обществознанию 2026: 24 задания, 37 первичных баллов, типы заданий, шкала оценивания, темы кодификатора и советы по выполнению.",
};

export default function ExamInfoPage() {
  return <ExamInfoView />;
}

import type { Metadata } from "next";
import ExamView from "@/components/ExamView";

export const metadata: Metadata = {
  title: "Пробный экзамен — Обществознание",
  description:
    "Пробный вариант ОГЭ по обществознанию по структуре демоверсии ФИПИ 2026: 24 задания, 180 минут, 37 первичных баллов, автопроверка части 1 и самопроверка части 2 по критериям.",
};

export default function ExamPage() {
  return <ExamView subjectId="obshchestvo" />;
}

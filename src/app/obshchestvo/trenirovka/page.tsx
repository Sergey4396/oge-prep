import type { Metadata } from "next";
import PracticeView from "@/components/PracticeView";

export const metadata: Metadata = {
  title: "Тренировка по темам — Обществознание",
  description:
    "Тренировочные задания ОГЭ по обществознанию: тесты по 8 разделам и смешанная тренировка с мгновенной проверкой и разбором ошибок.",
};

export default function PracticePage() {
  return <PracticeView subjectId="obshchestvo" />;
}

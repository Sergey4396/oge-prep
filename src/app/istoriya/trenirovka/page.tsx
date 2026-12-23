import type { Metadata } from "next";
import PracticeView from "@/components/PracticeView";

export const metadata: Metadata = {
  title: "Тренировка по темам — История",
  description:
    "Тренировочные задания ОГЭ по истории: тесты по 5 разделам и смешанная тренировка с мгновенной проверкой и разбором ошибок.",
};

export default function PracticePage() {
  return <PracticeView subjectId="istoriya" />;
}

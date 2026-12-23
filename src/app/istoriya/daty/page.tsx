import type { Metadata } from "next";
import DatyView from "@/components/istoriya/DatyView";

export const metadata: Metadata = {
  title: "Тренировка по датам — История",
  description:
    "Отдельный тренажёр по ключевым датам курса истории ОГЭ: выбор даты по событию, выбор события по дате и смешанная тренировка с разбором ошибок.",
};

export default function DatyPage() {
  return <DatyView />;
}

import type { Metadata } from "next";
import IstoriyaExamInfoView from "@/components/istoriya/ExamInfoView";

export const metadata: Metadata = {
  title: "Об экзамене — История 2026",
  description:
    "Структура ОГЭ по истории 2026: 24 задания, 37 первичных баллов, типы заданий, шкала оценивания, разделы кодификатора и советы по выполнению.",
};

export default function ExamInfoPage() {
  return <IstoriyaExamInfoView />;
}

import type { Metadata } from "next";
import Dashboard from "@/components/Dashboard";
import { OBSHCHESTVO_SUBJECT } from "@/content/obschestvo";

export const metadata: Metadata = {
  title: "Обществознание — ОГЭ 2026",
  description: OBSHCHESTVO_SUBJECT.description,
};

export default function ObshchestvoPage() {
  return <Dashboard subjectId="obshchestvo" />;
}

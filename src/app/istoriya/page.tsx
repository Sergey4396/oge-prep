import type { Metadata } from "next";
import Dashboard from "@/components/Dashboard";
import { ISTORIYA_SUBJECT } from "@/content/istoriya";

export const metadata: Metadata = {
  title: "История — ОГЭ 2026",
  description: ISTORIYA_SUBJECT.description,
};

export default function IstoriyaPage() {
  return <Dashboard subjectId="istoriya" />;
}

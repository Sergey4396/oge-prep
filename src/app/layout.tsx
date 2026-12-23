import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ОГЭ-тренажёр — обществознание и история, 2026",
    template: "%s — ОГЭ-тренажёр",
  },
  description:
    "Подготовка к ОГЭ по обществознанию и истории по кодификаторам ФИПИ 2026: чек-листы тем с самооценкой, короткая теория, тренировочные задания и пробные экзамены на 24 задания с самопроверкой по критериям.",
  applicationName: "ОГЭ-тренажёр",
  authors: [{ name: "ОГЭ-тренажёр" }],
  openGraph: {
    title: "ОГЭ-тренажёр — обществознание и история, 2026",
    description:
      "Чек-листы по кодификаторам ФИПИ, тренировка и пробные экзамены по обществознанию и истории.",
    type: "website",
    locale: "ru_RU",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b12" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className="h-full">
      <body className="flex min-h-full flex-col antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

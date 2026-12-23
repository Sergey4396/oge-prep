"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import AuthDialog, { type AuthMode } from "@/components/AuthDialog";
import Brand from "@/components/Brand";
import BrandMark from "@/components/BrandMark";
import { useAuth } from "@/components/AuthProvider";
import {
  CalendarIcon,
  ExamIcon,
  HomeIcon,
  InfoIcon,
  LogOutIcon,
  TargetIcon,
} from "@/components/icons";
import { getSubject } from "@/content/subjects";
import type { SubjectId } from "@/content/subject";

export type NavKey = "overview" | "practice" | "dates" | "exam" | "info";

const NAV_DEFS: Array<{
  key: NavKey;
  suffix: string;
  label: string;
  shortLabel: string;
  icon: typeof HomeIcon;
  /** Показывать пункт только для указанного предмета. */
  onlyFor?: SubjectId;
}> = [
  { key: "overview", suffix: "", label: "Обзор", shortLabel: "Обзор", icon: HomeIcon },
  {
    key: "practice",
    suffix: "trenirovka/",
    label: "Тренировка",
    shortLabel: "Тренировка",
    icon: TargetIcon,
  },
  {
    key: "dates",
    suffix: "daty/",
    label: "Даты",
    shortLabel: "Даты",
    icon: CalendarIcon,
    onlyFor: "istoriya",
  },
  {
    key: "exam",
    suffix: "ekzamen/",
    label: "Пробный экзамен",
    shortLabel: "Экзамен",
    icon: ExamIcon,
  },
  {
    key: "info",
    suffix: "o-ekzamene/",
    label: "Об экзамене",
    shortLabel: "Об экзамене",
    icon: InfoIcon,
  },
];

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) {
    return "Я";
  }
  if (clean.includes("@")) {
    return clean.slice(0, 2).toUpperCase();
  }
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export default function PageShell({
  active,
  subjectId,
  children,
}: {
  active?: NavKey;
  subjectId?: SubjectId;
  children: ReactNode;
}) {
  const { user, loading, displayName, signOut } = useAuth();
  const [dialogMode, setDialogMode] = useState<AuthMode | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const subject = subjectId ? getSubject(subjectId) : undefined;
  const navItems = subject
    ? NAV_DEFS.filter((item) => !item.onlyFor || item.onlyFor === subject.id).map((item) => ({
        ...item,
        href: `${subject.basePath}/${item.suffix}`,
      }))
    : [];

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-foreground/10 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Brand subject={subject} />

          {subject && (
            <nav
              aria-label="Разделы"
              className="hidden items-center gap-0.5 rounded-full border border-foreground/10 bg-foreground/[0.02] p-1 lg:flex"
            >
              {navItems.map((item) => {
                const isActive = item.key === active;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                      isActive
                        ? "bg-foreground text-background"
                        : "text-foreground/60 hover:bg-foreground/5 hover:text-foreground"
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-1.5">
            {loading ? (
              <span
                className="h-5 w-5 animate-spin rounded-full border-2 border-foreground/15 border-t-foreground/70"
                aria-label="Проверяем вход"
              />
            ) : user ? (
              <>
                <span
                  className="hidden max-w-36 truncate text-xs font-medium text-foreground/60 sm:inline"
                  title={displayName}
                >
                  {displayName}
                </span>
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground/10 text-xs font-semibold text-foreground/75"
                  title={displayName}
                >
                  {getInitials(displayName)}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                  aria-label="Выйти из аккаунта"
                  title="Выйти из аккаунта"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground/50 transition-colors hover:bg-foreground/5 hover:text-foreground disabled:opacity-50"
                >
                  <LogOutIcon className="h-5 w-5" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setDialogMode("signin")}
                  className="rounded-full border border-foreground/15 px-3.5 py-1.5 text-xs font-medium transition-colors hover:bg-foreground/5 sm:px-4 sm:text-sm"
                >
                  Войти
                </button>
                <button
                  type="button"
                  onClick={() => setDialogMode("signup")}
                  className="hidden rounded-full bg-foreground px-4 py-1.5 text-sm font-medium text-background transition-opacity hover:opacity-85 sm:inline-flex"
                >
                  Регистрация
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main
        className={`mx-auto w-full max-w-5xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8 ${
          subject ? "pb-28 lg:pb-16" : "pb-16"
        }`}
      >
        {children}
      </main>

      {subject && (
        <nav
          aria-label="Разделы"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-foreground/10 bg-background/92 backdrop-blur-md lg:hidden"
        >
          <div
            className={`grid ${navItems.length > 4 ? "grid-cols-5" : "grid-cols-4"}`}
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            {navItems.map((item) => {
              const isActive = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                    isActive ? "text-foreground" : "text-foreground/45 hover:text-foreground/75"
                  }`}
                >
                  <item.icon className={`h-5 w-5 ${isActive ? "" : "opacity-80"}`} />
                  {item.shortLabel}
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {dialogMode && (
        <AuthDialog initialMode={dialogMode} onClose={() => setDialogMode(null)} />
      )}
    </div>
  );
}

export function FullScreenSpinner({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <BrandMark />
      <span
        className="h-5 w-5 animate-spin rounded-full border-2 border-foreground/15 border-t-foreground/70"
        aria-hidden="true"
      />
      <p className="text-sm text-foreground/50">{text}</p>
    </div>
  );
}

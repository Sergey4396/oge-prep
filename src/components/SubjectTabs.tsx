import Link from "next/link";
import { SUBJECTS } from "@/content/subjects";
import type { SubjectId } from "@/content/subject";
import { ACCENTS } from "@/lib/accents";

/** Переключатель предметов для страниц обзора (хаба) предмета. */
export default function SubjectTabs({
  current,
  className = "",
}: {
  current?: SubjectId;
  className?: string;
}) {
  return (
    <nav
      aria-label="Предметы"
      className={`inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-foreground/[0.02] p-1 ${className}`}
    >
      {SUBJECTS.map((subject) => {
        const active = subject.id === current;
        const accent = ACCENTS[subject.accent];
        return (
          <Link
            key={subject.id}
            href={`${subject.basePath}/`}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
              active
                ? "bg-foreground text-background shadow-sm"
                : "text-foreground/60 hover:bg-foreground/5 hover:text-foreground"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${active ? accent.bar : "bg-foreground/25"}`}
            />
            {subject.title}
          </Link>
        );
      })}
    </nav>
  );
}

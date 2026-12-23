import Link from "next/link";
import BrandMark from "@/components/BrandMark";

export default function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="flex min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
    >
      <BrandMark />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-semibold tracking-tight">ОГЭ-тренажёр</span>
        {!compact && (
          <span className="block truncate text-[11px] font-medium text-foreground/45">
            Обществознание · 2026
          </span>
        )}
      </span>
    </Link>
  );
}

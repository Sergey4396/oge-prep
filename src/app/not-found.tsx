import Link from "next/link";
import PageShell from "@/components/PageShell";
import { primaryButtonClass } from "@/lib/styles";

export default function NotFound() {
  return (
    <PageShell>
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <span className="text-6xl font-bold tracking-tight text-foreground/15">404</span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Страница не найдена</h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-foreground/60">
          Возможно, ссылка устарела или в адресе опечатка. Вернитесь к обзору и выберите
          раздел в чек-листе.
        </p>
        <Link href="/" className={`${primaryButtonClass} mt-6 rounded-full px-6 py-3`}>
          На главную
        </Link>
      </div>
    </PageShell>
  );
}

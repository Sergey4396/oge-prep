export default function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-[11px] font-extrabold leading-none tracking-tight text-white shadow-sm shadow-violet-500/25 ${className}`}
    >
      ОГЭ
    </span>
  );
}

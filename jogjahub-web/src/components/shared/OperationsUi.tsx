import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CapybaraLoader } from "@/src/components/shared/CapybaraLoader";
import { Button, type ButtonVariant } from "@/src/components/ui/Button";

export const panelClass = "min-w-0 border border-[#E2BFB0] bg-[#FFFCF8] p-4 sm:p-6";
export const fieldClass =
  "mt-1.5 min-h-11 w-full min-w-0 border border-[#8E7164] bg-[#FFF8F2] px-3 py-2 text-[#121C2A] placeholder:text-[#5A4136] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A04100]";
export const focusClass = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A04100]";
export const linkClass = `inline-flex min-h-11 items-center font-semibold text-[#A04100] underline-offset-4 hover:underline ${focusClass}`;

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2BFB0] pb-4">
      <h1 className="font-display text-3xl font-extrabold tracking-[-0.04em] text-[#121C2A] sm:text-4xl">{title}</h1>
      {children}
    </header>
  );
}

export function ActionButton({
  className = "",
  variant = "secondary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <Button
      variant={variant}
      {...props}
      className={`min-h-11 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    />
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0 text-sm font-semibold text-[#121C2A]">{label}{children}</label>;
}

export function RequestError({ message, retry }: { message?: string; retry?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="border border-[#BA1A1A]/40 bg-[#FFF0EE] p-4 text-sm text-[#8F1712]">
      <p>{message}</p>
      {retry && (
        <button type="button" className={`mt-2 min-h-11 font-semibold underline underline-offset-4 ${focusClass}`} onClick={retry}>
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function LoadingData({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div className={panelClass}>
      <CapybaraLoader label={label} size="sm" />
    </div>
  );
}

export function Pagination({ current, last, onChange }: { current: number; last: number; onChange: (page: number) => void }) {
  if (last <= 1) return null;
  return (
    <nav aria-label="Halaman data" className="flex flex-wrap items-center gap-3">
      <ActionButton variant="ghost" disabled={current <= 1} onClick={() => onChange(current - 1)}>Sebelumnya</ActionButton>
      <span className="text-sm text-[#5A4136]">Halaman {current} dari {last}</span>
      <ActionButton disabled={current >= last} onClick={() => onChange(current + 1)}>Selanjutnya</ActionButton>
    </nav>
  );
}

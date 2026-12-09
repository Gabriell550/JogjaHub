import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function Input({ label, className = "", ...props }: InputProps) {
  return (
    <label className="block text-sm font-semibold text-[#121C2A]">
      {label ? <span className="mb-1.5 block">{label}</span> : null}
      <input
        {...props}
        className={`min-h-11 w-full border border-[#8E7164] bg-[#FFF8F2] px-3 py-2.5 text-sm text-[#121C2A] placeholder:text-[#5A4136] transition-colors focus-visible:border-[#A04100] focus-visible:bg-[#FFFCF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A04100] ${className}`}
      />
    </label>
  );
}

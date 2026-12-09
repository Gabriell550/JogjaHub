import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({
  children,
  className = "",
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  const variants: Record<ButtonVariant, string> = {
    primary: "border border-[#121C2A] bg-[#FF6B00] text-[#121C2A] font-bold hover:bg-[#E85F00]",
    secondary: "border border-[#121C2A] bg-[#121C2A] text-[#FFF8F2] font-semibold hover:bg-[#1E293B]",
    ghost: "border border-[#8E7164] bg-[#FFFCF8] text-[#121C2A] font-semibold hover:bg-[#FFF0E5]",
  };

  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A04100] disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

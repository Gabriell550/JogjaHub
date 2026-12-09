// Adapted from Animata "Get started button" - https://animata.design/docs/button/get-started-button
// Built by Chiranjibi Ranabhat (https://github.com/chiranjibi10)

import type { MouseEventHandler } from "react";
import Link from "next/link";
import { cn } from "@/src/lib/utils";

export interface IGetStartedButtonProps {
  text?: string;
  className?: string;
  href?: string;
  tone?: "light" | "dark";
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  ariaLabel?: string;
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

const toneStyles = {
  light: {
    container:
      "border border-[#A04100] bg-[#FFF0E5] hover:border-[#8C3800] focus-visible:border-[#8C3800] focus-visible:outline-[#A04100]",
    gradient: "from-[#B84A00] via-[#A04100] to-[#8C3800]",
    label:
      "text-[#A04100] group-hover/start:text-[#FFF8F2] group-focus-visible/start:text-[#FFF8F2]",
    badge:
      "bg-[#A04100] group-hover/start:bg-[#FFF0E5] group-focus-visible/start:bg-[#FFF0E5]",
    arrowIn: "text-[#A04100]",
    arrowOut: "text-[#FFF8F2]",
  },
  dark: {
    container:
      "border border-[#FFF0E5] bg-[#FFF0E5] hover:border-[#FF6B00] focus-visible:border-[#FF6B00] focus-visible:outline-[#FF6B00]",
    gradient: "from-[#FF8528] via-[#FF6B00] to-[#E85F00]",
    label:
      "text-[#7B3200] group-hover/start:text-[#121C2A] group-focus-visible/start:text-[#121C2A]",
    badge:
      "bg-[#7B3200] group-hover/start:bg-[#121C2A] group-focus-visible/start:bg-[#121C2A]",
    arrowIn: "text-[#FF6B00]",
    arrowOut: "text-[#FFF0E5]",
  },
} as const;

export function GetStartedButton({
  text = "Mulai sekarang",
  className,
  href,
  tone = "light",
  type = "button",
  disabled = false,
  onClick,
  ariaLabel,
}: IGetStartedButtonProps) {
  const styles = toneStyles[tone];

  const baseClassName = cn(
    "group/start relative inline-flex h-12 min-h-12 w-fit items-center justify-center gap-2.5 overflow-hidden rounded-full pl-6 pr-3 text-sm font-bold tracking-[-0.01em] transition-colors duration-200 ease-in-out active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-55 motion-reduce:transition-none motion-reduce:active:translate-y-0",
    styles.container,
    className,
  );

  const innerContent = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 rounded-full bg-linear-to-r opacity-0 transition-opacity duration-200 ease-in-out group-hover/start:opacity-100 group-focus-visible/start:opacity-100 motion-reduce:transition-none",
          styles.gradient,
        )}
      />
      <span
        className={cn(
          "relative z-10 transition-colors duration-200 ease-in-out motion-reduce:transition-none",
          styles.label,
        )}
      >
        {text}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "relative z-10 flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full transition-colors duration-200 ease-in-out motion-reduce:transition-none",
          styles.badge,
        )}
      >
        <span className="absolute left-0 flex h-6 w-12 -translate-x-1/2 items-center justify-center transition-transform duration-200 ease-in-out group-hover/start:translate-x-0 group-focus-visible/start:translate-x-0 motion-reduce:transition-none">
          <ArrowRightIcon
            className={cn(
              "size-6 p-1 opacity-0 transition-opacity duration-200 ease-in-out group-hover/start:opacity-100 group-focus-visible/start:opacity-100 motion-reduce:transition-none",
              styles.arrowIn,
            )}
          />
          <ArrowRightIcon
            className={cn(
              "size-6 p-1 opacity-100 transition-opacity duration-300 ease-in-out group-hover/start:opacity-0 group-focus-visible/start:opacity-0 motion-reduce:transition-none",
              styles.arrowOut,
            )}
          />
        </span>
      </span>
    </>
  );

  if (href) {
    if (href.startsWith("#")) {
      return (
        <a
          href={href}
          aria-label={ariaLabel}
          onClick={onClick}
          className={baseClassName}
        >
          {innerContent}
        </a>
      );
    }

    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        onClick={onClick}
        className={baseClassName}
      >
        {innerContent}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      className={baseClassName}
    >
      {innerContent}
    </button>
  );
}

export default GetStartedButton;

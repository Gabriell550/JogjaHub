import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = "" }: CardProps) {
  return <div className={`border border-[#E2BFB0] bg-[#FFFCF8] ${className}`}>{children}</div>;
}

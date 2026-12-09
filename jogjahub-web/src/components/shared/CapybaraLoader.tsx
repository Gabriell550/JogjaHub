/*
 * From Uiverse.io by Novaxlo - https://uiverse.io/Novaxlo/kind-snail-5
 * MIT License, Copyright (c) Novaxlo (Novaxlo)
 */

import { cn } from "@/src/lib/utils";
import styles from "./CapybaraLoader.module.css";

export type CapybaraLoaderSize = "sm" | "md" | "lg";

interface CapybaraLoaderProps {
  label?: string;
  size?: CapybaraLoaderSize;
  fullScreen?: boolean;
  className?: string;
}

const sizeClassMap: Record<CapybaraLoaderSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
};

export function CapybaraLoader({
  label = "Memuat data...",
  size = "md",
  fullScreen = false,
  className,
}: CapybaraLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label || "Memuat data..."}
      className={cn(
        styles.wrapper,
        size === "sm" && styles.wrapperCompact,
        fullScreen && styles.fullScreen,
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(styles.capybaraloader, sizeClassMap[size])}
      >
        <div className={styles.capybara}>
          <div className={styles.capyhead}>
            <div className={styles.capyear}>
              <div className={styles.capyear2} />
            </div>
            <div className={cn(styles.capyear, styles.capyearRight)} />
            <div className={styles.capymouth}>
              <div className={styles.capylips} />
              <div className={cn(styles.capylips, styles.capylipsRight)} />
            </div>
            <div className={cn(styles.capyeye, styles.capyeyeRight)} />
            <div className={styles.capyeye} />
          </div>
          <div className={styles.capyleg} />
          <div className={cn(styles.capyleg2, styles.capylegBack)} />
          <div className={styles.capyleg2} />
          <div className={styles.capy} />
        </div>
        <div className={styles.loader}>
          <div className={styles.loaderline} />
        </div>
      </div>
      {label ? (
        <p className={cn(styles.label, size === "sm" && styles.labelCompact)}>{label}</p>
      ) : null}
    </div>
  );
}

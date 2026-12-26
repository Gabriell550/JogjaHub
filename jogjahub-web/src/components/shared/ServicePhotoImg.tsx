"use client";

import Image from "next/image";
import { useMemo, useState, type ReactNode } from "react";

interface ServicePhotoImgProps {
  candidates: string[];
  alt: string;
  className?: string;
  fill?: boolean;
  sizes?: string;
  width?: number;
  height?: number;
  priority?: boolean;
  fallback?: ReactNode;
}

export function ServicePhotoImg({
  candidates,
  alt,
  className,
  fill = false,
  sizes,
  width,
  height,
  priority = false,
  fallback = null,
}: ServicePhotoImgProps) {
  const key = useMemo(() => candidates.join("|"), [candidates]);
  const [failedState, setFailedState] = useState<{ key: string; index: number }>({
    key,
    index: 0,
  });

  const activeIndex = failedState.key === key ? failedState.index : 0;
  const src = candidates[activeIndex] ?? null;

  if (!src) {
    return <>{fallback}</>;
  }

  return (
    <Image
      key={src}
      src={src}
      alt={alt}
      fill={fill}
      sizes={sizes}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      priority={priority}
      unoptimized
      className={className}
      onError={() =>
        setFailedState((prev) => ({
          key,
          index: prev.key === key ? prev.index + 1 : 1,
        }))
      }
    />
  );
}

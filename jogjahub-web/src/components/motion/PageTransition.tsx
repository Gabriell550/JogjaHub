"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function PageTransition() {
  const pathname = usePathname();
  const previousPath = useRef(pathname);

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const content = document.querySelector("main") ?? document.body;
    const fade = content.animate([{ opacity: 0.25 }, { opacity: 1 }], {
      duration: 280,
      easing: "ease-out",
    });
    return () => fade.cancel();
  }, [pathname]);

  return null;
}

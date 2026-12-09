"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  SPRING_MAX_DT,
  SPRING_SUBSTEPS,
  clamp,
  createSpring,
  stepSpring,
} from "@/src/lib/motion";

const PARALLAX_STIFFNESS = 180;
const PARALLAX_DAMPING = 28;
const MOBILE_BREAKPOINT = 768;
const MOBILE_FACTOR = 0.5;
const SETTLE_EPSILON = 0.05;

interface ParallaxBaseProps {
  children: ReactNode;
  className?: string;
  /** Maximum vertical travel in pixels at full viewport scroll progress. */
  range?: number;
  /**
   * "center": offset is 0 when centered in viewport and sweeps [-range, +range].
   * "top": offset is 0 at scrollY = 0 and sweeps [0, range] as user scrolls down.
   */
  origin?: "center" | "top";
}

function useScrollParallax(
  containerRef: React.RefObject<HTMLDivElement | null>,
  targetRef: React.RefObject<HTMLDivElement | null>,
  range: number,
  origin: "center" | "top",
  clampToHeightRatio?: number,
) {
  useEffect(() => {
    const container = containerRef.current;
    const target = targetRef.current;
    if (!container || !target) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const spring = createSpring(0, PARALLAX_STIFFNESS, PARALLAX_DAMPING);
    let inView = true;
    let rafId = 0;
    let lastTime = 0;

    const computeTarget = (): number => {
      if (reducedMotion.matches) return 0;

      const rect = container.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      const responsiveScale = window.innerWidth < MOBILE_BREAKPOINT ? MOBILE_FACTOR : 1;
      let effectiveRange = range * responsiveScale;

      if (clampToHeightRatio !== undefined && rect.height > 0) {
        const maxSafe = rect.height * clampToHeightRatio;
        effectiveRange = clamp(effectiveRange, -maxSafe, maxSafe);
      }

      if (origin === "top") {
        const span = Math.max(rect.height + 120, viewportHeight * 0.75);
        const progress = clamp(window.scrollY / span, 0, 1);
        return progress * effectiveRange;
      }

      const centerOffset = viewportHeight / 2 - (rect.top + rect.height / 2);
      const totalSpan = (viewportHeight + rect.height) / 2 || 1;
      const progress = clamp(centerOffset / totalSpan, -1, 1);
      return progress * effectiveRange;
    };

    const applyTransform = (y: number) => {
      if (reducedMotion.matches || Math.abs(y) < 0.01) {
        target.style.transform = "";
        return;
      }
      target.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, SPRING_MAX_DT);
      lastTime = now;

      if (reducedMotion.matches) {
        spring.x = 0;
        spring.v = 0;
        spring.t = 0;
        applyTransform(0);
        rafId = 0;
        return;
      }

      const subDt = dt / SPRING_SUBSTEPS;
      for (let i = 0; i < SPRING_SUBSTEPS; i += 1) {
        stepSpring(spring, subDt);
      }

      const settled =
        Math.abs(spring.x - spring.t) < SETTLE_EPSILON && Math.abs(spring.v) < SETTLE_EPSILON;

      if (settled) {
        spring.x = spring.t;
        spring.v = 0;
        applyTransform(spring.x);
        rafId = 0;
        return;
      }

      applyTransform(spring.x);
      rafId = window.requestAnimationFrame(tick);
    };

    const schedule = () => {
      if (reducedMotion.matches) {
        stopLoop();
        spring.x = 0;
        spring.v = 0;
        spring.t = 0;
        applyTransform(0);
        return;
      }

      if (!inView && origin !== "top") return;
      spring.t = computeTarget();

      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const syncImmediate = () => {
      const next = computeTarget();
      spring.x = next;
      spring.t = next;
      spring.v = 0;
      applyTransform(next);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          schedule();
        } else if (origin !== "top") {
          stopLoop();
        }
      },
      { rootMargin: "160px 0px 160px 0px" },
    );
    observer.observe(container);

    syncImmediate();

    const handleMotionChange = () => {
      if (reducedMotion.matches) {
        stopLoop();
        spring.x = 0;
        spring.v = 0;
        spring.t = 0;
        applyTransform(0);
      } else {
        syncImmediate();
      }
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", syncImmediate, { passive: true });
    reducedMotion.addEventListener("change", handleMotionChange);

    return () => {
      stopLoop();
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", syncImmediate);
      reducedMotion.removeEventListener("change", handleMotionChange);
    };
  }, [containerRef, targetRef, range, origin, clampToHeightRatio]);
}

/**
 * Translates its children vertically with spring-damped scroll parallax.
 */
export function ParallaxScroll({
  children,
  className = "",
  range = 24,
  origin = "center",
}: ParallaxBaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);

  useScrollParallax(containerRef, targetRef, range, origin);

  return (
    <div ref={containerRef} className={className}>
      <div ref={targetRef} className="will-change-transform">
        {children}
      </div>
    </div>
  );
}

interface ParallaxMediaProps {
  children: ReactNode;
  className?: string;
  /** Maximum vertical glide in pixels; automatically clamped to stay inside bleed. */
  range?: number;
}

/**
 * Clipped inner-media parallax container for `next/image` (`fill`) frames.
 * Renders an oversized inner layer inside an `overflow-hidden` box so edges
 * never pull away during scroll.
 */
export function ParallaxMedia({
  children,
  className = "",
  range = 42,
}: ParallaxMediaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);

  // Inner layer extends 14% past top and bottom, so clamping travel to 12% of
  // container height guarantees the image never exposes empty frame edges.
  useScrollParallax(containerRef, targetRef, range, "center", 0.12);

  return (
    <div ref={containerRef} className={`absolute inset-0 overflow-hidden ${className}`}>
      <div
        ref={targetRef}
        className="parallax-media-inner absolute inset-x-0 -top-[14%] -bottom-[14%] will-change-transform"
      >
        {children}
      </div>
    </div>
  );
}

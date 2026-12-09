"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  SPRING_MAX_DT,
  SPRING_SUBSTEPS,
  SPRING_TOKENS,
  clamp,
  createSpring,
  stepSpring,
  type SpringState,
} from "@/src/lib/motion";

const LIGHT_WEIGHT = 300;
const BOLD_WEIGHT = 820;
const STATIC_WEIGHT = 700;
const SPREAD = 0.13;
const SWEEP_PERIOD_SEC = 4.6;

interface WeightWaveProps {
  text: string;
  eyebrow?: string;
  hint?: string;
  minOpacity?: number;
  className?: string;
  textClassName?: string;
  showControls?: boolean;
}

interface WordToken {
  word: string;
  startIndex: number;
  hasTrailingSpace: boolean;
}

function splitWords(text: string): WordToken[] {
  const tokens: WordToken[] = [];
  const parts = text.split(" ");
  let cursor = 0;

  parts.forEach((word, index) => {
    const hasTrailingSpace = index < parts.length - 1;
    tokens.push({ word, startIndex: cursor, hasTrailingSpace });
    cursor += word.length + (hasTrailingSpace ? 1 : 0);
  });

  return tokens;
}

export function WeightWave({
  text,
  eyebrow,
  hint,
  minOpacity = 0.65,
  className = "",
  textClassName = "",
  showControls = true,
}: WeightWaveProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const charElsRef = useRef<Array<HTMLSpanElement | null>>([]);
  const centresRef = useRef<number[]>([]);
  const pointerActiveRef = useRef(false);
  const sweepTimeRef = useRef(0);
  const inViewRef = useRef(true);
  const hintId = useId();

  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const pausedRef = useRef(false);
  const reducedMotionRef = useRef(false);

  const words = useMemo(() => splitWords(text), [text]);
  const charCount = text.length;

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedMotionRef.current = media.matches;
      setPrefersReducedMotion(media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const line = lineRef.current;
    if (!stage || !line) return;

    const letterSprings: SpringState[] = Array.from({ length: charCount }, () =>
      createSpring(
        LIGHT_WEIGHT,
        SPRING_TOKENS.weightWaveLetter.stiffness,
        SPRING_TOKENS.weightWaveLetter.damping,
      ),
    );
    const focus = createSpring(
      -0.2,
      SPRING_TOKENS.weightWaveFocus.stiffness,
      SPRING_TOKENS.weightWaveFocus.damping,
    );

    const applyStaticState = () => {
      charElsRef.current.forEach((el) => {
        if (!el) return;
        el.style.fontWeight = String(STATIC_WEIGHT);
        el.style.fontVariationSettings = `"wght" ${STATIC_WEIGHT}`;
        el.style.opacity = "1";
      });
    };

    const measureCentres = () => {
      const rect = line.getBoundingClientRect();
      const totalWidth = rect.width || 1;
      centresRef.current = charElsRef.current.map((el) => {
        if (!el) return 0;
        const charRect = el.getBoundingClientRect();
        return (charRect.left + charRect.width / 2 - rect.left) / totalWidth;
      });
    };

    measureCentres();
    void document.fonts?.ready.then(measureCentres);

    const resizeObserver = new ResizeObserver(measureCentres);
    resizeObserver.observe(line);

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting;
      },
      { threshold: 0.05 },
    );
    visibilityObserver.observe(stage);

    if (reducedMotionRef.current) {
      applyStaticState();
    }

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, SPRING_MAX_DT);
      last = now;

      if (reducedMotionRef.current || pausedRef.current) {
        applyStaticState();
        return;
      }

      if (inViewRef.current) {
        const subDt = dt / SPRING_SUBSTEPS;
        for (let stepIndex = 0; stepIndex < SPRING_SUBSTEPS; stepIndex += 1) {
          if (!pointerActiveRef.current) {
            sweepTimeRef.current += subDt;
            focus.t =
              -0.06 +
              1.12 *
                (0.5 - 0.5 * Math.cos((sweepTimeRef.current * Math.PI * 2) / SWEEP_PERIOD_SEC));
          }
          stepSpring(focus, subDt);

          for (let index = 0; index < letterSprings.length; index += 1) {
            const centre = centresRef.current[index] ?? 0;
            const distance = (centre - focus.x) / SPREAD;
            const gaussian = Math.exp(-distance * distance);
            letterSprings[index].t = LIGHT_WEIGHT + (BOLD_WEIGHT - LIGHT_WEIGHT) * gaussian;
            stepSpring(letterSprings[index], subDt);
          }
        }

        const opacitySpan = 1 - minOpacity;
        for (let index = 0; index < letterSprings.length; index += 1) {
          const el = charElsRef.current[index];
          if (!el) continue;
          const weight = clamp(letterSprings[index].x, 100, 900);
          const weightText = weight.toFixed(1);
          const normalized = clamp((weight - LIGHT_WEIGHT) / (BOLD_WEIGHT - LIGHT_WEIGHT), 0, 1);
          el.style.fontWeight = weightText;
          el.style.fontVariationSettings = `"wght" ${weightText}`;
          el.style.opacity = (minOpacity + opacitySpan * normalized).toFixed(3);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    if (reducedMotionRef.current || pausedRef.current) {
      applyStaticState();
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    const updateFocusFromClientX = (clientX: number) => {
      if (reducedMotionRef.current || pausedRef.current) return;
      const rect = line.getBoundingClientRect();
      if (!rect.width) return;
      pointerActiveRef.current = true;
      focus.t = clamp((clientX - rect.left) / rect.width, -0.15, 1.15);
    };

    const handlePointerMove = (event: PointerEvent) => {
      updateFocusFromClientX(event.clientX);
    };

    const handlePointerDown = (event: PointerEvent) => {
      updateFocusFromClientX(event.clientX);
    };

    const handlePointerLeave = () => {
      pointerActiveRef.current = false;
      sweepTimeRef.current = 0;
    };

    stage.addEventListener("pointermove", handlePointerMove);
    stage.addEventListener("pointerdown", handlePointerDown);
    stage.addEventListener("pointerleave", handlePointerLeave);
    stage.addEventListener("pointercancel", handlePointerLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      stage.removeEventListener("pointermove", handlePointerMove);
      stage.removeEventListener("pointerdown", handlePointerDown);
      stage.removeEventListener("pointerleave", handlePointerLeave);
      stage.removeEventListener("pointercancel", handlePointerLeave);
    };
  }, [charCount, isPaused, minOpacity, prefersReducedMotion]);

  const effectivePaused = prefersReducedMotion || isPaused;

  return (
    <div ref={stageRef} className={`weight-wave-stage ${className}`}>
      {(eyebrow || showControls) && (
        <div className="weight-wave-bar">
          {eyebrow ? <span className="micro weight-wave-label">{eyebrow}</span> : <span />}
          <div className="weight-wave-meta">
            {hint && !prefersReducedMotion ? (
              <span id={hintId} className="weight-wave-hint">
                {hint}
              </span>
            ) : null}
            {showControls && !prefersReducedMotion ? (
              <button
                type="button"
                className="weight-wave-toggle"
                aria-pressed={isPaused}
                onClick={() => setIsPaused((previous) => !previous)}
              >
                {effectivePaused ? "Putar animasi" : "Jeda animasi"}
              </button>
            ) : null}
          </div>
        </div>
      )}

      <p
        ref={lineRef}
        className={`weight-wave-line ${textClassName}`}
        aria-label={text}
        aria-describedby={hint && !prefersReducedMotion ? hintId : undefined}
      >
        {words.map((token, wordIndex) => (
          <span key={`${token.word}-${wordIndex}`} className="weight-wave-word" aria-hidden="true">
            {[...token.word].map((ch, offset) => {
              const index = token.startIndex + offset;
              return (
                <span
                  key={index}
                  ref={(node) => {
                    charElsRef.current[index] = node;
                  }}
                  className="weight-wave-ch"
                  aria-hidden="true"
                >
                  {ch}
                </span>
              );
            })}
            {token.hasTrailingSpace ? (
              <span
                ref={(node) => {
                  charElsRef.current[token.startIndex + token.word.length] = node;
                }}
                className="weight-wave-ch"
                aria-hidden="true"
              >
                {" "}
              </span>
            ) : null}
          </span>
        ))}
      </p>
    </div>
  );
}

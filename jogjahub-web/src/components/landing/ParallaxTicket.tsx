"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { clamp, createSpring, SPRING_MAX_DT, SPRING_SUBSTEPS, stepSpring } from "@/src/lib/motion";

export function ParallaxTicket({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLButtonElement>(null);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const area = stage.current!;
    const button = card.current!;
    const pitch = createSpring(0, 220, 18);
    const yaw = createSpring(0, 220, 18);
    const flip = createSpring(0, 170, 15);
    const glare = createSpring(0, 300, 26);
    const lift = createSpring(1, 300, 18);
    const springs = [pitch, yaw, flip, glare, lift];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const events = new AbortController();
    const options = { signal: events.signal };
    let hovering = false, x = 0, y = 0, elapsed = 0;
    let visible = false, frame = 0, last = 0;

    function animate(now: number) {
      const dt = Math.min((now - last) / 1000, SPRING_MAX_DT);
      last = now;
      for (let i = 0; i < SPRING_SUBSTEPS; i++) {
        elapsed += dt / SPRING_SUBSTEPS;
        pitch.t = hovering ? -14 * y : Math.sin(elapsed * .9) * 4;
        yaw.t = hovering ? 14 * x : Math.cos(elapsed * .7) * 7;
        glare.t = hovering ? 1 : .25;
        for (const spring of springs) stepSpring(spring, dt / SPRING_SUBSTEPS);
      }
      const style = button.style;
      style.transform = `rotateX(${pitch.x}deg) rotateY(${yaw.x + flip.x}deg) scale(${lift.x})`;
      style.setProperty("--layer-x", `${yaw.x / 14 * 12}px`);
      style.setProperty("--layer-y", `${-pitch.x / 14 * 12}px`);
      style.setProperty("--glare", String(clamp(glare.x, 0, 1)));
      style.setProperty("--gx", `${hovering ? (x + 1) * 50 : 50 + yaw.x / 14 * 30}%`);
      style.setProperty("--gy", `${hovering ? (y + 1) * 50 : 30 - pitch.x / 14 * 30}%`);
      frame = requestAnimationFrame(animate);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !reduced.matches) {
        last = performance.now();
        frame = requestAnimationFrame(animate);
      }
    }
    area.addEventListener("pointermove", e => {
      const bounds = area.getBoundingClientRect();
      x = clamp(2 * (e.clientX - bounds.left) / bounds.width - 1, -1, 1);
      y = clamp(2 * (e.clientY - bounds.top) / bounds.height - 1, -1, 1);
      hovering = true;
    }, options);
    area.addEventListener("pointerleave", () => { hovering = false; }, options);
    button.addEventListener("pointerdown", () => { lift.t = .97; }, options);
    const release = () => { lift.t = 1; };
    window.addEventListener("pointerup", release, options);
    window.addEventListener("pointercancel", release, options);
    button.addEventListener("click", () => {
      flip.t = flip.t === 0 ? 180 : 0;
      lift.v += 1.5;
      setFlipped(flip.t === 180);
    }, options);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(area);
    reduced.addEventListener("change", sync, options);
    document.addEventListener("visibilitychange", sync, options);
    return () => {
      cancelAnimationFrame(frame);
      events.abort();
      observer.disconnect();
    };
  }, []);

  return (
    <div className="hero-image" ref={stage}>
      <button className="photo-ticket" type="button" ref={card} aria-pressed={flipped}
        aria-label="Balik foto wisuda untuk melihat cara pesan" aria-describedby={flipped ? "ticket-details" : undefined}>
        <span className="ticket-face" aria-hidden={flipped}>
          <span className="ticket-picture">{children}</span>
          <span className="ticket-hint micro">Balik untuk cara pesan ↻</span>
          <span className="ticket-glare" />
        </span>
        <span className="ticket-face ticket-back" aria-hidden={!flipped}>
          <strong>Cara pesan layanan wisuda</strong>
          <span id="ticket-details">Pilih layanan di katalog, cek harga, lalu masuk untuk memilih tanggal dan mengisi rincian pesanan.</span>
          <span className="micro">Kembali ke foto ↻</span>
        </span>
      </button>
    </div>
  );
}

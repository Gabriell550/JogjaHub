"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ROUTES } from "@/src/constants/routes";

const sections = [["layanan", "Layanan"], ["cara-kerja", "Cara pesan"], ["untuk-tenant", "Untuk tenant"]];

export function LandingHeader() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = sections.map(([id, label]) => (
    <a key={id} href={`#${id}`} onClick={() => {
      setOpen(false);
      document.querySelector<HTMLElement>(`#${id} h2`)?.focus({ preventScroll: true });
    }}>{label}</a>
  ));
  const actions = (
    <>
      <Link href={ROUTES.login}>Masuk</Link>
      <Link className="pill" href={ROUTES.registerCustomer}>Daftar</Link>
    </>
  );

  return (
    <header onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <div className="frame mast">
        <nav aria-label="Navigasi utama">{links}</nav>
        <Link className="wordmark" href={ROUTES.home}><span>Jogja</span>Hub</Link>
        <nav aria-label="Akun customer">{actions}</nav>
        <button
          type="button"
          ref={toggle}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((previous) => !previous)}
        >Menu <span aria-hidden="true">{open ? "−" : "+"}</span></button>
      </div>
      <nav id="mobile-nav" aria-label="Navigasi utama" hidden={!open}>{links}{actions}</nav>
    </header>
  );
}

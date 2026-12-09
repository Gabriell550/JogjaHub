"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ROUTES } from "@/src/constants/routes";
import { useAuth } from "@/src/hooks/useAuth";

const sections = [
  ["layanan", "Layanan"],
  ["cara-kerja", "Cara pesan"],
  ["untuk-tenant", "Untuk tenant"],
] as const;

export function LandingHeader() {
  const { session, isHydrated } = useAuth();
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");
  const toggle = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const elements = sections
      .map(([id]) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element));
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.1, 0.35] },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  const links = sections.map(([id, label]) => (
    <a
      key={id}
      href={`#${id}`}
      aria-current={activeSection === id ? "true" : undefined}
      onClick={() => {
        setOpen(false);
        setActiveSection(id);
        document.querySelector<HTMLElement>(`#${id} h2`)?.focus({ preventScroll: true });
      }}
    >
      {label}
    </a>
  ));

  const accountDestination =
    session?.user.role === "admin"
      ? { href: ROUTES.admin, label: "Panel Admin" }
      : session?.user.role === "tenant"
        ? { href: session.tenantStatus === "approved" ? ROUTES.vendor : ROUTES.vendorProfile, label: "Portal Tenant" }
        : session?.user.role === "customer"
          ? { href: ROUTES.dashboard, label: "Dashboard" }
          : null;

  const actions = isHydrated && accountDestination ? (
    <>
      <Link href={accountDestination.href} className="pill" onClick={() => setOpen(false)}>
        {accountDestination.label}
      </Link>
    </>
  ) : (
    <>
      <Link href={ROUTES.login} onClick={() => setOpen(false)}>Masuk</Link>
      <Link className="pill" href={ROUTES.registerCustomer} onClick={() => setOpen(false)}>Daftar</Link>
    </>
  );

  return (
    <header
      ref={headerRef}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="frame mast">
        <nav aria-label="Navigasi utama">{links}</nav>
        <Link className="wordmark" href={ROUTES.home}><span>Jogja</span>Hub</Link>
        <nav aria-label="Akun">{actions}</nav>
        <button
          type="button"
          ref={toggle}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((previous) => !previous)}
        >
          Menu <span aria-hidden="true">{open ? "-" : "+"}</span>
        </button>
      </div>
      <nav id="mobile-nav" aria-label="Navigasi utama" hidden={!open}>
        {links}
        {actions}
      </nav>
    </header>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ROUTES } from "@/src/constants/routes";
import { useAuth } from "@/src/hooks/useAuth";

const navItems = [
  { href: `${ROUTES.home}#layanan`, label: "Layanan" },
  { href: `${ROUTES.home}#cara-kerja`, label: "Cara pesan" },
  { href: `${ROUTES.home}#untuk-tenant`, label: "Untuk tenant" },
] as const;

export function Navbar() {
  const { session, isHydrated } = useAuth();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const accountDestination =
    session?.user.role === "admin"
      ? { href: ROUTES.admin, label: "Panel Admin" }
      : session?.user.role === "tenant"
        ? { href: session.tenantStatus === "approved" ? ROUTES.vendor : ROUTES.vendorProfile, label: "Portal Tenant" }
        : session?.user.role === "customer"
          ? { href: ROUTES.dashboard, label: "Dashboard" }
          : null;

  return (
    <header
      ref={headerRef}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggleRef.current?.focus();
        }
      }}
      className="sticky top-0 z-40 border-b border-[#E2BFB0] bg-[#FFF8F2]/95 backdrop-blur-md"
    >
      <div className="mx-auto flex min-h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:min-h-[72px] sm:px-6 lg:grid lg:min-h-20 lg:grid-cols-[1fr_auto_1fr] lg:px-10">
        <nav aria-label="Navigasi utama" className="hidden items-center gap-6 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="inline-flex min-h-11 items-center whitespace-nowrap text-sm font-semibold text-[#121C2A] underline-offset-4 transition-colors hover:text-[#A04100] hover:underline"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          href={ROUTES.home}
          className="font-display inline-flex min-h-11 shrink-0 items-center text-[1.75rem] font-extrabold tracking-[-0.07em] text-[#121C2A]"
        >
          <span className="text-[#7B3200]">Jogja</span>Hub
        </Link>

        <nav aria-label="Akun" className="hidden shrink-0 items-center justify-end gap-5 lg:flex">
          {isHydrated && accountDestination ? (
            <Link
              href={accountDestination.href}
              className="inline-flex min-h-11 items-center rounded-full border border-[#121C2A] bg-[#FF6B00] px-6 text-sm font-bold text-[#121C2A] transition-colors hover:bg-[#E85F00]"
            >
              {accountDestination.label}
            </Link>
          ) : (
            <>
              <Link
                href={ROUTES.login}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-[#121C2A] underline-offset-4 transition-colors hover:text-[#A04100] hover:underline"
              >
                Masuk
              </Link>
              <Link
                href={ROUTES.registerCustomer}
                className="inline-flex min-h-11 items-center rounded-full border border-[#121C2A] bg-[#FF6B00] px-6 text-sm font-bold text-[#121C2A] transition-colors hover:bg-[#E85F00]"
              >
                Daftar
              </Link>
            </>
          )}
        </nav>

        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls="site-mobile-nav"
          onClick={() => setOpen((previous) => !previous)}
          className="inline-flex min-h-11 items-center gap-3 border border-[#8E7164] bg-[#FFFCF8] px-4 text-sm font-semibold text-[#121C2A] transition-colors hover:bg-[#FFF0E5] lg:hidden"
        >
          Menu <span aria-hidden="true" className="text-base leading-none">{open ? "-" : "+"}</span>
        </button>
      </div>

      <nav
        id="site-mobile-nav"
        aria-label="Navigasi utama"
        hidden={!open}
        className="border-t border-[#E2BFB0] bg-[#FFF8F2] px-4 py-3 sm:px-6 lg:hidden"
      >
        <div className="flex flex-col">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setOpen(false)}
              className="inline-flex min-h-11 items-center border-b border-[#E2BFB0] text-sm font-semibold text-[#121C2A] hover:text-[#A04100]"
            >
              {item.label}
            </Link>
          ))}
          {isHydrated && accountDestination ? (
            <Link
              href={accountDestination.href}
              onClick={() => setOpen(false)}
              className="mt-3 inline-flex min-h-11 w-fit items-center rounded-full border border-[#121C2A] bg-[#FF6B00] px-6 text-sm font-bold text-[#121C2A] hover:bg-[#E85F00]"
            >
              {accountDestination.label}
            </Link>
          ) : (
            <>
              <Link
                href={ROUTES.login}
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center border-b border-[#E2BFB0] text-sm font-semibold text-[#121C2A] hover:text-[#A04100]"
              >
                Masuk
              </Link>
              <Link
                href={ROUTES.registerCustomer}
                onClick={() => setOpen(false)}
                className="mt-3 inline-flex min-h-11 w-fit items-center rounded-full border border-[#121C2A] bg-[#FF6B00] px-6 text-sm font-bold text-[#121C2A] hover:bg-[#E85F00]"
              >
                Daftar
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

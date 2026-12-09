"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/src/hooks/useAuth";
import { useUnreadChatCount } from "@/src/hooks/useUnreadChatCount";
import { ROUTES } from "@/src/constants/routes";
import { CustomerThemeProvider } from "@/src/components/customer/CustomerThemeProvider";
import { CapybaraLoader } from "@/src/components/shared/CapybaraLoader";

const navItems = [
  { href: ROUTES.dashboard, label: "Home", shortLabel: "Home", icon: "home" },
  { href: ROUTES.dashboardOrders, label: "Pesanan Saya", shortLabel: "Pesanan", icon: "orders" },
  { href: ROUTES.dashboardHistory, label: "Riwayat", shortLabel: "Riwayat", icon: "history" },
  { href: ROUTES.dashboardChat, label: "Chat", shortLabel: "Chat", icon: "chat" },
  { href: ROUTES.dashboardProfile, label: "Profil", shortLabel: "Profil", icon: "profile" },
] as const;

function NavigationIcon({ icon }: { icon: (typeof navItems)[number]["icon"] }) {
  const paths = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9M9 21v-7h6v7" />
      </>
    ),
    orders: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h4" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    chat: (
      <>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        <path d="M8 10h8M8 14h5" />
      </>
    ),
    profile: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M5 21a7 7 0 0 1 14 0" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[icon]}
    </svg>
  );
}

export function CustomerDashboardShell({ children }: { children: ReactNode }) {
  const { session, isHydrated, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const unreadChat = useUnreadChatCount(
    "customer",
    Boolean(isHydrated && session?.user.role === "customer"),
  );

  useEffect(() => {
    if (!drawerOpen) return;

    drawerRef.current?.querySelector<HTMLElement>("nav a[href]")?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
      } else if (event.key === "Tab") {
        const focusableElements = drawerRef.current?.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])",
        );
        if (!focusableElements?.length) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  if (!isHydrated) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#FFF8F2]">
        <CapybaraLoader fullScreen label="Memuat sesi..." />
      </main>
    );
  }

  if (!session || session.user.role !== "customer") {
    return null;
  }

  const closeDrawer = () => setDrawerOpen(false);
  const handleLogout = () => {
    logout();
    router.replace(ROUTES.home);
  };
  const compact = isCollapsed && !drawerOpen;

  const sidebar = (
    <>
      <div
        className={`flex min-h-16 items-center border-b border-[var(--customer-border)]/70 ${
          compact ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Link
          href={ROUTES.dashboard}
          onClick={closeDrawer}
          aria-label="JogjaHub - Dashboard customer"
          title="JogjaHub"
          className="font-display inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--customer-primary)] text-sm font-extrabold tracking-tight text-white">
            JH
          </span>
          {!compact ? (
            <span className="text-xl font-extrabold tracking-[-0.06em] text-[var(--customer-text)]">
              <span className="text-[var(--customer-primary)]">Jogja</span>Hub
            </span>
          ) : null}
        </Link>
        {!compact ? (
          <button
            type="button"
            aria-label="Ciutkan sidebar"
            aria-expanded={!isCollapsed}
            onClick={() => setIsCollapsed(true)}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--customer-border)] text-[var(--customer-muted)] transition-colors hover:bg-[var(--customer-primary-soft)] hover:text-[var(--customer-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)] md:inline-flex"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
        ) : null}
        <button
          type="button"
          aria-label="Tutup navigasi customer"
          onClick={() => {
            setDrawerOpen(false);
            menuButtonRef.current?.focus();
          }}
          className={`${drawerOpen ? "inline-flex" : "hidden"} h-11 w-11 items-center justify-center rounded-xl border border-[var(--customer-border)] text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)] md:hidden`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <nav
        aria-label="Navigasi customer"
        className={`min-h-0 flex-1 space-y-1.5 overflow-y-auto py-4 ${
          compact ? "px-2" : "px-3"
        }`}
      >
        {navItems.map((item) => {
          const active =
            item.href === ROUTES.dashboard
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const badgeCount = item.icon === "chat" ? unreadChat : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeDrawer}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={`relative flex transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)] ${
                compact
                  ? "min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-[11px] font-semibold"
                  : "min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold"
              } ${
                active
                  ? "bg-[var(--customer-primary-soft)] text-[var(--customer-primary)]"
                  : "text-[var(--customer-muted)] hover:bg-[var(--customer-primary-soft)]/55 hover:text-[var(--customer-text)]"
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <NavigationIcon icon={item.icon} />
                {compact && badgeCount > 0 ? (
                  <span
                    aria-label={`${badgeCount} pesan belum dibaca`}
                    className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--customer-primary)] px-1 text-[10px] font-bold text-white"
                  >
                    {badgeCount > 9 ? "9+" : badgeCount}
                  </span>
                ) : null}
              </span>
              <span>{compact ? item.shortLabel : item.label}</span>
              {!compact && badgeCount > 0 ? (
                <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--customer-primary)] px-1.5 text-[11px] font-bold text-white">
                  {badgeCount > 99 ? "99+" : badgeCount}
                </span>
              ) : null}
            </Link>
          );
        })}

        {compact ? (
          <div className="pt-2">
            <button
              type="button"
              aria-label="Perluas sidebar"
              aria-expanded={false}
              title="Perluas sidebar"
              onClick={() => setIsCollapsed(false)}
              className="mx-auto hidden h-10 w-10 items-center justify-center rounded-full border border-[var(--customer-border)] text-[var(--customer-muted)] transition-colors hover:bg-[var(--customer-primary-soft)] hover:text-[var(--customer-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)] md:flex"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        ) : null}
      </nav>

      <div className={`shrink-0 border-t border-[var(--customer-border)]/70 ${compact ? "p-2" : "p-3"}`}>
        {!compact ? (
          <p className="truncate px-2 pb-2.5 text-xs font-semibold text-[var(--customer-muted)]">
            {session.user.name}
          </p>
        ) : null}
        <button
          type="button"
          onClick={handleLogout}
          aria-label={compact ? `Keluar dari akun ${session.user.name}` : "Keluar"}
          title={compact ? "Keluar" : undefined}
          className={`flex w-full items-center transition-colors text-[var(--customer-muted)] hover:bg-[var(--customer-primary-soft)]/55 hover:text-[var(--customer-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)] ${
            compact
              ? "min-h-12 flex-col justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold"
              : "min-h-11 justify-start gap-3 rounded-xl px-3.5 text-sm font-semibold"
          }`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 17l5-5-5-5M15 12H3" />
            <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
          </svg>
          <span>Keluar</span>
        </button>
      </div>
    </>
  );

  return (
    <CustomerThemeProvider>
      <div className="flex min-h-dvh bg-[var(--customer-background)]">
        <aside
          className={`sticky top-0 z-30 hidden h-dvh shrink-0 flex-col overflow-hidden border-r border-[var(--customer-border)]/70 bg-[var(--customer-surface)] transition-[width] duration-200 motion-reduce:transition-none md:flex ${
            isCollapsed ? "md:w-[78px]" : "md:w-60"
          }`}
        >
          {sidebar}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between border-b border-[var(--customer-border)] bg-[var(--customer-surface)]/95 px-4 backdrop-blur-md md:hidden">
            <Link
              href={ROUTES.dashboard}
              className="font-display inline-flex items-center gap-2 text-lg font-extrabold tracking-[-0.05em] text-[var(--customer-text)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--customer-primary)] text-xs font-extrabold text-white">
                JH
              </span>
              <span>
                <span className="text-[var(--customer-primary)]">Jogja</span>Hub
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href={ROUTES.dashboardChat}
                aria-label={unreadChat > 0 ? `Chat (${unreadChat} belum dibaca)` : "Chat"}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--customer-border)] text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)]/50"
              >
                <NavigationIcon icon="chat" />
                {unreadChat > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--customer-primary)] px-1 text-[10px] font-bold text-white">
                    {unreadChat > 9 ? "9+" : unreadChat}
                  </span>
                ) : null}
              </Link>
              <button
                ref={menuButtonRef}
                type="button"
                aria-label="Buka navigasi customer"
                aria-controls="customer-mobile-navigation"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--customer-border)] px-3 text-sm font-semibold text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)]"
              >
                <span>Menu</span>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </header>

          {drawerOpen ? (
            <div className="fixed inset-0 z-50 md:hidden">
              <button
                type="button"
                aria-label="Tutup navigasi"
                onClick={() => {
                  setDrawerOpen(false);
                  menuButtonRef.current?.focus();
                }}
                className="absolute inset-0 bg-[#121C2A]/45"
              />
              <aside
                ref={drawerRef}
                id="customer-mobile-navigation"
                role="dialog"
                aria-modal="true"
                aria-label="Navigasi customer"
                className="absolute inset-y-0 left-0 flex w-[min(19rem,85vw)] flex-col bg-[var(--customer-surface)] shadow-xl"
              >
                {sidebar}
              </aside>
            </div>
          ) : null}

          <main className="mx-auto w-full max-w-[1440px] flex-1">{children}</main>

          <footer className="mt-12 border-t border-[var(--customer-border)]/80 bg-[var(--customer-surface)]">
            <div className="mx-auto grid max-w-[1440px] gap-6 px-5 py-8 text-sm text-[var(--customer-muted)] sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
              <div className="space-y-2 lg:col-span-2">
                <Link
                  href={ROUTES.dashboard}
                  className="font-display inline-block text-xl font-extrabold tracking-[-0.06em] text-[var(--customer-text)] hover:text-[var(--customer-primary)]"
                >
                  <span className="text-[var(--customer-primary)]">Jogja</span>Hub
                </Link>
                <p className="max-w-sm text-xs leading-relaxed text-[var(--customer-muted)]">
                  Temukan MUA, sewa kebaya, penginapan, dan hadiah wisuda terbaik dari usaha lokal terverifikasi di Yogyakarta.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--customer-text)]">
                  Akun Saya
                </p>
                <ul className="space-y-1.5 text-xs">
                  <li>
                    <Link href={ROUTES.dashboard} className="hover:text-[var(--customer-primary)] hover:underline">
                      Jelajah Layanan
                    </Link>
                  </li>
                  <li>
                    <Link href={ROUTES.dashboardOrders} className="hover:text-[var(--customer-primary)] hover:underline">
                      Pesanan Aktif
                    </Link>
                  </li>
                  <li>
                    <Link href={ROUTES.dashboardHistory} className="hover:text-[var(--customer-primary)] hover:underline">
                      Riwayat Pesanan
                    </Link>
                  </li>
                </ul>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--customer-text)]">
                  Komunikasi & Profil
                </p>
                <ul className="space-y-1.5 text-xs">
                  <li>
                    <Link href={ROUTES.dashboardChat} className="hover:text-[var(--customer-primary)] hover:underline">
                      Chat dengan Tenant
                    </Link>
                  </li>
                  <li>
                    <Link href={ROUTES.dashboardProfile} className="hover:text-[var(--customer-primary)] hover:underline">
                      Pengaturan Profil & Tema
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </CustomerThemeProvider>
  );
}

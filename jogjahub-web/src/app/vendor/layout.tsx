"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ROUTES } from "@/src/constants/routes";
import { useAuth } from "@/src/hooks/useAuth";
import { useApiQuery } from "@/src/hooks/useApiRequest";
import { useUnreadChatCount } from "@/src/hooks/useUnreadChatCount";
import type { Page, Resource } from "@/src/lib/api";
import type { BookingResource } from "@/src/types/booking";
import {
  ActionButton,
  focusClass,
  linkClass,
  LoadingData,
  PageHeading,
  panelClass,
  RequestError,
} from "@/src/components/shared/OperationsUi";
import { CapybaraLoader } from "@/src/components/shared/CapybaraLoader";
import {
  approvalLabel,
  PortalProfileContext,
  type PortalProfile,
} from "@/src/features/vendor/portalProfile";

type NavIconName =
  | "home"
  | "orders"
  | "chat"
  | "statistics"
  | "services"
  | "calendar"
  | "earnings"
  | "payout"
  | "profile";

interface VendorNavItem {
  href: string;
  label: string;
  icon: NavIconName;
  keywords: string;
}

const primaryNavItems: readonly VendorNavItem[] = [
  { href: ROUTES.vendor, label: "Home", icon: "home", keywords: "beranda dashboard ringkasan" },
  { href: ROUTES.vendorOrders, label: "Pesanan", icon: "orders", keywords: "booking order masuk" },
  { href: ROUTES.vendorChat, label: "Chat", icon: "chat", keywords: "pesan inbox pelanggan" },
  { href: ROUTES.vendorStatistics, label: "Statistik", icon: "statistics", keywords: "analitik grafik pendapatan" },
  { href: ROUTES.vendorServices, label: "Layanan", icon: "services", keywords: "produk paket tambah" },
  { href: ROUTES.vendorCalendar, label: "Kalender", icon: "calendar", keywords: "jadwal slot waktu" },
  { href: ROUTES.vendorEarnings, label: "Pendapatan", icon: "earnings", keywords: "saldo cair demo" },
];

const workflowNavItems: readonly VendorNavItem[] = [
  {
    href: `${ROUTES.vendorProfile}#tujuan-pencairan`,
    label: "Tujuan Pencairan",
    icon: "payout",
    keywords: "rekening bank gopay dana",
  },
  {
    href: ROUTES.vendorProfile,
    label: "Manajemen Akun",
    icon: "profile",
    keywords: "profil toko pengaturan dokumen",
  },
];

function VendorIcon({ name }: { name: NavIconName }) {
  const icons: Record<NavIconName, ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9M9 21v-7h6v7" />
      </>
    ),
    orders: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M8 9h8M8 13h8M8 17h5" />
      </>
    ),
    chat: (
      <>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        <path d="M8 10h8M8 14h5" />
      </>
    ),
    statistics: (
      <>
        <path d="M3 3v18h18" />
        <path d="m7 14 4-4 3 3 5-6" />
      </>
    ),
    services: (
      <>
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18M16 10a4 4 0 0 1-8 0" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </>
    ),
    earnings: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20M6 15h4" />
      </>
    ),
    payout: (
      <>
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M5 21h14" />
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
      className="h-[18px] w-[18px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  );
}

export default function VendorLayout({ children }: { children: ReactNode }) {
  const { session, isHydrated } = useAuth();
  const router = useRouter();
  const role = session?.user.role;

  useEffect(() => {
    if (!isHydrated || role === "tenant") return;
    router.replace(
      role === "customer"
        ? ROUTES.dashboard
        : role === "admin"
          ? ROUTES.admin
          : `${ROUTES.login}?role=tenant`,
    );
  }, [isHydrated, role, router]);

  if (!isHydrated || role !== "tenant") {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#FFF8F2]">
        <CapybaraLoader fullScreen label="Memeriksa sesi..." />
      </div>
    );
  }

  return (
    <Portal
      key={session?.token}
      accountName={session?.user.name ?? "Tenant"}
      accountEmail={session?.user.email ?? ""}
    >
      {children}
    </Portal>
  );
}

function Portal({
  children,
  accountName,
  accountEmail,
}: {
  children: ReactNode;
  accountName: string;
  accountEmail: string;
}) {
  const { logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const query = useApiQuery<Resource<PortalProfile>>("/tenant/profile");
  const ordersPeek = useApiQuery<Page<BookingResource>>("/tenant/bookings?page=1&per_page=100");
  const unreadChat = useUnreadChatCount("tenant", true);

  const [saved, setSaved] = useState<PortalProfile>();
  const [hideBalance, setHideBalance] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement>(null);
  const quickActionRef = useRef<HTMLDivElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const profile = saved ?? query.data?.data;
  const isAccount = pathname === ROUTES.vendorProfile;
  const isChat = pathname === ROUTES.vendorChat || pathname.startsWith(`${ROUTES.vendorChat}/`);

  const actionNeededCount = useMemo(() => {
    const items = ordersPeek.data?.data ?? [];
    return items.filter((item) => item.status === "pending" || item.status === "confirmed").length;
  }, [ordersPeek.data]);

  const allNavItems = useMemo(() => [...primaryNavItems, ...workflowNavItems], []);
  const searchResults = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return allNavItems.slice(0, 6);
    return allNavItems.filter(
      (item) =>
        item.label.toLowerCase().includes(term) || item.keywords.toLowerCase().includes(term),
    );
  }, [allNavItems, searchQuery]);

  // Close menus on outside click or Escape, plus "/" shortcut for search.
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
      if (quickActionRef.current && !quickActionRef.current.contains(target)) {
        setQuickActionOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchFocused(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        setQuickActionOpen(false);
        setSearchFocused(false);
        setDrawerOpen(false);
      } else if (
        (event.key === "k" && (event.metaKey || event.ctrlKey)) ||
        (event.key === "/" &&
          document.activeElement?.tagName !== "INPUT" &&
          document.activeElement?.tagName !== "TEXTAREA")
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const businessLabel = profile?.business_name || accountName;
  const businessInitial = businessLabel.trim().slice(0, 2).toUpperCase() || "JH";

  const renderNavList = (items: readonly VendorNavItem[], onNavigate?: () => void) => (
    <div className="space-y-0.5">
      {items.map((item) => {
        const baseHref = item.href.split("#")[0];
        const active =
          item.href === ROUTES.vendor
            ? pathname === ROUTES.vendor
            : !item.href.includes("#") &&
              (pathname === baseHref || pathname.startsWith(`${baseHref}/`));

        const badge =
          item.href === ROUTES.vendorChat
            ? unreadChat
            : item.href === ROUTES.vendorOrders
              ? actionNeededCount
              : 0;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-10 items-center justify-between gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors ${focusClass} ${
              active
                ? "bg-[#FFF0E5] font-semibold text-[#A04100]"
                : "text-[#5A4136] hover:bg-[#FFF8F2] hover:text-[#121C2A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <VendorIcon name={item.icon} />
              <span className="truncate">{item.label}</span>
            </span>
            {badge > 0 ? (
              <span
                className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                  item.href === ROUTES.vendorChat
                    ? "bg-[#A04100] text-white"
                    : "bg-[#FFF0E5] text-[#7B3200] border border-[#E2BFB0]"
                }`}
              >
                {badge > 99 ? "99+" : badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );

  const sidebarContent = (onNavigate?: () => void) => (
    <>
      <div className="flex items-center justify-between gap-2 px-4 py-4">
        <Link
          href={ROUTES.vendor}
          onClick={onNavigate}
          className={`flex min-w-0 items-center gap-2.5 rounded-xl p-1 transition-colors hover:bg-[#FFF8F2] ${focusClass}`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#121C2A] font-display text-xs font-extrabold tracking-tight text-[#FFF8F2]">
            {businessInitial}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-[#121C2A]">
              {businessLabel}
            </p>
            <p className="truncate text-[11px] font-medium text-[#5A4136]">
              JogjaHub · Tenant
            </p>
          </div>
        </Link>
      </div>

      <nav aria-label="Navigasi tenant" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {renderNavList(primaryNavItems, onNavigate)}

        <div className="mt-6">
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#5A4136]/80">
            Operasional
          </p>
          {renderNavList(workflowNavItems, onNavigate)}
        </div>
      </nav>

      <div className="border-t border-[#E2BFB0]/70 p-3">
        <div className="rounded-xl bg-[#FFF8F2] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A4136]">
            Status Verifikasi
          </p>
          <p className="mt-1 text-xs font-bold text-[#121C2A]">
            {profile ? approvalLabel[profile.status] : "Memuat..."}
          </p>
        </div>
      </div>
    </>
  );

  const handleLogout = () => {
    setProfileMenuOpen(false);
    logout();
    router.replace(ROUTES.home);
  };

  return (
    <div className="flex min-h-dvh bg-[#FFF8F2] text-[#121C2A]">
      {/* Desktop Left Sidebar */}
      <aside className="sticky top-0 z-30 hidden h-dvh w-64 shrink-0 flex-col border-r border-[#E2BFB0]/80 bg-white lg:flex">
        {sidebarContent()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup navigasi tenant"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-[#121C2A]/45"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi tenant"
            className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col bg-white shadow-xl"
          >
            <div className="flex items-center justify-end border-b border-[#E2BFB0]/60 px-3 py-2">
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#121C2A] hover:bg-[#FFF0E5]"
              >
                ×
              </button>
            </div>
            {sidebarContent(() => setDrawerOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mercury-inspired Sticky Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#E2BFB0]/75 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Buka menu navigasi tenant"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2BFB0] bg-[#FFF8F2] text-[#121C2A] hover:bg-[#FFF0E5] lg:hidden"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Quick Command Search Bar */}
            <div ref={searchBoxRef} className="relative w-full max-w-md">
              <div className="flex items-center gap-2 rounded-full border border-[#E2BFB0] bg-[#FFF8F2] px-3.5 py-1.5 transition-colors focus-within:border-[#A04100] focus-within:bg-white">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0 text-[#5A4136]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <label htmlFor="vendor-command-search" className="sr-only">
                  Cari menu atau fitur portal tenant
                </label>
                <input
                  ref={searchInputRef}
                  id="vendor-command-search"
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setSearchFocused(true);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && searchResults[0]) {
                      event.preventDefault();
                      router.push(searchResults[0].href);
                      setSearchFocused(false);
                      setSearchQuery("");
                    }
                  }}
                  placeholder="Cari menu, statistik, pesanan..."
                  className="min-w-0 flex-1 bg-transparent text-sm text-[#121C2A] placeholder:text-[#5A4136]/75 focus:outline-none"
                />
                <kbd className="hidden rounded-md border border-[#E2BFB0] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#5A4136] sm:inline">
                  Ctrl K
                </kbd>
              </div>

              {searchFocused ? (
                <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-[#E2BFB0] bg-white p-1.5 shadow-lg">
                  {searchResults.length === 0 ? (
                    <p className="px-3 py-3 text-xs text-[#5A4136]">Menu tidak ditemukan.</p>
                  ) : (
                    searchResults.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => {
                          setSearchFocused(false);
                          setSearchQuery("");
                        }}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#121C2A] hover:bg-[#FFF0E5] hover:text-[#A04100]"
                      >
                        <VendorIcon name={item.icon} />
                        <span>{item.label}</span>
                      </Link>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Quick Action Pill Dropdown (Mercury "Move money" equivalent) */}
            <div ref={quickActionRef} className="relative hidden sm:block">
              <button
                type="button"
                aria-expanded={quickActionOpen}
                onClick={() => {
                  setQuickActionOpen((open) => !open);
                  setProfileMenuOpen(false);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E2BFB0] bg-[#FFF8F2] px-4 text-xs font-bold text-[#121C2A] transition-colors hover:bg-[#FFF0E5]"
              >
                <span>Kelola toko</span>
                <span aria-hidden="true">⌄</span>
              </button>
              {quickActionOpen ? (
                <div className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-[#E2BFB0] bg-white p-1.5 shadow-lg">
                  <Link
                    href={ROUTES.vendorServices}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#121C2A] hover:bg-[#FFF0E5] hover:text-[#A04100]"
                  >
                    <VendorIcon name="services" />
                    <span>Tambah / kelola layanan</span>
                  </Link>
                  <Link
                    href={ROUTES.vendorCalendar}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#121C2A] hover:bg-[#FFF0E5] hover:text-[#A04100]"
                  >
                    <VendorIcon name="calendar" />
                    <span>Atur slot jadwal</span>
                  </Link>
                  <Link
                    href={ROUTES.vendorStatistics}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#121C2A] hover:bg-[#FFF0E5] hover:text-[#A04100]"
                  >
                    <VendorIcon name="statistics" />
                    <span>Buka statistik lengkap</span>
                  </Link>
                  <Link
                    href={`${ROUTES.vendorProfile}#tujuan-pencairan`}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#121C2A] hover:bg-[#FFF0E5] hover:text-[#A04100]"
                  >
                    <VendorIcon name="payout" />
                    <span>Tujuan pencairan</span>
                  </Link>
                </div>
              ) : null}
            </div>

            {/* Eye toggle (hide/show balance amounts globally) */}
            <button
              type="button"
              aria-pressed={hideBalance}
              aria-label={hideBalance ? "Tampilkan nominal pendapatan" : "Sembunyikan nominal pendapatan"}
              title={hideBalance ? "Tampilkan nominal" : "Sembunyikan nominal"}
              onClick={() => setHideBalance((prev) => !prev)}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                hideBalance
                  ? "border-[#A04100] bg-[#FFF0E5] text-[#A04100]"
                  : "border-[#E2BFB0] bg-[#FFF8F2] text-[#5A4136] hover:bg-[#FFF0E5] hover:text-[#121C2A]"
              }`}
            >
              {hideBalance ? (
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                  <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                  <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                  <path d="m2 2 20 20" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>

            {/* Notification / Chat Bell Button */}
            <Link
              href={ROUTES.vendorChat}
              aria-label={unreadChat > 0 ? `Chat pelanggan (${unreadChat} belum dibaca)` : "Chat pelanggan"}
              title="Chat pelanggan"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E2BFB0] bg-[#FFF8F2] text-[#5A4136] transition-colors hover:bg-[#FFF0E5] hover:text-[#121C2A]"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              {unreadChat > 0 ? (
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[#A04100] ring-2 ring-white" />
              ) : null}
            </Link>

            {/* Profile Avatar & Mercury-style Dropdown */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={profileMenuOpen}
                aria-label="Menu akun tenant"
                onClick={() => {
                  setProfileMenuOpen((open) => !open);
                  setQuickActionOpen(false);
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#A04100]/40 bg-[#FFF0E5] font-display text-xs font-extrabold text-[#7B3200] transition-colors hover:bg-[#FFE3CE]"
              >
                {accountName.trim().slice(0, 2).toUpperCase() || "TN"}
              </button>

              {profileMenuOpen ? (
                <div className="absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-[#E2BFB0] bg-white shadow-xl">
                  <div className="border-b border-[#E2BFB0]/70 px-4 py-3.5">
                    <span className="inline-flex rounded-md border border-[#E2BFB0] bg-[#FFF8F2] px-2 py-0.5 text-[11px] font-bold text-[#7B3200]">
                      Tenant · {profile ? approvalLabel[profile.status] : "Aktif"}
                    </span>
                    <p className="mt-2 truncate text-sm font-bold text-[#121C2A]">{accountName}</p>
                    {accountEmail ? (
                      <p className="truncate text-xs text-[#5A4136]">{accountEmail}</p>
                    ) : null}
                  </div>
                  <div className="p-1.5">
                    <Link
                      href={ROUTES.vendorProfile}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center rounded-xl px-3 py-2 text-sm font-medium text-[#121C2A] hover:bg-[#FFF0E5] hover:text-[#A04100]"
                    >
                      Profil & Usaha
                    </Link>
                    <Link
                      href={ROUTES.vendorStatistics}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center rounded-xl px-3 py-2 text-sm font-medium text-[#121C2A] hover:bg-[#FFF0E5] hover:text-[#A04100]"
                    >
                      Statistik & Analitik
                    </Link>
                    <Link
                      href={ROUTES.vendorChat}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-[#121C2A] hover:bg-[#FFF0E5] hover:text-[#A04100]"
                    >
                      <span>Chat Pelanggan</span>
                      {unreadChat > 0 ? (
                        <span className="rounded-full bg-[#A04100] px-2 py-0.5 text-[11px] font-bold text-white">
                          {unreadChat}
                        </span>
                      ) : null}
                    </Link>
                    <Link
                      href={`${ROUTES.vendorProfile}#tujuan-pencairan`}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center rounded-xl px-3 py-2 text-sm font-medium text-[#121C2A] hover:bg-[#FFF0E5] hover:text-[#A04100]"
                    >
                      Tujuan Pencairan
                    </Link>
                  </div>
                  <div className="border-t border-[#E2BFB0]/70 p-1.5">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#9F1239] hover:bg-[#FFF1F2]"
                    >
                      Keluar
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {query.loading && !profile ? <LoadingData /> : null}
          <RequestError message={query.error} retry={query.reload} />
          {profile ? (
            isAccount || isChat || profile.status === "approved" ? (
              <PortalProfileContext.Provider
                value={{
                  profile,
                  updateProfile: setSaved,
                  hideBalance,
                  toggleHideBalance: () => setHideBalance((prev) => !prev),
                  unreadChat,
                }}
              >
                {children}
              </PortalProfileContext.Provider>
            ) : (
              <section className="space-y-5">
                <PageHeading title="Portal tenant" />
                <div className={panelClass}>
                  <p className="font-semibold">Status toko · {approvalLabel[profile.status]}</p>
                  <p className="mt-2 text-sm">Operasi toko tersedia setelah profil disetujui.</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <Link href={ROUTES.vendorProfile} className={linkClass}>
                      Buka Manajemen Akun
                    </Link>
                    <ActionButton
                      disabled={query.loading}
                      onClick={() => {
                        setSaved(undefined);
                        query.reload();
                      }}
                    >
                      Periksa status
                    </ActionButton>
                  </div>
                </div>
              </section>
            )
          ) : null}
        </main>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/src/hooks/useAuth";
import { ROUTES } from "@/src/constants/routes";

type IconProps = { className?: string };

function DashboardIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  );
}

function BadgeCheckIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function DisputeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
      <path d="M8 9h8" />
      <path d="M8 13h5" />
    </svg>
  );
}

function UsersIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function LogOutIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

const navItems = [
  { href: "/admin", label: "Dashboard", icon: DashboardIcon },
  { href: "/admin/vendors", label: "Verification", icon: BadgeCheckIcon },
  { href: ROUTES.adminDisputes, label: "Sengketa", icon: DisputeIcon },
  { href: "/admin/users", label: "Users", icon: UsersIcon, disabled: true },
];
function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-1 flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;

        if (item.disabled) {
          return (
            <span key={item.href} className="flex cursor-not-allowed items-center gap-3 border border-transparent px-3 py-2.5 text-sm font-medium text-[#5A4136]/55">
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span>{item.label}</span>
              <span className="ml-auto border border-[#E2BFB0] bg-[#FFF8F2] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#5A4136]">Segera</span>
            </span>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 border px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A04100] ${isActive ? "border-[#A04100] bg-[#FFF0E5] text-[#7B3200]" : "border-transparent text-[#121C2A] hover:bg-[#FFF0E5]/60"}`}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminSidebar() {
  const router = useRouter();
  const { session, logout } = useAuth();

  function handleLogout() {
    logout();
    router.push("/login");
  }

  return (
    <>
      {/* Mobile: top bar + menu */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[#E2BFB0] bg-[#FFFCF8] px-4 py-3 lg:hidden">
        <Link href="/admin" className="font-display text-xl font-extrabold tracking-[-0.06em] text-[#121C2A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A04100]">
          <span className="text-[#7B3200]">Jogja</span>Hub <span className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-[#A04100]">Admin</span>
        </Link>
        <details className="group relative">
          <summary aria-label="Buka menu admin" className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 border border-[#8E7164] bg-[#FFF8F2] px-3.5 text-sm font-semibold text-[#121C2A] hover:bg-[#FFF0E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A04100] [&::-webkit-details-marker]:hidden">
            <span>Menu</span>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </summary>
          <div className="absolute right-0 top-14 z-50 flex w-64 flex-col gap-1 border border-[#E2BFB0] bg-[#FFFCF8] p-3 shadow-xl">
            <NavLinks />
            <div className="mt-auto border-t border-[#E2BFB0] pt-3">
              <p className="truncate px-3 text-xs font-medium text-[#5A4136]">{session?.user.name ?? "Admin"}</p>
              <button type="button" onClick={handleLogout} className="mt-2 flex min-h-11 w-full items-center gap-3 border border-[#8E7164] bg-[#FFF8F2] px-3 text-sm font-semibold text-[#121C2A] hover:bg-[#FFF0E5]">
                <LogOutIcon className="h-[18px] w-[18px] shrink-0" /> Keluar
              </button>
            </div>
          </div>
        </details>
      </header>

      {/* Desktop: sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[#E2BFB0] bg-[#FFFCF8] px-4 py-6 lg:flex">
        <div className="mb-8 px-2">
          <Link href="/admin" className="font-display text-2xl font-extrabold tracking-[-0.07em] text-[#121C2A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A04100]">
            <span className="text-[#7B3200]">Jogja</span>Hub
          </Link>
          <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-[0.105em] text-[#A04100]">Panel Admin</p>
        </div>
        <NavLinks />
        <div className="mt-auto border-t border-[#E2BFB0] pt-4">
          <p className="truncate px-2 text-xs font-medium text-[#5A4136]">{session?.user.name ?? "Admin"}</p>
          <button type="button" onClick={handleLogout} className="mt-3 flex min-h-11 w-full items-center gap-3 border border-[#8E7164] bg-[#FFF8F2] px-3 text-sm font-semibold text-[#121C2A] transition hover:bg-[#FFF0E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A04100]">
            <LogOutIcon className="h-[18px] w-[18px] shrink-0" /> Keluar
          </button>
        </div>
      </aside>
    </>
  );
}

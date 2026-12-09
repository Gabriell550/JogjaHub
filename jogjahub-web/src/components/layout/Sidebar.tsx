import Link from "next/link";

interface SidebarItem {
  href: string;
  label: string;
}

interface SidebarProps {
  title: string;
  items: SidebarItem[];
}

export function Sidebar({ title, items }: SidebarProps) {
  return (
    <aside className="border border-[#E2BFB0] bg-[#FFFCF8] p-5">
      <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#A04100]">{title}</h2>
      <nav className="space-y-1">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-11 items-center border border-transparent px-3 py-2 text-sm font-semibold text-[#121C2A] transition-colors hover:border-[#E2BFB0] hover:bg-[#FFF0E5]"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "@/src/features/admin/components/AdminSidebar";
import { CapybaraLoader } from "@/src/components/shared/CapybaraLoader";
import { useAuth } from "@/src/hooks/useAuth";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { session, isHydrated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isHydrated && session?.user.role !== "admin") {
      router.replace("/admin-login");
    }
  }, [isHydrated, session, router]);

  if (!isHydrated || session?.user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF8F2]">
        <CapybaraLoader fullScreen label="Memuat sesi admin..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF8F2] text-[#121C2A]">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6 lg:ml-60 lg:p-10">{children}</main>
    </div>
  );
}

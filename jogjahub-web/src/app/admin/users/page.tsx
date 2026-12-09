export default function AdminUsersPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="border-b border-[#E2BFB0] pb-4">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#A04100]">Admin / Users</p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[#121C2A]">Users</h1>
      </header>
      <div className="border border-dashed border-[#8E7164] bg-[#FFFCF8] p-10 text-center">
        <p className="font-display text-lg font-bold text-[#121C2A]">Segera Hadir</p>
        <p className="mt-2 text-sm text-[#5A4136]">Manajemen daftar user akan tersedia setelah endpoint backend-nya siap.</p>
      </div>
    </div>
  );
}

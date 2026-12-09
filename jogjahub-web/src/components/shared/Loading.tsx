export function Loading() {
  return (
    <div className="flex min-h-[200px] items-center justify-center gap-3 text-sm font-medium text-[#5A4136]">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#E2BFB0] border-t-[#A04100]" aria-hidden="true" />
      Memuat data...
    </div>
  );
}

import { CapybaraLoader } from "@/src/components/shared/CapybaraLoader";

export default function AppLoading() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[#FFF8F2]">
      <CapybaraLoader fullScreen label="Memuat halaman..." />
    </div>
  );
}

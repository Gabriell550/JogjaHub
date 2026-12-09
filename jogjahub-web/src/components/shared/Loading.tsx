import { CapybaraLoader, type CapybaraLoaderSize } from "@/src/components/shared/CapybaraLoader";

export function Loading({
  label = "Memuat data...",
  size = "md",
  fullScreen = false,
}: {
  label?: string;
  size?: CapybaraLoaderSize;
  fullScreen?: boolean;
}) {
  return <CapybaraLoader label={label} size={size} fullScreen={fullScreen} />;
}

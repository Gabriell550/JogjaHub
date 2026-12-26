import { API_BASE_URL } from "@/src/lib/api";
import type { Service, ServicePhoto } from "@/src/types/service";

export type ServicePhotoLike = Partial<Pick<ServicePhoto, "url" | "full_url" | "is_primary" | "sort_order">>;

const LOCAL_HOST_PATTERN =
  /^(?:localhost|0\.0\.0\.0|\[::1\]|(?:127|10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.[\d.]+|[^.]+\.local)$/i;

function getApiOrigin(): string {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  }
}

function getStoragePath(photo: ServicePhotoLike): string {
  const raw = photo.url?.trim() || photo.full_url?.trim() || "";
  if (!raw) return "";
  const marker = "/storage/";
  const markerIndex = raw.indexOf(marker);
  const path =
    markerIndex >= 0
      ? raw.slice(markerIndex + marker.length)
      : raw.replace(/^https?:\/\/[^/]+/i, "").replace(/^\/+/, "");
  return path.split(/[?#]/, 1)[0].replace(/^\/+/, "").replace(/^storage\//, "");
}

function getServicePhotoApiUrl(storagePath: string): string | null {
  const match = /^services\/([A-Za-z0-9_-]+\.(?:jpe?g|png|webp))$/i.exec(storagePath);
  if (!match) return null;
  return `${API_BASE_URL.replace(/\/+$/, "")}/service-photos/${match[1]}`;
}

function normalizeStorageUrl(rawSource?: string, storagePath?: string): string | null {
  const source = rawSource?.trim();
  const origin = getApiOrigin();
  if (source && /^https?:\/\//i.test(source)) {
    try {
      const parsed = new URL(source);
      if (LOCAL_HOST_PATTERN.test(parsed.hostname) || parsed.pathname.includes("/storage/")) {
        if (storagePath) return `${origin}/storage/${storagePath}`;
        return `${origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
      return source;
    } catch {
      // Fallback to storagePath resolution below.
    }
  }
  return storagePath ? `${origin}/storage/${storagePath}` : null;
}

export function getServicePhotoCandidates(photo?: ServicePhotoLike | null): string[] {
  if (!photo) return [];
  const storagePath = getStoragePath(photo);
  const apiUrl = storagePath ? getServicePhotoApiUrl(storagePath) : null;
  const storageUrl = normalizeStorageUrl(photo.full_url || photo.url, storagePath);
  return [...new Set([apiUrl, storageUrl].filter((value): value is string => Boolean(value)))];
}

export function sortServicePhotos<T extends ServicePhotoLike>(photos?: T[] | null): T[] {
  if (!photos?.length) return [];
  return [...photos].sort(
    (a, b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)) || (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
}

export function getServicePrimaryPhotoCandidates(service?: Pick<Service, "photos"> | null): string[] {
  const sorted = sortServicePhotos(service?.photos);
  return [...new Set(sorted.flatMap((photo) => getServicePhotoCandidates(photo)))];
}

export function getPrimaryServicePhotoUrl(service?: Pick<Service, "photos"> | null): string | null {
  return getServicePrimaryPhotoCandidates(service)[0] ?? null;
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ROUTES } from "@/src/constants/routes";
import { apiGet, type Resource } from "@/src/lib/api";
import { useAuth } from "@/src/hooks/useAuth";
import { requestMessage } from "@/src/hooks/useApiRequest";
import type { PaginatedServices, Service, ServiceCategory } from "@/src/types/service";

type PresetKey = "all" | "popular" | "rating" | `category:${number}`;
type ClientSort = "default" | "price_asc" | "price_desc";

interface MerchantGroup {
  key: string;
  tenantName: string;
  tenantUuid?: string;
  services: Service[];
  coverPhoto: string | null;
  minPrice: number;
  avgRating: number | null;
  subcategoryLabel: string;
}

const DOT_PALETTE = [
  "#A04100",
  "#0F766E",
  "#B45309",
  "#1D4ED8",
  "#9D174D",
  "#4D7C0F",
  "#6D28D9",
] as const;

const FALLBACK_HERO_IMAGES = [
  "/images/fallback-dokumentasi.jpg",
  "/images/fallback-gifting.jpg",
  "/images/hero-wisuda.png",
] as const;

function getPrimaryPhotoUrl(service: Service): string | null {
  const photos = service.photos ?? [];
  if (!photos.length) return null;
  const primary = photos.find((item) => item.is_primary) ?? photos[0];
  return primary?.full_url ?? null;
}

function getAllServicePhotoUrls(service: Service): string[] {
  return (service.photos ?? [])
    .map((photo) => photo.full_url)
    .filter((url): url is string => Boolean(url));
}

function formatRupiah(price: number | string) {
  const numeric = Number(price);
  if (Number.isNaN(numeric)) return `Rp${price}`;
  return `Rp${numeric.toLocaleString("id-ID")}`;
}

function SafeCoverImage({
  src,
  alt,
  sizes,
  className = "object-cover",
  fallbackLabel,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-[#2B374B] via-[#4A2E22] to-[#7B3200] p-4 text-center">
        {fallbackLabel ? (
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#FFF0E5]/90">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function groupServicesByTenant(services: Service[]): MerchantGroup[] {
  const map = new Map<string, MerchantGroup>();

  services.forEach((service) => {
    const tenantName = service.tenant?.business_name?.trim() || service.name;
    const tenantUuid = service.tenant?.uuid;
    const key = tenantUuid || `name:${tenantName.toLowerCase()}`;
    const existing = map.get(key);
    const price = Number(service.price) || 0;
    const photo = getPrimaryPhotoUrl(service);
    const rating =
      service.reviews_avg_rating !== undefined && service.reviews_avg_rating !== null
        ? Number(service.reviews_avg_rating)
        : null;

    if (!existing) {
      map.set(key, {
        key,
        tenantName,
        tenantUuid,
        services: [service],
        coverPhoto: photo,
        minPrice: price,
        avgRating: rating,
        subcategoryLabel: service.subcategory?.name ?? "Layanan Wisuda",
      });
      return;
    }

    existing.services.push(service);
    if (!existing.coverPhoto && photo) existing.coverPhoto = photo;
    if (price > 0 && (existing.minPrice === 0 || price < existing.minPrice)) {
      existing.minPrice = price;
    }
    if (rating !== null && (existing.avgRating === null || rating > existing.avgRating)) {
      existing.avgRating = rating;
    }
  });

  return [...map.values()];
}

function HorizontalRail({
  title,
  actionLabel,
  onAction,
  children,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  const railRef = useRef<HTMLDivElement>(null);

  function scrollRail(direction: -1 | 1) {
    railRef.current?.scrollBy({ left: direction * 340, behavior: "smooth" });
  }

  return (
    <section className="space-y-3.5" aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        {onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="group inline-flex min-h-11 items-center gap-1.5 text-left font-display text-lg font-extrabold tracking-[-0.03em] text-[var(--customer-text)] hover:text-[var(--customer-primary)] sm:text-xl"
          >
            <span>{title}</span>
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-150 group-hover:translate-x-0.5"
            >
              ›
            </span>
          </button>
        ) : (
          <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-[var(--customer-text)] sm:text-xl">
            {title}
          </h2>
        )}

        <div className="flex items-center gap-2">
          {actionLabel && onAction ? (
            <button
              type="button"
              onClick={onAction}
              className="hidden min-h-9 items-center rounded-full px-3 text-xs font-semibold text-[var(--customer-primary)] hover:bg-[var(--customer-primary-soft)] sm:inline-flex"
            >
              {actionLabel}
            </button>
          ) : null}
          <button
            type="button"
            aria-label={`Geser kiri ${title}`}
            onClick={() => scrollRail(-1)}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--customer-border)] bg-[var(--customer-surface)] text-sm font-bold text-[var(--customer-text)] transition-colors hover:bg-[var(--customer-primary-soft)] sm:inline-flex"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label={`Geser kanan ${title}`}
            onClick={() => scrollRail(1)}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--customer-border)] bg-[var(--customer-surface)] text-sm font-bold text-[var(--customer-text)] transition-colors hover:bg-[var(--customer-primary-soft)] sm:inline-flex"
          >
            ›
          </button>
        </div>
      </div>

      <div
        ref={railRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
}

function MerchantShowcaseCard({ group }: { group: MerchantGroup }) {
  const leadService = group.services[0];
  const miniTiles: Array<{ id: string; href: string; photo: string | null; label: string }> = [];

  // Prefer distinct services from this tenant, then fill remaining slots with extra photos from the lead service.
  group.services.slice(0, 3).forEach((service) => {
    miniTiles.push({
      id: `svc-${service.id}`,
      href: `${ROUTES.services}/${service.id}`,
      photo: getPrimaryPhotoUrl(service),
      label: service.name,
    });
  });

  if (miniTiles.length < 3) {
    const extraPhotos = getAllServicePhotoUrls(leadService).slice(1);
    extraPhotos.forEach((photoUrl, index) => {
      if (miniTiles.length < 3) {
        miniTiles.push({
          id: `photo-${leadService.id}-${index}`,
          href: `${ROUTES.services}/${leadService.id}`,
          photo: photoUrl,
          label: leadService.name,
        });
      }
    });
  }

  return (
    <article className="group relative flex w-[274px] shrink-0 snap-start flex-col overflow-hidden rounded-[22px] border border-[var(--customer-border)]/80 bg-[#1E293B] shadow-xs sm:w-[300px]">
      <div className="relative h-[328px] w-full overflow-hidden">
        <SafeCoverImage
          src={group.coverPhoto}
          alt={group.tenantName}
          sizes="300px"
          fallbackLabel={group.subcategoryLabel}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-b from-black/65 via-black/20 to-black/85"
        />

        {/* Top metadata + quick chat */}
        <div className="relative z-10 flex items-start justify-between gap-2 p-3.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white drop-shadow-xs">
              {group.tenantName}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-white/85">
              {group.avgRating !== null ? `★ ${group.avgRating.toFixed(1)}` : group.subcategoryLabel}
            </p>
          </div>
          {group.tenantUuid ? (
            <Link
              href={`${ROUTES.dashboardChat}?tenant=${encodeURIComponent(group.tenantUuid)}`}
              aria-label={`Chat dengan ${group.tenantName}`}
              title={`Chat ${group.tenantName}`}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-xs transition-colors hover:border-transparent hover:bg-[var(--customer-primary)]"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </Link>
          ) : null}
        </div>

        {/* Center editorial brand title */}
        <Link
          href={`${ROUTES.services}/${leadService.id}`}
          className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pb-2 pt-8 text-center"
        >
          <h3 className="line-clamp-2 font-display text-2xl font-extrabold leading-tight tracking-[-0.04em] text-white drop-shadow-sm">
            {group.tenantName}
          </h3>
          <span className="mt-1.5 inline-flex items-center rounded-full bg-black/45 px-3 py-0.5 text-xs font-semibold text-[#FFF0E5] backdrop-blur-xs">
            Mulai {formatRupiah(group.minPrice)}
          </span>
        </Link>

        {/* Bottom 3-slot Shop-style preview strip */}
        <div className="absolute inset-x-3 bottom-3 z-10 grid grid-cols-3 gap-1.5">
          {miniTiles.map((tile) => (
            <Link
              key={tile.id}
              href={tile.href}
              title={tile.label}
              className="relative aspect-square overflow-hidden rounded-xl border border-white/60 bg-white/95 shadow-xs transition-transform duration-200 hover:-translate-y-0.5"
            >
              {tile.photo ? (
                <SafeCoverImage
                  src={tile.photo}
                  alt={tile.label}
                  sizes="90px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#FFF0E5] p-1.5 text-center text-[10px] font-bold leading-tight text-[#7B3200]">
                  <span className="line-clamp-3">{tile.label}</span>
                </div>
              )}
            </Link>
          ))}
          {miniTiles.length < 3
            ? Array.from({ length: 3 - miniTiles.length }).map((_, idx) => (
                <Link
                  key={`slot-${leadService.id}-${idx}`}
                  href={`${ROUTES.services}/${leadService.id}`}
                  className="flex aspect-square flex-col items-center justify-center rounded-xl border border-white/60 bg-white/95 p-1.5 text-center shadow-xs transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-[#A04100]">
                    {idx === 0
                      ? leadService.price_type === "per_night"
                        ? "Per malam"
                        : "Per sesi"
                      : "Detail"}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-[10px] font-bold leading-tight text-[#121C2A]">
                    {idx === 0 ? formatRupiah(leadService.price) : "Lihat paket ›"}
                  </span>
                </Link>
              ))
            : null}
        </div>
      </div>
    </article>
  );
}

export function CustomerShopHome() {
  const { session } = useAuth();
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [browseServices, setBrowseServices] = useState<Service[]>([]);
  const [browseLoaded, setBrowseLoaded] = useState(false);
  const [browseError, setBrowseError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  // Search & Filter state
  const [searchInput, setSearchInput] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [activePreset, setActivePreset] = useState<PresetKey>("all");
  const [clientSort, setClientSort] = useState<ClientSort>("default");
  const [page, setPage] = useState(1);

  const [filteredData, setFilteredData] = useState<PaginatedServices | null>(null);
  const [loadedFilterKey, setLoadedFilterKey] = useState("");
  const [filterError, setFilterError] = useState("");

  const resultsAnchorRef = useRef<HTMLDivElement>(null);

  const isFilteredMode = Boolean(submittedQuery.trim()) || activePreset !== "all";
  const filterKey = isFilteredMode
    ? `${submittedQuery.trim()}|${activePreset}|${page}|${reloadTick}`
    : "";
  const filterLoading = isFilteredMode && loadedFilterKey !== filterKey;

  // Initial load: categories + base catalog for curated rows.
  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      apiGet<Resource<ServiceCategory[]>>("/categories", controller.signal).catch(() => ({
        data: [] as ServiceCategory[],
      })),
      apiGet<PaginatedServices>("/services?page=1", controller.signal),
    ])
      .then(([catRes, svcRes]) => {
        if (controller.signal.aborted) return;
        setCategories(catRes.data ?? []);
        setBrowseServices(svcRes.data ?? []);
        setBrowseError("");
        setBrowseLoaded(true);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setBrowseError(requestMessage(error));
        setBrowseLoaded(true);
      });

    return () => controller.abort();
  }, [reloadTick]);

  // Filtered query load when searching or filtering by category/sort.
  useEffect(() => {
    if (!isFilteredMode) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page) });
    if (submittedQuery.trim()) params.set("q", submittedQuery.trim());
    if (activePreset === "popular") params.set("sort", "popular");
    if (activePreset === "rating") params.set("sort", "rating");
    if (activePreset.startsWith("category:")) {
      params.set("category_id", activePreset.slice("category:".length));
    }

    apiGet<PaginatedServices>(`/services?${params.toString()}`, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setFilteredData(response);
        setFilterError("");
        setLoadedFilterKey(filterKey);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setFilterError(requestMessage(error));
        setLoadedFilterKey(filterKey);
      });

    return () => controller.abort();
  }, [activePreset, filterKey, isFilteredMode, page, submittedQuery]);

  // Map subcategory_id -> category_id so we can group browseServices accurately by parent category.
  const subcategoryToCategory = useMemo(() => {
    const map = new Map<number, number>();
    categories.forEach((category) => {
      category.subcategories?.forEach((sub) => {
        map.set(sub.id, category.id);
      });
    });
    return map;
  }, [categories]);

  const servicesByCategory = useMemo(() => {
    const grouped = new Map<number, Service[]>();
    browseServices.forEach((service) => {
      const catId =
        service.subcategory?.category_id ??
        (service.subcategory?.id ? subcategoryToCategory.get(service.subcategory.id) : undefined);
      if (catId !== undefined) {
        const list = grouped.get(catId) ?? [];
        list.push(service);
        grouped.set(catId, list);
      }
    });
    return grouped;
  }, [browseServices, subcategoryToCategory]);

  const floatingHeroPreviews = useMemo(() => {
    const real = browseServices
      .map((svc) => ({
        id: String(svc.id),
        href: `${ROUTES.services}/${svc.id}`,
        image: getPrimaryPhotoUrl(svc),
        title: svc.name,
        subtitle: svc.tenant?.business_name ?? "JogjaHub",
      }))
      .filter((item): item is { id: string; href: string; image: string; title: string; subtitle: string } =>
        Boolean(item.image),
      )
      .slice(0, 5);

    if (real.length >= 3) return real;

    return FALLBACK_HERO_IMAGES.map((src, index) => ({
      id: `fallback-${index}`,
      href: "#eksplorasi",
      image: src,
      title: index === 0 ? "Dokumentasi Wisuda" : index === 1 ? "Hadiah & Buket" : "Rias & Kebaya",
      subtitle: "JogjaHub",
    }));
  }, [browseServices]);

  const sortedFilteredServices = useMemo(() => {
    const list = filteredData?.data ?? [];
    if (clientSort === "price_asc") {
      return [...list].sort((a, b) => Number(a.price) - Number(b.price));
    }
    if (clientSort === "price_desc") {
      return [...list].sort((a, b) => Number(b.price) - Number(a.price));
    }
    return list;
  }, [clientSort, filteredData]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedQuery(searchInput.trim());
    setPage(1);
    resultsAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function selectPreset(preset: PresetKey, scrollToResults = false) {
    setActivePreset(preset);
    setPage(1);
    if (scrollToResults) {
      resultsAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function resetAllFilters() {
    setSearchInput("");
    setSubmittedQuery("");
    setActivePreset("all");
    setClientSort("default");
    setPage(1);
  }

  const allMerchantGroups = useMemo(() => groupServicesByTenant(browseServices), [browseServices]);

  const activeCategoryName = useMemo(() => {
    if (activePreset === "popular") return "Layanan Terpopuler";
    if (activePreset === "rating") return "Rating Terbaik (4.8+)";
    if (activePreset.startsWith("category:")) {
      const id = Number(activePreset.slice("category:".length));
      return categories.find((cat) => cat.id === id)?.name ?? "Kategori";
    }
    return "Hasil Pencarian";
  }, [activePreset, categories]);

  return (
    <div className="px-3 py-3 sm:px-5 sm:py-5 lg:px-7">
      <div className="overflow-hidden rounded-[26px] border border-[var(--customer-border)]/80 bg-[var(--customer-surface)] shadow-xs">
        {/* Top slim dark bar (Shop-inspired status strip) */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#121C2A] px-4 py-2.5 text-xs text-[#FFF8F2] sm:px-6">
          <p className="truncate font-medium">
            Halo, <strong className="font-bold">{session?.user.name ?? "Customer"}</strong> · Temukan layanan wisuda terverifikasi di Yogyakarta
          </p>
          <div className="flex items-center gap-3">
            <Link
              href={ROUTES.dashboardOrders}
              className="font-semibold text-[#FFAD6B] underline-offset-4 hover:underline"
            >
              Pesanan saya
            </Link>
            <span aria-hidden="true" className="text-white/30">
              |
            </span>
            <Link
              href={ROUTES.dashboardChat}
              className="font-semibold text-[#FFF8F2] underline-offset-4 hover:underline"
            >
              Buka chat
            </Link>
          </div>
        </div>

        {/* Hero Search & Floating Preview Collage */}
        <section
          aria-label="Pencarian cepat JogjaHub"
          className="relative overflow-hidden border-b border-[var(--customer-border)]/60 bg-linear-to-b from-[var(--customer-primary-soft)]/70 via-[var(--customer-surface)] to-[var(--customer-surface)] px-4 pb-8 pt-6 sm:px-8 sm:pb-10 sm:pt-8"
        >
          {/* Floating mini preview collage row on desktop */}
          <div
            aria-hidden="true"
            className="mx-auto mb-4 hidden max-w-4xl items-center justify-center gap-4 md:flex"
          >
            {floatingHeroPreviews.map((item, index) => {
              const offsetClasses = [
                "-rotate-3 translate-y-2",
                "rotate-2 -translate-y-1",
                "scale-105 -translate-y-2",
                "-rotate-2 -translate-y-1",
                "rotate-3 translate-y-2",
              ];
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  tabIndex={-1}
                  className={`relative h-24 w-28 overflow-hidden rounded-2xl border border-white/90 bg-white shadow-md transition-transform duration-300 hover:scale-105 ${
                    offsetClasses[index % offsetClasses.length]
                  }`}
                >
                  <SafeCoverImage src={item.image} alt="" sizes="120px" className="object-cover" />
                </Link>
              );
            })}
          </div>

          <div className="relative z-10 mx-auto max-w-2xl text-center">
            <h1 className="font-display text-4xl font-extrabold tracking-[-0.06em] text-[var(--customer-primary)] sm:text-5xl">
              Jogja<span className="text-[var(--customer-text)]">Hub</span>
            </h1>

            {/* Centered pill search bar */}
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="mx-auto mt-5 flex items-center gap-2 rounded-full border border-[var(--customer-border)] bg-white p-1.5 pl-5 shadow-sm focus-within:border-[var(--customer-primary)] focus-within:ring-2 focus-within:ring-[var(--customer-primary)]/20"
            >
              <label htmlFor="customer-shop-search" className="sr-only">
                Cari layanan atau usaha di JogjaHub
              </label>
              <input
                id="customer-shop-search"
                type="search"
                value={searchInput}
                onChange={(event) => {
                  setSearchInput(event.target.value);
                  if (event.target.value === "" && submittedQuery) {
                    setSubmittedQuery("");
                    setPage(1);
                  }
                }}
                placeholder="Cari MUA, sewa kebaya, penginapan, atau hadiah wisuda..."
                className="min-h-10 min-w-0 flex-1 bg-transparent text-sm text-[#121C2A] placeholder:text-[#5A4136]/80 focus:outline-none"
              />
              {searchInput ? (
                <button
                  type="button"
                  aria-label="Hapus kata kunci pencarian"
                  onClick={() => {
                    setSearchInput("");
                    setSubmittedQuery("");
                    setPage(1);
                  }}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-bold text-[#5A4136] hover:bg-[#FFF0E5] hover:text-[#121C2A]"
                >
                  ×
                </button>
              ) : null}
              <button
                type="submit"
                aria-label="Cari layanan"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--customer-primary)] text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)]"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </button>
            </form>

            {/* Centered horizontal quick filter pills */}
            <div
              role="group"
              aria-label="Filter kategori cepat"
              className="mt-4 flex flex-wrap items-center justify-center gap-2"
            >
              {[
                { key: "all" as PresetKey, label: "Semua", dot: "#121C2A" },
                { key: "popular" as PresetKey, label: "Terpopuler", dot: "#FF6B00" },
                { key: "rating" as PresetKey, label: "Rating 4.8+", dot: "#16A34A" },
                ...categories.map((category, index) => ({
                  key: `category:${category.id}` as PresetKey,
                  label: category.name,
                  dot: DOT_PALETTE[index % DOT_PALETTE.length],
                })),
              ].map((pill) => {
                const active = activePreset === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectPreset(pill.key)}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[var(--customer-primary)] bg-[var(--customer-primary)] text-white"
                        : "border-[var(--customer-border)] bg-white text-[var(--customer-text)] hover:border-[var(--customer-primary)] hover:bg-[var(--customer-primary-soft)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: active ? "#FFFFFF" : pill.dot }}
                    />
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Main Content Canvas */}
        <div id="eksplorasi" ref={resultsAnchorRef} className="space-y-9 px-4 py-7 sm:px-8 sm:py-9">
          {!isFilteredMode ? (
            <>
              {/* Error banner when offline */}
              {browseError ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--customer-border)] bg-[var(--customer-primary-soft)] p-5"
                >
                  <div>
                    <p className="font-display text-base font-bold text-[var(--customer-text)]">
                      Layanan belum dapat dimuat
                    </p>
                    <p className="mt-1 text-sm text-[var(--customer-muted)]">{browseError}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBrowseLoaded(false);
                      setReloadTick((value) => value + 1);
                    }}
                    className="inline-flex min-h-11 items-center rounded-full bg-[var(--customer-primary)] px-5 text-sm font-bold text-white hover:opacity-90"
                  >
                    Coba lagi
                  </button>
                </div>
              ) : null}

              {/* Loading skeleton */}
              {!browseLoaded ? (
                <div role="status" className="space-y-8">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((card) => (
                      <div key={card} className="space-y-2">
                        <div className="h-5 w-28 rounded bg-[var(--customer-primary-soft)]" />
                        <div className="aspect-[1.2] rounded-2xl bg-[var(--customer-primary-soft)]" />
                      </div>
                    ))}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((card) => (
                      <div key={card} className="h-[320px] rounded-[22px] bg-[var(--customer-primary-soft)]" />
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Row 1: Category 2x2 Mosaic Cards (exact top collage row from Shop.app) */}
              {browseLoaded && categories.length > 0 ? (
                <HorizontalRail title="Kategori Layanan">
                  {categories.map((category, catIndex) => {
                    const catServices = servicesByCategory.get(category.id) ?? [];
                    const mosaicPhotos = catServices
                      .map((item) => getPrimaryPhotoUrl(item))
                      .filter((url): url is string => Boolean(url))
                      .slice(0, 4);
                    const subNames = category.subcategories?.map((sub) => sub.name) ?? [];

                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => selectPreset(`category:${category.id}`, true)}
                        className="group w-[240px] shrink-0 snap-start text-left sm:w-[270px]"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="truncate font-display text-sm font-bold text-[var(--customer-text)] group-hover:text-[var(--customer-primary)]">
                            {category.name}
                          </span>
                          <span className="text-xs font-semibold text-[var(--customer-muted)]">
                            {catServices.length > 0 ? `${catServices.length} layanan` : "Lihat ›"}
                          </span>
                        </div>
                        <div className="grid aspect-[1.22] grid-cols-2 grid-rows-2 gap-1 overflow-hidden rounded-2xl border border-[var(--customer-border)] bg-[var(--customer-primary-soft)] p-1 transition-transform duration-200 group-hover:-translate-y-0.5">
                          {[0, 1, 2, 3].map((slot) => {
                            const photoUrl = mosaicPhotos[slot] ?? null;
                            const fallbackText = subNames[slot] ?? category.name;
                            const bgShades = ["#FFF0E5", "#F8DFCE", "#F2D4BF", "#EAD0BE"];
                            return (
                              <div
                                key={slot}
                                className="relative overflow-hidden rounded-lg"
                                style={{
                                  backgroundColor:
                                    bgShades[(slot + catIndex) % bgShades.length],
                                }}
                              >
                                {photoUrl ? (
                                  <SafeCoverImage
                                    src={photoUrl}
                                    alt={category.name}
                                    sizes="140px"
                                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center p-2 text-center">
                                    <span className="line-clamp-2 text-[11px] font-bold text-[#7B3200]">
                                      {fallbackText}
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </button>
                    );
                  })}
                </HorizontalRail>
              ) : null}

              {/* Grouped Showcase Carousels by Category */}
              {browseLoaded &&
                categories.map((category) => {
                  const catServices = servicesByCategory.get(category.id) ?? [];
                  const merchantGroups = groupServicesByTenant(catServices);
                  if (merchantGroups.length === 0) return null;

                  return (
                    <HorizontalRail
                      key={category.id}
                      title={category.name}
                      actionLabel="Lihat semua"
                      onAction={() => selectPreset(`category:${category.id}`, true)}
                    >
                      {merchantGroups.map((group) => (
                        <MerchantShowcaseCard key={`${category.id}-${group.key}`} group={group} />
                      ))}
                    </HorizontalRail>
                  );
                })}

              {/* Fallback / All Featured Merchants Row */}
              {browseLoaded && allMerchantGroups.length > 0 ? (
                <HorizontalRail
                  title="Rekomendasi Usaha Lokal Jogja"
                  actionLabel="Lihat terpopuler"
                  onAction={() => selectPreset("popular", true)}
                >
                  {allMerchantGroups.map((group) => (
                    <MerchantShowcaseCard key={`all-${group.key}`} group={group} />
                  ))}
                </HorizontalRail>
              ) : null}

              {browseLoaded && !browseError && browseServices.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--customer-border)] bg-[var(--customer-background)] p-10 text-center">
                  <h2 className="font-display text-lg font-bold text-[var(--customer-text)]">
                    Belum ada layanan yang ditampilkan
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--customer-muted)]">
                    Layanan dari usaha lokal Yogyakarta yang telah disetujui akan muncul otomatis di sini.
                  </p>
                </div>
              ) : null}
            </>
          ) : (
            /* Filtered / Search Results View */
            <section className="space-y-5" aria-label="Hasil pencarian layanan">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--customer-border)] pb-4">
                <div>
                  <h2 className="font-display text-xl font-extrabold tracking-[-0.03em] text-[var(--customer-text)] sm:text-2xl">
                    {submittedQuery.trim()
                      ? `Hasil untuk "${submittedQuery.trim()}"`
                      : activeCategoryName}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-[var(--customer-muted)]" role="status">
                    {filterLoading
                      ? "Memuat layanan..."
                      : `Menampilkan ${sortedFilteredServices.length} dari ${filteredData?.meta.total ?? sortedFilteredServices.length} layanan`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--customer-text)]">
                    <span>Urutkan</span>
                    <select
                      value={clientSort}
                      onChange={(event) => setClientSort(event.target.value as ClientSort)}
                      className="min-h-10 rounded-full border border-[var(--customer-border)] bg-[var(--customer-background)] px-3.5 text-xs font-semibold text-[var(--customer-text)]"
                    >
                      <option value="default">Relevan</option>
                      <option value="price_asc">Harga terendah</option>
                      <option value="price_desc">Harga tertinggi</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex min-h-10 items-center rounded-full border border-[var(--customer-border)] bg-[var(--customer-background)] px-4 text-xs font-bold text-[var(--customer-primary)] hover:bg-[var(--customer-primary-soft)]"
                  >
                    Reset filter
                  </button>
                </div>
              </div>

              {filterError ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--customer-border)] bg-[var(--customer-primary-soft)] p-5"
                >
                  <p className="text-sm font-medium text-[var(--customer-text)]">{filterError}</p>
                  <button
                    type="button"
                    onClick={() => setReloadTick((value) => value + 1)}
                    className="inline-flex min-h-10 items-center rounded-full bg-[var(--customer-primary)] px-4 text-xs font-bold text-white"
                  >
                    Coba lagi
                  </button>
                </div>
              ) : null}

              {filterLoading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {[1, 2, 3, 4].map((item) => (
                    <div
                      key={item}
                      className="h-80 rounded-2xl border border-[var(--customer-border)]/60 bg-[var(--customer-primary-soft)]/70"
                    />
                  ))}
                </div>
              ) : sortedFilteredServices.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--customer-border)] bg-[var(--customer-background)] p-10 text-center">
                  <h3 className="font-display text-lg font-bold text-[var(--customer-text)]">
                    Layanan tidak ditemukan
                  </h3>
                  <p className="mt-1 text-sm text-[var(--customer-muted)]">
                    Coba ubah kata kunci atau pilih kategori lain untuk melihat lebih banyak pilihan.
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[var(--customer-primary)] px-5 text-sm font-bold text-white"
                  >
                    Kembali ke semua layanan
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {sortedFilteredServices.map((service) => {
                      const cover = getPrimaryPhotoUrl(service);
                      return (
                        <article
                          key={service.id}
                          className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--customer-border)] bg-[var(--customer-background)] transition-shadow hover:shadow-md"
                        >
                          <Link
                            href={`${ROUTES.services}/${service.id}`}
                            className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--customer-primary-soft)]"
                          >
                            <SafeCoverImage
                              src={cover}
                              alt={service.name}
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                              fallbackLabel={service.subcategory?.name ?? "JogjaHub"}
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            {service.reviews_avg_rating != null ? (
                              <span className="absolute left-3 top-3 rounded-full bg-[#121C2A]/85 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                                ★ {Number(service.reviews_avg_rating).toFixed(1)}
                              </span>
                            ) : null}
                          </Link>

                          <div className="flex flex-1 flex-col p-4">
                            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--customer-primary)]">
                              {service.subcategory?.name ?? "Layanan"}
                            </p>
                            <Link
                              href={`${ROUTES.services}/${service.id}`}
                              className="mt-1 line-clamp-2 font-display text-base font-bold leading-snug text-[var(--customer-text)] hover:text-[var(--customer-primary)]"
                            >
                              {service.name}
                            </Link>
                            {service.tenant?.business_name ? (
                              <p className="mt-1 truncate text-xs font-medium text-[var(--customer-muted)]">
                                {service.tenant.business_name}
                              </p>
                            ) : null}

                            <div className="mt-auto pt-4">
                              <p className="font-display text-lg font-extrabold text-[var(--customer-text)]">
                                {formatRupiah(service.price)}
                                {service.price_type ? (
                                  <span className="ml-1 text-xs font-medium text-[var(--customer-muted)]">
                                    / {service.price_type === "per_night" ? "malam" : "sesi"}
                                  </span>
                                ) : null}
                              </p>
                              <div className="mt-3 flex items-center gap-2">
                                <Link
                                  href={`${ROUTES.services}/${service.id}`}
                                  className="inline-flex min-h-10 flex-1 items-center justify-center rounded-full bg-[var(--customer-primary)] px-3 text-xs font-bold text-white transition-opacity hover:opacity-90"
                                >
                                  Lihat detail
                                </Link>
                                {service.tenant?.uuid ? (
                                  <Link
                                    href={`${ROUTES.dashboardChat}?tenant=${encodeURIComponent(service.tenant.uuid)}`}
                                    aria-label={`Chat ${service.tenant.business_name}`}
                                    className="inline-flex min-h-10 items-center justify-center rounded-full border border-[var(--customer-border)] bg-[var(--customer-surface)] px-3.5 text-xs font-bold text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)]"
                                  >
                                    Chat
                                  </Link>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {filteredData && filteredData.meta.last_page > 1 ? (
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((value) => Math.max(1, value - 1))}
                        className="inline-flex min-h-10 items-center rounded-full border border-[var(--customer-border)] bg-[var(--customer-surface)] px-4 text-xs font-bold text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)] disabled:opacity-45"
                      >
                        ← Sebelumnya
                      </button>
                      <span className="text-xs font-semibold text-[var(--customer-muted)]">
                        Halaman {filteredData.meta.current_page} dari {filteredData.meta.last_page}
                      </span>
                      <button
                        type="button"
                        disabled={page >= filteredData.meta.last_page}
                        onClick={() => setPage((value) => value + 1)}
                        className="inline-flex min-h-10 items-center rounded-full border border-[var(--customer-border)] bg-[var(--customer-surface)] px-4 text-xs font-bold text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)] disabled:opacity-45"
                      >
                        Berikutnya →
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useImperativeHandle, useMemo, useState, type Ref } from "react";
import Link from "next/link";
import Image from "next/image";
import { ROUTES } from "@/src/constants/routes";
import { formatAddress } from "@/src/lib/formatAddress";
import { apiGet } from "@/src/lib/api";
import type { PaginatedServices, Service, ServiceCategory } from "@/src/types/service";

interface CategoriesResponse {
  success: boolean;
  data: ServiceCategory[];
}

interface ServicesResponse extends PaginatedServices {
  success: boolean;
  links: { prev: string | null; next: string | null };
}

export interface CategoryQuickPreset {
  label: string;
  keywords: string[];
  fallbackQuery: string;
}

export interface ServiceDiscoveryHandle {
  applyPreset: (preset: CategoryQuickPreset) => void;
}

type SortOption = "default" | "price_asc" | "price_desc" | "rating_desc";

function getServiceImage(service: Service) {
  return service.photos?.find((photo) => photo.is_primary)?.full_url ?? service.photos?.[0]?.full_url;
}

function sortServices(services: Service[], sortBy: SortOption): Service[] {
  if (sortBy === "default") return services;
  const copy = [...services];
  if (sortBy === "price_asc") {
    return copy.sort((a, b) => Number(a.price) - Number(b.price));
  }
  if (sortBy === "price_desc") {
    return copy.sort((a, b) => Number(b.price) - Number(a.price));
  }
  return copy.sort((a, b) => Number(b.reviews_avg_rating ?? -1) - Number(a.reviews_avg_rating ?? -1));
}

function CatalogPhoto({ service }: { service: Service }) {
  const [failed, setFailed] = useState<string[]>([]);
  const urls = [getServiceImage(service), ...(service.photos ?? []).map((photo) => photo.full_url)];
  const src = urls.find((url) => url && !failed.includes(url));

  return src ? (
    <Image
      key={src}
      src={src}
      alt=""
      fill
      unoptimized
      onError={() => setFailed((previous) => [...previous, src])}
    />
  ) : (
    <span className="micro" aria-hidden="true">{service.subcategory?.name ?? "Layanan JogjaHub"}</span>
  );
}

function CategoryFilters({
  categories,
  selectedCategory,
  onSelect,
  landing = false,
}: {
  categories: ServiceCategory[];
  selectedCategory: number | null;
  onSelect: (categoryId: number | null) => void;
  landing?: boolean;
}) {
  if (landing) {
    return (
      <div>
        <button
          type="button"
          aria-pressed={selectedCategory === null}
          onClick={() => onSelect(null)}
        >
          Semua kategori
        </button>
        {categories.map((category) => {
          const selected = selectedCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(selected ? null : category.id)}
            >
              {category.name}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        aria-pressed={selectedCategory === null}
        onClick={() => onSelect(null)}
        className={`flex min-h-11 w-full items-center justify-between border px-3 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)] ${
          selectedCategory === null
            ? "border-[var(--customer-primary)] bg-[var(--customer-primary-soft)] text-[var(--customer-primary)]"
            : "border-transparent text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)]/50"
        }`}
      >
        <span>Semua kategori</span>
      </button>
      {categories.map((category) => {
        const selected = selectedCategory === category.id;
        return (
          <button
            key={category.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(selected ? null : category.id)}
            className={`flex min-h-11 w-full items-center justify-between gap-3 border px-3 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)] ${
              selected
                ? "border-[var(--customer-primary)] bg-[var(--customer-primary-soft)] text-[var(--customer-primary)]"
                : "border-transparent text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)]/50"
            }`}
          >
            <span>{category.name}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ServiceDiscovery({
  ref,
  fullBleed = false,
  landing = false,
  onUserFilterChange,
}: {
  ref?: Ref<ServiceDiscoveryHandle>;
  fullBleed?: boolean;
  landing?: boolean;
  onUserFilterChange?: () => void;
}) {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [categoryError, setCategoryError] = useState("");
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryRequest, setCategoryRequest] = useState(0);
  const [services, setServices] = useState<Service[]>([]);
  const [pagination, setPagination] = useState<PaginatedServices["meta"] | null>(null);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [servicesRequest, setServicesRequest] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [page, setPage] = useState(1);

  useImperativeHandle(
    ref,
    () => ({
      applyPreset(preset: CategoryQuickPreset) {
        if (!preset.label) {
          setSelectedCategory(null);
          setSearch("");
          setPage(1);
          return;
        }

        const matchedCategory = categories.find((category) => {
          const normalized = category.name.toLowerCase();
          return preset.keywords.some((keyword) => normalized.includes(keyword));
        });

        if (matchedCategory) {
          setSelectedCategory(matchedCategory.id);
          setSearch("");
        } else {
          setSelectedCategory(null);
          setSearch(preset.fallbackQuery);
        }
        setPage(1);
      },
    }),
    [categories],
  );

  useEffect(() => {
    const controller = new AbortController();
    apiGet<CategoriesResponse>("/categories", controller.signal)
      .then((response) => setCategories(response.data))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCategoryError(error instanceof Error ? error.message : "Kategori layanan gagal dimuat.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoriesLoading(false);
      });

    return () => controller.abort();
  }, [categoryRequest]);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ page: String(page) });
    const trimmedSearch = search.trim();
    if (trimmedSearch) query.set("q", trimmedSearch);
    if (selectedCategory !== null) query.set("category_id", String(selectedCategory));

    const timeout = window.setTimeout(() => {
      setServicesLoading(true);
      setServicesError("");
      apiGet<ServicesResponse>(`/services?${query.toString()}`, controller.signal)
        .then((response) => {
          setServices(response.data);
          setPagination(response.meta);
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setServicesError(error instanceof Error ? error.message : "Layanan gagal dimuat.");
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setServicesLoading(false);
        });
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [search, selectedCategory, page, servicesRequest]);

  const displayedServices = useMemo(() => sortServices(services, sortBy), [services, sortBy]);

  function selectCategory(categoryId: number | null) {
    setSelectedCategory(categoryId);
    setPage(1);
    onUserFilterChange?.();
  }

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
    onUserFilterChange?.();
  }

  function resetFilters() {
    setSearch("");
    setSelectedCategory(null);
    setSortBy("default");
    setPage(1);
    onUserFilterChange?.();
  }

  if (landing) {
    const filtered = Boolean(search.trim() || selectedCategory !== null || sortBy !== "default");
    const selectedCategoryName = categories.find((category) => category.id === selectedCategory)?.name;
    const filters = categoryError ? (
      <div className="catalog-filter-status" role="alert">
        <p>Kategori belum dapat dimuat.</p>
        <button type="button" onClick={() => {
          setCategoryError("");
          setCategoriesLoading(true);
          setCategoryRequest((request) => request + 1);
        }}>Coba lagi</button>
      </div>
    ) : categoriesLoading ? (
      <p role="status">Memuat kategori...</p>
    ) : (
      <CategoryFilters
        landing
        categories={categories}
        selectedCategory={selectedCategory}
        onSelect={selectCategory}
      />
    );

    return (
      <section id="layanan" className="frame catalog">
        <div className="catalog-head">
          <h2 tabIndex={-1}>Temukan layanan wisuda</h2>
          <p className="catalog-lead">
            Bandingkan harga, lokasi usaha, dan jenis jadwal dari vendor Yogyakarta secara langsung.
          </p>
        </div>

        <div className="catalog-tools">
          <div role="search">
            <label htmlFor="landing-search">Cari layanan atau vendor</label>
            <div className="catalog-search-row">
              <input
                id="landing-search"
                type="search"
                value={search}
                placeholder="Contoh, MUA atau sewa kebaya"
                onChange={(event) => changeSearch(event.target.value)}
              />
              {search ? (
                <button
                  type="button"
                  className="catalog-clear"
                  onClick={() => changeSearch("")}
                >
                  Hapus
                </button>
              ) : null}
            </div>
          </div>
          <div className="wide-filters">
            <p className="catalog-filter-label">Filter kategori</p>
            {filters}
          </div>
          <details className="compact-filters">
            <summary>Filter kategori{selectedCategoryName ? ` · ${selectedCategoryName}` : ""}</summary>
            {filters}
          </details>
        </div>

        <div className="catalog-summary">
          <p role="status">
            {servicesLoading
              ? "Memuat layanan..."
              : !servicesError && pagination
                ? `${pagination.total} layanan ditemukan${selectedCategoryName ? ` pada ${selectedCategoryName}` : ""}${search.trim() ? ` untuk "${search.trim()}"` : ""}`
                : ""}
          </p>
          <div className="catalog-summary-actions">
            <label className="catalog-sort" htmlFor="landing-sort">
              <span>Urutkan</span>
              <select
                id="landing-sort"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as SortOption)}
              >
                <option value="default">Urutan awal</option>
                <option value="price_asc">Harga terendah</option>
                <option value="price_desc">Harga tertinggi</option>
                <option value="rating_desc">Rating tertinggi</option>
              </select>
            </label>
            {filtered ? (
              <button type="button" onClick={resetFilters}>Reset filter</button>
            ) : null}
          </div>
        </div>

        {servicesError ? (
          <div className="catalog-state" role="alert">
            <h3>Layanan belum dapat dimuat</h3>
            <p>{servicesError}</p>
            <button type="button" onClick={() => {
              setServicesLoading(true);
              setServicesError("");
              setServicesRequest((request) => request + 1);
            }}>Coba lagi</button>
          </div>
        ) : (
          <div className="catalog-results" aria-busy={servicesLoading}>
            {servicesLoading && displayedServices.length === 0 ? (
              <div className="listing-skeletons" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="listing-skeleton">
                    <div className="listing-skeleton-copy">
                      <span className="skel-line skel-sm" />
                      <span className="skel-line skel-lg" />
                      <span className="skel-line skel-md" />
                    </div>
                    <div className="listing-skeleton-media" />
                  </div>
                ))}
              </div>
            ) : null}

            {displayedServices.map((service) => (
              <Link
                className="listing"
                key={service.id}
                href={`${ROUTES.services}/${service.id}`}
                aria-label={`Lihat detail ${service.name}`}
              >
                <div className="listing-copy">
                  {service.subcategory ? <p className="micro">{service.subcategory.name}</p> : null}
                  <h3>{service.name}</h3>
                  <p className="listing-business">{service.tenant?.business_name ?? "Vendor JogjaHub"}</p>
                  {service.tenant?.address ? <p>{formatAddress(service.tenant.address)}</p> : null}
                  {service.description ? <p className="listing-description line-clamp-2">{service.description}</p> : null}
                  <div className="listing-meta">
                    <p>
                      <strong>{Number(service.price).toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })}</strong>
                      {service.price_type === "per_night" ? " per malam" : service.price_type === "per_session" ? " per sesi" : ""}
                    </p>
                    {service.reviews_avg_rating != null ? <p>Rating {Number(service.reviews_avg_rating).toFixed(1)} / 5</p> : null}
                  </div>
                </div>
                <div className="listing-media"><CatalogPhoto service={service} /></div>
                <span className="detail">Lihat detail <span aria-hidden="true">↗</span></span>
              </Link>
            ))}

            {!servicesLoading && !displayedServices.length ? (
              <div className="catalog-state">
                <h3>{filtered ? "Layanan tidak ditemukan" : "Belum ada layanan yang ditampilkan"}</h3>
                {filtered ? <p>Coba kata kunci atau kategori lain.</p> : null}
                {filtered ? <button type="button" onClick={resetFilters}>Tampilkan semua layanan</button> : null}
              </div>
            ) : null}
          </div>
        )}

        {!servicesError && pagination && pagination.last_page > 1 ? (
          <nav className="pager" aria-label="Halaman katalog">
            <button type="button" disabled={servicesLoading || page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
            <span role="status">Halaman {pagination.current_page} dari {pagination.last_page}</span>
            <button type="button" disabled={servicesLoading || page >= pagination.last_page} onClick={() => setPage(page + 1)}>Selanjutnya</button>
          </nav>
        ) : null}
      </section>
    );
  }

  return (
    <section
      id="layanan"
      className={`${fullBleed ? "relative left-1/2 w-screen -translate-x-1/2" : "w-full"} overflow-hidden bg-[var(--customer-background,#FFF8F2)]`}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-[var(--customer-primary,#A04100)]">
            Katalog JogjaHub
          </p>
          <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[var(--customer-text,#121C2A)] sm:text-4xl">
            Temukan layanan wisuda
          </h2>
          <p className="mt-3 leading-7 text-[var(--customer-muted,#5A4136)]">
            Cari layanan dari vendor lokal Yogyakarta dan pilih kategori yang sesuai kebutuhanmu.
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="hidden border border-[var(--customer-border,#E2BFB0)] bg-[var(--customer-surface,#FFFCF8)] p-5 lg:block">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--customer-border,#E2BFB0)] pb-3">
              <h3 className="font-display text-base font-bold text-[var(--customer-text,#121C2A)]">Filter kategori</h3>
              {(selectedCategory !== null || search || sortBy !== "default") ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[var(--customer-primary,#A04100)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary,#A04100)]"
                >
                  Reset
                </button>
              ) : null}
            </div>
            {categoriesLoading ? <p role="status" className="text-sm text-[var(--customer-muted,#5A4136)]">Memuat kategori...</p> : null}
            {categoryError ? (
              <div role="alert" className="text-sm text-[#BA1A1A]">
                <p>Kategori gagal dimuat: {categoryError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setCategoriesLoading(true);
                    setCategoryError("");
                    setCategoryRequest((request) => request + 1);
                  }}
                  className="mt-2 min-h-11 font-semibold underline underline-offset-2"
                >
                  Coba lagi
                </button>
              </div>
            ) : null}
            {!categoriesLoading && !categoryError && categories.length === 0 ? (
              <p className="text-sm text-[var(--customer-muted,#5A4136)]">Belum ada kategori.</p>
            ) : null}
            {!categoriesLoading && !categoryError && categories.length > 0 ? (
              <CategoryFilters categories={categories} selectedCategory={selectedCategory} onSelect={selectCategory} />
            ) : null}
          </aside>

          <div className="min-w-0">
            <details className="mb-4 border border-[var(--customer-border,#E2BFB0)] bg-[var(--customer-surface,#FFFCF8)] p-4 lg:hidden">
              <summary className="min-h-8 font-semibold text-[var(--customer-text,#121C2A)]">
                Filter kategori{selectedCategory !== null ? ` · ${categories.find((category) => category.id === selectedCategory)?.name ?? "aktif"}` : ""}
              </summary>
              <div className="mt-3">
                {categoriesLoading ? <p role="status" className="text-sm text-[var(--customer-muted,#5A4136)]">Memuat kategori...</p> : null}
                {categoryError ? (
                  <div role="alert" className="text-sm text-[#BA1A1A]">
                    <p>Kategori gagal dimuat: {categoryError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoriesLoading(true);
                        setCategoryError("");
                        setCategoryRequest((request) => request + 1);
                      }}
                      className="mt-2 min-h-11 font-semibold underline underline-offset-2"
                    >
                      Coba lagi
                    </button>
                  </div>
                ) : null}
                {!categoriesLoading && !categoryError && categories.length > 0 ? (
                  <CategoryFilters categories={categories} selectedCategory={selectedCategory} onSelect={selectCategory} />
                ) : null}
                {(selectedCategory !== null || search || sortBy !== "default") ? (
                  <button type="button" onClick={resetFilters} className="mt-3 min-h-11 font-semibold text-[var(--customer-primary,#A04100)] underline underline-offset-4">
                    Reset filter
                  </button>
                ) : null}
              </div>
            </details>

            <div className="mb-5 flex flex-col gap-4 border border-[var(--customer-border,#E2BFB0)] bg-[var(--customer-surface,#FFFCF8)] p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
              <div>
                <h3 className="font-display text-xl font-bold text-[var(--customer-text,#121C2A)]">Layanan pilihan di Jogja</h3>
                <p className="mt-1 text-sm text-[var(--customer-muted,#5A4136)]">
                  {pagination ? `${pagination.total} layanan ditemukan` : "Pilih layanan yang sesuai kebutuhan"}
                  {selectedCategory !== null ? ` · ${categories.find((category) => category.id === selectedCategory)?.name ?? ""}` : ""}
                </p>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <form role="search" onSubmit={(event) => event.preventDefault()} className="flex w-full gap-2 sm:w-64">
                  <label htmlFor="service-search" className="sr-only">Cari layanan atau vendor</label>
                  <input
                    id="service-search"
                    type="search"
                    value={search}
                    onChange={(event) => changeSearch(event.target.value)}
                    placeholder="Cari MUA, penginapan, vendor..."
                    className="min-h-11 min-w-0 flex-1 border border-[#8E7164] bg-[var(--customer-background,#FFF8F2)] px-3 text-sm text-[var(--customer-text,#121C2A)] placeholder:text-[var(--customer-muted,#5A4136)]"
                  />
                  {search ? (
                    <button
                      type="button"
                      onClick={() => changeSearch("")}
                      className="min-h-11 border border-[#8E7164] bg-[var(--customer-surface,#FFFCF8)] px-3 text-sm font-semibold text-[var(--customer-text,#121C2A)] hover:bg-[var(--customer-primary-soft,#FFF0E5)]"
                    >
                      Hapus
                    </button>
                  ) : null}
                </form>
                <label className="flex items-center gap-2 text-xs font-semibold text-[var(--customer-muted,#5A4136)]" htmlFor="dashboard-sort">
                  <span className="sr-only">Urutkan layanan</span>
                  <select
                    id="dashboard-sort"
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as SortOption)}
                    className="min-h-11 border border-[#8E7164] bg-[var(--customer-background,#FFF8F2)] px-3 text-sm font-medium text-[var(--customer-text,#121C2A)]"
                  >
                    <option value="default">Urutan awal</option>
                    <option value="price_asc">Harga terendah</option>
                    <option value="price_desc">Harga tertinggi</option>
                    <option value="rating_desc">Rating tertinggi</option>
                  </select>
                </label>
              </div>
            </div>

            {servicesLoading ? (
              <div role="status" aria-live="polite" className="border border-[var(--customer-border,#E2BFB0)] bg-[var(--customer-surface,#FFFCF8)] p-10 text-center text-[var(--customer-muted,#5A4136)]">
                Memuat layanan...
              </div>
            ) : servicesError ? (
              <div role="alert" className="border border-[#E2BFB0] bg-[#FFF0E5] p-8 text-center">
                <h4 className="font-display text-lg font-bold text-[#121C2A]">Layanan belum dapat dimuat</h4>
                <p className="mt-2 text-sm text-[#5A4136]">{servicesError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setServicesLoading(true);
                    setServicesError("");
                    setServicesRequest((request) => request + 1);
                  }}
                  className="mt-4 inline-flex min-h-11 items-center border border-[#121C2A] bg-[#FF6B00] px-5 font-bold text-[#121C2A] hover:bg-[#E85F00]"
                >
                  Coba lagi
                </button>
              </div>
            ) : displayedServices.length === 0 ? (
              <div className="border border-dashed border-[#8E7164] bg-[var(--customer-surface,#FFFCF8)] p-8 text-center">
                <h4 className="font-display text-lg font-bold text-[var(--customer-text,#121C2A)]">Layanan tidak ditemukan</h4>
                <p className="mt-2 text-sm text-[var(--customer-muted,#5A4136)]">Coba kata kunci atau kategori lain.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 min-h-11 font-semibold text-[var(--customer-primary,#A04100)] underline underline-offset-4"
                >
                  Tampilkan semua layanan
                </button>
              </div>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {displayedServices.map((service) => {
                    const image = getServiceImage(service);
                    return (
                      <Link
                        key={service.id}
                        href={`${ROUTES.services}/${service.id}`}
                        aria-label={`Lihat detail ${service.name}`}
                        className="group flex h-full min-w-0 flex-col overflow-hidden border border-[var(--customer-border,#E2BFB0)] bg-[var(--customer-surface,#FFFCF8)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--customer-primary,#A04100)] hover:bg-[var(--customer-primary-soft,#FFF0E5)]/35 motion-reduce:transform-none"
                      >
                        <div className="relative h-44 w-full overflow-hidden border-b border-[var(--customer-border,#E2BFB0)] bg-[var(--customer-primary-soft,#FFF0E5)]">
                          {image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={image} alt={service.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] motion-reduce:transform-none" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center p-4 text-center font-mono text-xs font-bold uppercase tracking-wider text-[var(--customer-primary,#A04100)]">
                              {service.subcategory?.name ?? "Layanan JogjaHub"}
                            </div>
                          )}
                          {service.subcategory ? (
                            <span className="absolute left-3 top-3 border border-[var(--customer-border,#E2BFB0)] bg-[var(--customer-surface,#FFFCF8)]/95 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--customer-primary,#A04100)]">
                              {service.subcategory.name}
                            </span>
                          ) : null}
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <h4 className="font-display line-clamp-2 text-base font-bold text-[var(--customer-text,#121C2A)]">{service.name}</h4>
                          <p className="mt-1 text-sm font-medium text-[var(--customer-text,#121C2A)]">{service.tenant?.business_name ?? "Vendor JogjaHub"}</p>
                          {service.tenant ? <p className="mt-1 line-clamp-1 text-xs text-[var(--customer-muted,#5A4136)]">{formatAddress(service.tenant.address)}</p> : null}
                          <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-[var(--customer-muted,#5A4136)]">{service.description}</p>
                          <div className="mt-4 flex items-end justify-between gap-2 border-t border-[var(--customer-border,#E2BFB0)] pt-3">
                            <p>
                              <span className="block text-xs text-[var(--customer-muted,#5A4136)]">Mulai dari</span>
                              <span className="font-display text-base font-extrabold text-[var(--customer-text,#121C2A)]">Rp{Number(service.price).toLocaleString("id-ID")}</span>
                            </p>
                            {service.reviews_avg_rating != null ? (
                              <span className="text-xs font-semibold text-[var(--customer-text,#121C2A)]" aria-label={`Rating ${service.reviews_avg_rating} dari 5`}>
                                <span aria-hidden="true">★</span> {Number(service.reviews_avg_rating).toFixed(1)}
                                {service.reviews_count ? ` (${service.reviews_count})` : ""}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {pagination && pagination.last_page > 1 ? (
                  <nav aria-label="Halaman katalog layanan" className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                      className="min-h-11 border border-[#8E7164] bg-[var(--customer-surface,#FFFCF8)] px-4 text-sm font-semibold text-[var(--customer-text,#121C2A)] hover:bg-[var(--customer-primary-soft,#FFF0E5)] disabled:opacity-50"
                    >
                      Sebelumnya
                    </button>
                    <span aria-live="polite" className="text-sm text-[var(--customer-muted,#5A4136)]">
                      Halaman {pagination.current_page} dari {pagination.last_page}
                    </span>
                    <button
                      type="button"
                      disabled={page >= pagination.last_page}
                      onClick={() => setPage((current) => Math.min(pagination.last_page, current + 1))}
                      className="min-h-11 border border-[#121C2A] bg-[#121C2A] px-4 text-sm font-semibold text-[#FFF8F2] hover:bg-[#1E293B] disabled:opacity-50"
                    >
                      Selanjutnya
                    </button>
                  </nav>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

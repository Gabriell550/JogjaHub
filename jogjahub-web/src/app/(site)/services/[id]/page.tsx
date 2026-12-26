import { notFound } from "next/navigation";
import { ApiError, apiGet } from "@/src/lib/api";
import { formatAddress } from "@/src/lib/formatAddress";
import { getServicePrimaryPhotoCandidates } from "@/src/lib/servicePhoto";
import type { Service } from "@/src/types/service";
import { ServiceBackLink } from "@/src/components/customer/ServiceBackLink";
import { ServiceBookingPanel } from "@/src/components/customer/ServiceBookingPanel";
import { ServicePhotoImg } from "@/src/components/shared/ServicePhotoImg";
import { ParallaxMedia } from "@/src/components/motion/Parallax";

interface ServiceResponse {
  success: boolean;
  data: Service;
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  let service: Service | null = null;
  let loadError: string | null = null;

  try {
    const response = await apiGet<ServiceResponse>(`/services/${id}`);
    service = response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    loadError =
      error instanceof ApiError
        ? error.message
        : "Detail layanan tidak dapat dimuat saat ini. Pastikan layanan server tersedia lalu coba lagi.";
  }

  if (!service) {
    return (
      <article className="mx-auto max-w-4xl py-4 sm:py-8">
        <ServiceBackLink />
        <div className="mt-5 border border-[#E2BFB0] bg-[#FFF0E5] p-6 sm:p-8" role="alert">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#A04100]">
            Layanan tidak tersedia
          </p>
          <h1 className="font-display mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#121C2A]">
            Detail layanan belum dapat ditampilkan
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5A4136]">{loadError}</p>
        </div>
      </article>
    );
  }

  const photoCandidates = getServicePrimaryPhotoCandidates(service);
  const fallbackBox = (
    <div className="flex h-full min-h-72 items-center justify-center bg-[#FFF0E5] p-8 text-center font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#A04100]">
      {service.subcategory?.name ?? "Layanan JogjaHub"}
    </div>
  );

  return (
    <article className="mx-auto max-w-6xl py-4 sm:py-8">
      <ServiceBackLink />
      <div className="mt-5 grid overflow-hidden border border-[#E2BFB0] bg-[#FFFCF8] lg:grid-cols-2">
        <div className="border-b border-[#E2BFB0] bg-[#FFF0E5] p-3 sm:p-5 lg:border-b-0 lg:border-r">
          <div className="relative min-h-72 w-full border border-[#E2BFB0] bg-[#FFF8F2] sm:min-h-96 lg:h-full">
            {photoCandidates.length > 0 ? (
              <ParallaxMedia range={32}>
                <ServicePhotoImg
                  candidates={photoCandidates}
                  alt={service.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  priority
                  fallback={fallbackBox}
                />
              </ParallaxMedia>
            ) : (
              fallbackBox
            )}
          </div>
        </div>
        <div className="flex flex-col p-6 sm:p-9">
          {service.subcategory ? (
            <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#A04100]">
              {service.subcategory.name}
            </p>
          ) : null}
          <h1 className="font-display mt-3 text-3xl font-extrabold tracking-[-0.04em] text-[#121C2A] sm:text-4xl">
            {service.name}
          </h1>
          {service.tenant?.business_name ? (
            <p className="mt-3 text-base font-bold text-[#121C2A]">{service.tenant.business_name}</p>
          ) : null}
          {service.tenant ? (
            <p className="mt-1.5 text-sm text-[#5A4136]">{formatAddress(service.tenant.address)}</p>
          ) : null}
          {service.reviews_avg_rating != null ? (
            <p
              className="mt-3 text-sm font-semibold text-[#121C2A]"
              aria-label={`Rating ${service.reviews_avg_rating} dari 5 berdasarkan ${service.reviews_count ?? 0} ulasan`}
            >
              <span aria-hidden="true" className="text-[#A04100]">★</span> {Number(service.reviews_avg_rating).toFixed(1)} dari 5
              {service.reviews_count ? ` · ${service.reviews_count} ulasan` : ""}
            </p>
          ) : null}
          <p className="mt-6 whitespace-pre-line leading-7 text-[#5A4136]">{service.description}</p>
          <div className="mt-8 border-t border-[#E2BFB0] pt-6">
            <p className="font-display text-2xl font-extrabold tracking-tight text-[#121C2A] sm:text-3xl">
              Rp{Number(service.price).toLocaleString("id-ID")}
            </p>
            <p className="mt-1 font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#5A4136]">
              {service.price_type === "per_night" ? "Per malam" : "Per sesi"}
            </p>
          </div>
          <ServiceBookingPanel key={service.id} service={service} />
        </div>
      </div>
    </article>
  );
}

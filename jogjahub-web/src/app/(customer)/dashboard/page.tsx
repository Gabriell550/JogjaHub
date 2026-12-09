import Image from "next/image";
import Link from "next/link";
import { ServiceDiscovery } from "@/src/components/landing/ServiceDiscovery";

export default function CustomerDashboardPage() {
  return (
    <>
      <section className="px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8">
        <div className="grid overflow-hidden border border-[var(--customer-border)] bg-[#1E293B] text-[#FFF8F2] md:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col items-start justify-center p-6 sm:p-8 lg:p-12">
            <h1 className="font-display max-w-xl text-3xl font-extrabold leading-[1.04] tracking-[-0.04em] sm:text-4xl lg:text-5xl">
              Siapkan wisudamu{" "}
              <em className="font-serif-italic text-[#FFAD6B]">di Jogja.</em>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-[#F2DCD0] sm:text-base">
              Cari MUA, kebaya, penginapan, dan hadiah wisuda dari usaha lokal Yogyakarta lalu pesan langsung dari akunmu.
            </p>
            <Link
              href="#layanan"
              className="mt-6 inline-flex min-h-12 items-center gap-4 border border-[#FFF8F2] bg-[#FF6B00] px-5 text-sm font-bold text-[#121C2A] transition-colors hover:bg-[#E85F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
            >
              Cari layanan <span aria-hidden="true">↓</span>
            </Link>
          </div>
          <div className="p-3 sm:p-4">
            <div className="relative min-h-48 h-full w-full overflow-hidden border-4 border-[#FFF8F2] bg-[#FFF0E5] md:min-h-64">
              <Image
                src="/images/hero-wisuda.png"
                alt="Ilustrasi persiapan MUA, fotografer, kebaya, dan layanan wisuda di Yogyakarta"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 42vw"
                className="object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>
      <ServiceDiscovery />
    </>
  );
}

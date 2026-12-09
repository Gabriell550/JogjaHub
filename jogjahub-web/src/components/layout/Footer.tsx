import Link from "next/link";
import { ROUTES } from "@/src/constants/routes";

export function Footer() {
  return (
    <footer className="bg-[#0F172A] pb-6 text-[#FFF8F2]">
      <div className="jh-weave-band jh-weave-band-light mb-8" aria-hidden="true" />
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href={ROUTES.registerTenant}
            className="font-display inline-flex min-h-11 items-center text-2xl font-bold tracking-[-0.04em] text-[#FFF8F2] underline-offset-4 hover:underline sm:text-3xl"
          >
            Daftar sebagai tenant
          </Link>
          <nav aria-label="Tautan footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold">
            <Link href={`${ROUTES.home}#layanan`} className="inline-flex min-h-11 items-center text-[#FFF8F2] underline-offset-4 hover:underline">
              Cari layanan
            </Link>
            <Link href={`${ROUTES.home}#cara-kerja`} className="inline-flex min-h-11 items-center text-[#FFF8F2] underline-offset-4 hover:underline">
              Cara pesan
            </Link>
            <Link href={ROUTES.registerCustomer} className="inline-flex min-h-11 items-center text-[#FFF8F2] underline-offset-4 hover:underline">
              Buat akun customer
            </Link>
            <Link href={ROUTES.login} className="inline-flex min-h-11 items-center text-[#FFF8F2] underline-offset-4 hover:underline">
              Masuk
            </Link>
          </nav>
        </div>

        <div
          aria-hidden="true"
          className="font-display my-5 overflow-hidden border-y border-[#FFF8F2]/20 py-2 text-center text-[min(16vw,220px)] font-extrabold leading-[0.94] tracking-[-0.06em] text-[#FFF8F2]/15 select-none"
        >
          JOGJAHUB
        </div>

        <small className="block font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#F2DCD0]">
          © {new Date().getFullYear()} JogjaHub · Yogyakarta
        </small>
      </div>
    </footer>
  );
}

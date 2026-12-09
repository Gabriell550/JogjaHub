import Image from "next/image";
import Link from "next/link";
import { LandingHeader } from "@/src/components/landing/LandingHeader";
import { LandingCatalogExperience } from "@/src/components/landing/LandingCatalogExperience";
import { RevealOnScroll } from "@/src/components/shared/RevealOnScroll";
import { ROUTES } from "@/src/constants/routes";
import "./landing.css";

export const metadata = {
  title: "JogjaHub | Layanan Wisuda di Yogyakarta",
  description: "Cari MUA, sewa kebaya, penginapan, dan hadiah wisuda dari usaha lokal Yogyakarta.",
};

const steps = [
  [
    "Buka detail layanan.",
    "Cek harga, informasi usaha, alamat, dan keterangan layanan sebelum memesan.",
  ],
  [
    "Masuk dengan akun customer.",
    "Gunakan akunmu untuk membuka formulir pemesanan dan memantau status pesanan di dashboard.",
  ],
  [
    "Isi rincian pesanan.",
    "Pilih slot waktu untuk layanan terjadwal atau tanggal masuk dan keluar untuk penginapan, lalu periksa total saat checkout.",
  ],
] as const;

export default function Home() {
  return (
    <div className="landing">
      <a className="skip" href="#konten">Lewati ke konten</a>
      <LandingHeader />
      <main id="konten" tabIndex={-1}>
        <section id="beranda" className="hero">
          <div className="frame hero-layout">
            <div className="intro">
              <h1 className="hero-title">
                <span className="hero-line-1">Persiapan</span>
                <span className="hero-line-2">wisuda</span>
                <em className="hero-line-3">di Jogja.</em>
              </h1>
              <p className="hero-copy">
                Cari MUA, sewa kebaya, penginapan, dan hadiah wisuda dari usaha lokal Yogyakarta.
              </p>
              <div className="hero-actions">
                <a className="cta" href="#layanan">
                  Cari layanan <span aria-hidden="true">↓</span>
                </a>
                <a className="under" href="#cara-kerja">
                  Lihat cara pesan
                </a>
              </div>
            </div>
            <figure className="hero-photo">
              <div className="hero-image">
                <Image
                  src="/images/fallback-dokumentasi.jpg"
                  alt="Topi toga dan buket bunga di studio foto"
                  fill
                  sizes="(max-width: 767px) calc(100vw - 56px), (max-width: 1023px) 39vw, (max-width: 1680px) 44vw, 700px"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
              <figcaption className="micro">Ilustrasi persiapan wisuda</figcaption>
            </figure>
          </div>
        </section>

        <LandingCatalogExperience />

        <RevealOnScroll>
          <section id="untuk-tenant" className="frame editorial">
            <div className="editorial-copy">
              <h2 tabIndex={-1}>Tampilkan usahamu di JogjaHub</h2>
              <p>
                Punya usaha rias, penginapan, atau hadiah wisuda? Tampilkan layananmu dan kelola pesanan dari akun tenant.
              </p>
              <Link className="cta" href={ROUTES.registerTenant}>
                Daftar sebagai tenant
              </Link>
            </div>
            <div className="editorial-photo">
              <Image
                src="/images/fallback-gifting.jpg"
                alt="Buket bunga dan kotak hadiah wisuda"
                fill
                sizes="(max-width: 767px) calc(100vw - 32px), 50vw"
              />
            </div>
          </section>
        </RevealOnScroll>

        <section id="cara-kerja" className="frame guide">
          <RevealOnScroll>
            <div>
              <h2 tabIndex={-1}>Cara pesan layanan</h2>
              <a className="under" href="#layanan">Kembali ke katalog</a>
            </div>
          </RevealOnScroll>
          <div>
            <ol role="list">
              {steps.map(([title, description], index) => (
                <li key={title}>
                  <RevealOnScroll delayMs={index * 80} className="guide-step">
                    <span className="micro" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{title}</h3>
                      <p>{description}</p>
                    </div>
                  </RevealOnScroll>
                </li>
              ))}
            </ol>
            <p className="demo-note">Pembayaran disimulasikan dalam mode demo.</p>
          </div>
        </section>
      </main>
      <footer>
        <div className="frame">
          <div className="footer-links">
            <Link className="foot-cta" href={ROUTES.registerTenant}>Daftar sebagai tenant</Link>
            <nav aria-label="Tautan footer">
              <a href="#layanan">Cari layanan</a>
              <a href="#cara-kerja">Cara pesan</a>
              <Link href={ROUTES.registerCustomer}>Buat akun customer</Link>
              <Link href={ROUTES.login}>Masuk</Link>
            </nav>
          </div>
          <div className="giant" aria-hidden="true">JOGJAHUB</div>
          <small className="micro">© {new Date().getFullYear()} JogjaHub · Yogyakarta</small>
        </div>
      </footer>
    </div>
  );
}

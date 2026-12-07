import Image from "next/image";
import Link from "next/link";
import { Playfair_Display } from "next/font/google";
import { ServiceDiscovery } from "@/src/components/landing/ServiceDiscovery";
import { LandingHeader } from "@/src/components/landing/LandingHeader";
import { ROUTES } from "@/src/constants/routes";
import "./landing.css";

const playfair = Playfair_Display({ subsets: ["latin"], style: "italic", weight: "400", variable: "--landing-serif" });
export const metadata = { title: "JogjaHub | Layanan Wisuda di Yogyakarta" };
const categories = ["Rias & busana", "Penginapan", "Hadiah wisuda"];
const steps = [
  ["Buka detail layanan.", "Cek harga, informasi usaha, dan keterangan layanan."],
  ["Masuk dengan akun customer.", "Gunakan akunmu untuk membuka formulir pemesanan di detail layanan."],
  ["Isi rincian pesanan.", "Pilih slot waktu untuk layanan terjadwal atau tanggal masuk dan keluar untuk penginapan. Cek kembali total saat checkout."],
];

export default function Home() {
  return (
    <div className={`landing ${playfair.variable}`}>
      <a className="skip" href="#konten">Lewati ke konten</a>
      <LandingHeader />
      <main id="konten" tabIndex={-1}>
        <section id="beranda" className="hero">
          <div className="frame hero-layout">
            <div className="intro">
              <h1>Persiapan <span>wisuda</span> <em>di Jogja.</em></h1>
              <p>Cari MUA, sewa kebaya, penginapan, dan hadiah wisuda dari usaha lokal Yogyakarta.</p>
              <a className="cta" href="#layanan">Cari layanan <span aria-hidden="true">↓</span></a>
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
        <div className="category-band">
          <ul className="frame" role="list">
            {categories.map((category) => <li key={category}>{category}</li>)}
          </ul>
        </div>
        <ServiceDiscovery landing />
        <section id="untuk-tenant" className="frame editorial">
          <div className="editorial-copy">
            <h2 tabIndex={-1}>Tampilkan usahamu di JogjaHub</h2>
            <p>Punya usaha rias, penginapan, atau hadiah wisuda? Tampilkan layananmu dan kelola pesanan dari akun tenant.</p>
            <Link className="cta" href={ROUTES.registerTenant}>Daftar sebagai tenant</Link>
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
        <section id="cara-kerja" className="frame guide">
          <div>
            <h2 tabIndex={-1}>Cara pesan layanan</h2>
            <a className="under" href="#layanan">Kembali ke katalog</a>
          </div>
          <div>
            <ol role="list">
              {steps.map(([title, description], index) => (
                <li key={title}>
                  <span className="micro" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <div><h3>{title}</h3><p>{description}</p></div>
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
            </nav>
          </div>
          <div className="giant" aria-hidden="true">JOGJAHUB</div>
          <small className="micro">© {new Date().getFullYear()} JogjaHub</small>
        </div>
      </footer>
    </div>
  );
}


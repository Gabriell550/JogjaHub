"use client";

import { Suspense, type FormEvent, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/src/hooks/useAuth";
import { ROUTES } from "@/src/constants/routes";

type LoginRole = "customer" | "tenant";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [role, setRole] = useState<LoginRole>(() =>
    searchParams.get("role") === "tenant" ? "tenant" : "customer",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [error, setError] = useState(() =>
    searchParams.get("registered") === "tenant"
      ? "Registrasi berhasil. Masuk untuk melihat status persetujuan akunmu."
      : "",
  );
  const [statusVariant, setStatusVariant] = useState<"error" | "info">(() =>
    searchParams.get("registered") === "tenant" ? "info" : "error",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError("");
    setStatusVariant("error");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (password.length < 6) {
      setError("Kata sandi harus terdiri dari minimal 6 karakter.");
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await login({ email: email.trim(), password, role });
      router.push(
        session.user.role === "customer"
          ? ROUTES.dashboard
          : session.tenantStatus === "approved"
            ? ROUTES.vendor
            : ROUTES.vendorProfile,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Login gagal. Periksa kembali data akunmu.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-dvh bg-[#FFF8F2] text-[#121C2A] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section
        className="flex flex-col justify-between bg-[#1E293B] text-[#FFF8F2]"
        aria-label="Tentang JogjaHub"
      >
        <div className="flex flex-1 flex-col justify-between px-6 py-7 sm:px-10 sm:py-10 lg:px-14 lg:py-12">
          <div className="flex items-center justify-between gap-4">
            <Link
              href={ROUTES.home}
              className="font-display inline-flex min-h-11 items-center text-2xl font-extrabold tracking-[-0.07em] text-[#FFF8F2] focus-visible:outline-[#FF6B00]"
            >
              <span className="text-[#FF8C3B]">Jogja</span>Hub
            </Link>
            <span className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#F2DCD0]">
              Yogyakarta
            </span>
          </div>

          <div className="my-8 space-y-6 lg:my-10">
            <figure className="border border-[#E2BFB0]/40 bg-[#FFF8F2] p-2.5 sm:p-3">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#FFF0E5]">
                <Image
                  src="/images/fallback-dokumentasi.jpg"
                  alt="Topi toga dan buket bunga wisuda"
                  fill
                  sizes="(max-width: 1023px) 100vw, 44vw"
                  priority
                  className="object-cover"
                />
              </div>
              <figcaption className="pt-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.105em] text-[#5A4136]">
                Katalog usaha lokal Yogyakarta
              </figcaption>
            </figure>

            <div className="max-w-lg">
              <h1 className="font-display text-3xl font-extrabold leading-[1.04] tracking-[-0.04em] text-[#FFF8F2] sm:text-4xl lg:text-5xl">
                Persiapan wisuda{" "}
                <em className="font-serif-italic text-[#FFAD6B]">lebih tertata.</em>
              </h1>
              <p className="mt-4 text-sm leading-6 text-[#F2DCD0] sm:text-base">
                Masuk untuk memesan MUA, sewa kebaya, penginapan, dan hadiah wisuda atau mengelola katalog layanan usahamu.
              </p>
            </div>
          </div>

          <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#F2DCD0]/85">
            Akun customer dan tenant dalam satu portal
          </p>
        </div>

        <div className="jh-weave-band jh-weave-band-light" aria-hidden="true" />
      </section>

      <section
        className="flex items-center justify-center px-4 py-8 sm:px-8 lg:px-12 lg:py-12"
        aria-label="Masuk ke akun JogjaHub"
      >
        <div className="w-full max-w-[460px] border border-[#E2BFB0] bg-[#FFFCF8] px-5 py-7 sm:px-9 sm:py-9">
          <Link
            href={ROUTES.home}
            className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#A04100] underline-offset-4 hover:underline"
          >
            <span aria-hidden="true">&larr;</span>
            Kembali ke beranda
          </Link>

          <div
            role="group"
            aria-label="Masuk sebagai"
            className="mb-6 grid grid-cols-2 border border-[#8E7164] bg-[#FFF8F2] p-1"
          >
            {(["customer", "tenant"] as const).map((accountRole) => (
              <button
                key={accountRole}
                type="button"
                aria-pressed={role === accountRole}
                onClick={() => {
                  setRole(accountRole);
                  setError("");
                  setStatusVariant("error");
                }}
                className={`min-h-11 px-3 text-sm font-bold transition-colors ${
                  role === accountRole
                    ? "border border-[#121C2A] bg-[#FF6B00] text-[#121C2A]"
                    : "text-[#5A4136] hover:bg-[#FFF0E5] hover:text-[#121C2A]"
                }`}
              >
                {accountRole === "customer" ? "Customer" : "Tenant"}
              </button>
            ))}
          </div>

          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#A04100]">
              {role === "tenant" ? "Akses portal tenant" : "Akses akun customer"}
            </p>
            <h2
              id="login-title"
              className="font-display mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#121C2A] sm:text-3xl"
            >
              Masuk ke JogjaHub
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#5A4136]">
              {role === "tenant"
                ? "Kelola layanan, slot jadwal, dan pesanan yang masuk ke tokomu."
                : "Pantau pesanan aktif, riwayat transaksi, dan lanjutkan pemesanan layanan."}
            </p>

            <form
              className="mt-6 space-y-4"
              onSubmit={handleSubmit}
              noValidate
              aria-labelledby="login-title"
            >
              <label className="block text-sm font-semibold text-[#121C2A]" htmlFor="email">
                Email
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@email.com"
                  className="mt-1.5 min-h-12 w-full border border-[#8E7164] bg-[#FFF8F2] px-3.5 py-2.5 text-sm font-normal text-[#121C2A] placeholder:text-[#5A4136] transition-colors focus:border-[#A04100] focus:bg-[#FFFCF8]"
                />
              </label>

              <label className="block text-sm font-semibold text-[#121C2A]" htmlFor="password">
                Kata sandi
                <span className="relative mt-1.5 block">
                  <input
                    id="password"
                    name="password"
                    type={isPasswordVisible ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="min-h-12 w-full border border-[#8E7164] bg-[#FFF8F2] py-2.5 pl-3.5 pr-12 text-sm font-normal text-[#121C2A] placeholder:text-[#5A4136] transition-colors focus:border-[#A04100] focus:bg-[#FFFCF8]"
                  />
                  <button
                    type="button"
                    onClick={() => setIsPasswordVisible((visible) => !visible)}
                    aria-label={isPasswordVisible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    aria-pressed={isPasswordVisible}
                    className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-[#5A4136] transition-colors hover:bg-[#FFF0E5] hover:text-[#121C2A]"
                  >
                    {isPasswordVisible ? (
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                        <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.5 0 9 7 9 7a15.4 15.4 0 0 1-3.1 3.9M6.2 6.2C3.9 7.8 3 12 3 12s3.5 7 9 7a10.7 10.7 0 0 0 2.1-.2" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7Z" />
                        <circle cx="12" cy="12" r="2.5" />
                      </svg>
                    )}
                  </button>
                </span>
              </label>

              {error ? (
                <p
                  role={statusVariant === "info" ? "status" : "alert"}
                  className={`border p-3 text-sm leading-5 ${
                    statusVariant === "info"
                      ? "border-[#E2BFB0] bg-[#FFF0E5] text-[#7B3200]"
                      : "border-[#BA1A1A]/40 bg-[#FFF0EE] text-[#8F1712]"
                  }`}
                >
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-12 w-full items-center justify-center border border-[#121C2A] bg-[#FF6B00] px-4 py-3 text-sm font-bold text-[#121C2A] transition-colors hover:bg-[#E85F00] disabled:opacity-60"
              >
                {isSubmitting ? "Memproses..." : "Masuk ke JogjaHub"}
              </button>
            </form>
          </div>

          <p className="mt-7 border-t border-[#E2BFB0] pt-5 text-center text-sm text-[#5A4136]">
            Belum punya akun?{" "}
            <Link
              href={role === "tenant" ? ROUTES.registerTenant : ROUTES.registerCustomer}
              className="font-bold text-[#A04100] underline-offset-4 hover:underline"
            >
              {role === "tenant" ? "Daftar sebagai tenant" : "Buat akun customer"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

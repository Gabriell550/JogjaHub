"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/hooks/useAuth";
import { ROUTES } from "@/src/constants/routes";

export default function AdminLoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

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
      const session = await login({ email: email.trim(), password, role: "admin" });
      if (session.user.role !== "admin") {
        setError("Akun ini bukan akun admin.");
        return;
      }
      router.push("/admin");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Login gagal. Periksa kembali email dan kata sandi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col justify-between bg-[#FFF8F2] text-[#121C2A]">
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <section
          className="w-full max-w-md border border-[#E2BFB0] bg-[#FFFCF8] p-7 sm:p-9"
          aria-labelledby="admin-login-title"
        >
          <Link
            href={ROUTES.home}
            className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#A04100] underline-offset-4 hover:underline"
          >
            <span aria-hidden="true">&larr;</span>
            Kembali ke beranda
          </Link>

          <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#A04100]">
            Portal Admin
          </p>
          <h1
            id="admin-login-title"
            className="font-display mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[#121C2A]"
          >
            Masuk Admin <span className="font-serif-italic text-[#A04100]">JogjaHub</span>
          </h1>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
            <label className="block text-sm font-semibold text-[#121C2A]" htmlFor="email">
              Email
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@jogjahub.id"
                className="mt-1.5 min-h-12 w-full border border-[#8E7164] bg-[#FFF8F2] px-3.5 text-sm font-normal text-[#121C2A] placeholder:text-[#5A4136] focus:border-[#A04100] focus:bg-[#FFFCF8]"
              />
            </label>
            <label className="block text-sm font-semibold text-[#121C2A]" htmlFor="password">
              Kata sandi
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Masukkan kata sandi"
                className="mt-1.5 min-h-12 w-full border border-[#8E7164] bg-[#FFF8F2] px-3.5 text-sm font-normal text-[#121C2A] placeholder:text-[#5A4136] focus:border-[#A04100] focus:bg-[#FFFCF8]"
              />
            </label>
            {error ? (
              <p role="alert" className="border border-[#BA1A1A]/40 bg-[#FFF0EE] p-3 text-sm text-[#8F1712]">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-12 w-full border border-[#121C2A] bg-[#121C2A] font-bold text-[#FFF8F2] transition-colors hover:bg-[#1E293B] disabled:opacity-60"
            >
              {isSubmitting ? "Memproses..." : "Masuk sebagai Admin"}
            </button>
          </form>
        </section>
      </div>
      <div className="jh-weave-band" aria-hidden="true" />
    </main>
  );
}

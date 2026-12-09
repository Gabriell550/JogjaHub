"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/src/constants/routes";
import { useAuth } from "@/src/hooks/useAuth";
import type { RegisterTenantPayload } from "@/src/features/auth/types";

type RegistrationRole = "customer" | "tenant";
type FieldName =
  | "name"
  | "email"
  | "phone"
  | "address"
  | "categories"
  | "location"
  | "password"
  | "passwordConfirmation"
  | "documents";
type FieldErrors = Partial<Record<FieldName, string>>;

const tenantCategories = [
  { value: "salon_mua", label: "Salon & MUA" },
  { value: "butik_wisuda", label: "Butik Busana Wisuda" },
  { value: "penginapan", label: "Penginapan" },
  { value: "selempang_plakat", label: "Selempang & Plakat" },
  { value: "akrilik", label: "Akrilik" },
  { value: "florist", label: "Florist" },
] as const;

export function RegistrationPage({ role }: { role: RegistrationRole }) {
  const isTenant = role === "tenant";
  const router = useRouter();
  const { registerCustomer, registerTenant } = useAuth();
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [ktp, setKtp] = useState<File | null>(null);
  const [nib, setNib] = useState<File | null>(null);
  const [portfolio, setPortfolio] = useState<File | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const shouldFocusErrorsRef = useRef(false);

  useEffect(() => {
    if (!shouldFocusErrorsRef.current || (!Object.keys(errors).length && !formError)) return;
    shouldFocusErrorsRef.current = false;
    errorSummaryRef.current?.focus();
  }, [errors, formError]);

  function getFieldError(field: FieldName): string | undefined {
    switch (field) {
      case "name":
        if (!name.trim()) return isTenant ? "Nama bisnis wajib diisi." : "Nama lengkap wajib diisi.";
        if (name.trim().length > 255) return "Nama maksimal 255 karakter.";
        return undefined;
      case "email":
        if (!email.trim()) return "Email wajib diisi.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Masukkan alamat email yang valid.";
        return undefined;
      case "phone":
        if (phone.trim().length > 20) return "Nomor HP maksimal 20 karakter.";
        return undefined;
      case "address":
        if (address.length > 1000) return "Alamat maksimal 1000 karakter.";
        return undefined;
      case "categories":
        return categories.length ? undefined : "Pilih minimal satu kategori layanan.";
      case "location": {
        const lat = Number(latitude);
        const lng = Number(longitude);
        if (!latitude.trim() || !longitude.trim()) return "Pilih atau masukkan koordinat lokasi usaha.";
        if (!Number.isFinite(lat) || lat < -90 || lat > 90) return "Latitude harus berada antara -90 dan 90.";
        if (!Number.isFinite(lng) || lng < -180 || lng > 180) return "Longitude harus berada antara -180 dan 180.";
        return undefined;
      }
      case "password":
        if (password.length < 8) return "Kata sandi harus terdiri dari minimal 8 karakter.";
        return undefined;
      case "passwordConfirmation":
        if (!passwordConfirmation) return "Konfirmasi kata sandi wajib diisi.";
        if (password !== passwordConfirmation) return "Konfirmasi kata sandi tidak sama.";
        return undefined;
      case "documents":
        if (!ktp) return "Unggah KTP pemilik.";
        if (!nib && !portfolio) return "Unggah NIB atau portofolio layanan.";
        if (ktp.size > 2 * 1024 * 1024) return "Ukuran KTP maksimal 2 MB.";
        if (nib && nib.size > 2 * 1024 * 1024) return "Ukuran NIB maksimal 2 MB.";
        if (portfolio && portfolio.size > 5020 * 1024) return "Ukuran portofolio maksimal 5020 KB.";
        return undefined;
      default:
        return undefined;
    }
  }

  function validate(): FieldErrors {
    const fields: FieldName[] = isTenant
      ? ["name", "email", "phone", "address", "categories", "location", "password", "passwordConfirmation", "documents"]
      : ["name", "email", "phone", "password", "passwordConfirmation"];
    return Object.fromEntries(
      fields.flatMap((field) => {
        const message = getFieldError(field);
        return message ? [[field, message]] : [];
      }),
    ) as FieldErrors;
  }

  function validateField(field: FieldName) {
    const message = getFieldError(field);
    setErrors((current) => ({ ...current, [field]: message }));
  }

  function setFieldValue(field: FieldName, update: () => void) {
    update();
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError("");
  }

  function useCurrentLocation() {
    setLocationMessage("");
    if (!navigator.geolocation) {
      setLocationMessage("Browser ini tidak mendukung akses lokasi. Masukkan koordinat secara manual.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLatitude(coords.latitude.toFixed(6));
        setLongitude(coords.longitude.toFixed(6));
        setErrors((current) => ({ ...current, location: undefined }));
      },
      () => setLocationMessage("Lokasi tidak dapat diakses. Izinkan akses lokasi atau masukkan koordinat secara manual."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    setFormError("");
    if (Object.keys(nextErrors).length) {
      shouldFocusErrorsRef.current = true;
      return;
    }

    setIsSubmitting(true);
    try {
      if (isTenant) {
        const payload: RegisterTenantPayload = {
          name: name.trim(),
          email: email.trim(),
          password,
          password_confirmation: passwordConfirmation,
          phone: phone.trim() || undefined,
          address: address.trim() || undefined,
          categories,
          latitude: Number(latitude),
          longitude: Number(longitude),
          ktp: ktp ?? undefined,
          nib: nib ?? undefined,
          portfolio: portfolio ?? undefined,
        };
        await registerTenant(payload);
        router.push(`${ROUTES.login}?registered=tenant&role=tenant`);
      } else {
        await registerCustomer({
          name: name.trim(),
          email: email.trim(),
          password,
          password_confirmation: passwordConfirmation,
          phone: phone.trim() || undefined,
        });
        router.push(ROUTES.dashboard);
      }
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : "Registrasi gagal. Periksa kembali data yang kamu masukkan.",
      );
      shouldFocusErrorsRef.current = true;
    } finally {
      setIsSubmitting(false);
    }
  }

  const fieldClassName =
    "mt-1.5 min-h-12 w-full border border-[#8E7164] bg-[#FFF8F2] px-3.5 py-2.5 text-sm font-normal text-[#121C2A] placeholder:text-[#5A4136] transition-colors focus:border-[#A04100] focus:bg-[#FFFCF8] aria-[invalid=true]:border-[#BA1A1A]";
  const errorClassName = "mt-1.5 block text-sm leading-5 text-[#BA1A1A]";

  return (
    <main className="grid min-h-dvh bg-[#FFF8F2] text-[#121C2A] lg:grid-cols-[minmax(360px,0.82fr)_minmax(520px,1.18fr)]">
      <aside
        className="flex flex-col justify-between bg-[#1E293B] text-[#FFF8F2] lg:sticky lg:top-0 lg:h-dvh"
        aria-label="Tentang JogjaHub"
      >
        <div className="flex flex-1 flex-col justify-between px-6 py-7 sm:px-10 sm:py-9 lg:px-12 lg:py-11">
          <div className="flex items-center justify-between gap-4">
            <Link
              href={ROUTES.home}
              className="inline-flex min-h-11 items-center gap-2 border border-[#FFF8F2]/35 px-4 text-sm font-semibold text-[#FFF8F2] transition-colors hover:bg-[#FFF8F2]/10 focus-visible:outline-[#FF6B00]"
            >
              <span aria-hidden="true">&larr;</span>
              Kembali ke beranda
            </Link>
            <span className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#F2DCD0]">
              {isTenant ? "Tenant" : "Customer"}
            </span>
          </div>

          <div className="my-7 space-y-6">
            <figure className="border border-[#E2BFB0]/40 bg-[#FFF8F2] p-2.5">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#FFF0E5]">
                <Image
                  src={isTenant ? "/images/fallback-gifting.jpg" : "/images/fallback-dokumentasi.jpg"}
                  alt={isTenant ? "Buket bunga dan kotak hadiah wisuda" : "Topi toga dan buket bunga di studio foto"}
                  fill
                  sizes="(max-width: 1023px) 100vw, 38vw"
                  priority
                  className="object-cover"
                />
              </div>
              <figcaption className="pt-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.105em] text-[#5A4136]">
                {isTenant ? "Etalase usaha lokal Jogja" : "Persiapan wisuda di Yogyakarta"}
              </figcaption>
            </figure>

            <div>
              <h1 className="font-display text-3xl font-extrabold leading-[1.05] tracking-[-0.04em] text-[#FFF8F2] sm:text-4xl">
                {isTenant ? (
                  <>
                    Tampilkan usahamu{" "}
                    <em className="font-serif-italic text-[#FFAD6B]">di JogjaHub.</em>
                  </>
                ) : (
                  <>
                    Buat akun{" "}
                    <em className="font-serif-italic text-[#FFAD6B]">customer.</em>
                  </>
                )}
              </h1>
              <p className="mt-3 max-w-md text-sm leading-6 text-[#F2DCD0] sm:text-base">
                {isTenant
                  ? "Daftarkan layanan rias, busana, penginapan, atau hadiah wisuda dan kelola pesanan dari portal tenant."
                  : "Simpan jadwal, bandingkan layanan lokal Yogyakarta, dan pantau status pemesanan dari satu tempat."}
              </p>
            </div>
          </div>

          <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#F2DCD0]/80">
            JogjaHub · Layanan Wisuda Yogyakarta
          </p>
        </div>
        <div className="jh-weave-band jh-weave-band-light" aria-hidden="true" />
      </aside>

      <section
        className="flex min-w-0 justify-center px-4 py-8 sm:px-8 sm:py-10 lg:px-14 lg:py-12"
        aria-labelledby="register-title"
      >
        <div className="w-full max-w-[580px] border border-[#E2BFB0] bg-[#FFFCF8] p-5 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2BFB0] pb-5">
            <Link
              href={ROUTES.home}
              className="font-display inline-flex min-h-11 items-center text-2xl font-extrabold tracking-[-0.07em] text-[#121C2A]"
            >
              <span className="text-[#7B3200]">Jogja</span>Hub
            </Link>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Link
                href={isTenant ? ROUTES.registerCustomer : ROUTES.registerTenant}
                className="inline-flex min-h-11 items-center text-[#A04100] underline-offset-4 hover:underline"
              >
                {isTenant ? "Daftar sebagai customer" : "Daftar sebagai tenant"}
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#A04100]">
              {isTenant ? "Pendaftaran Tenant" : "Pendaftaran Customer"}
            </p>
            <h2
              id="register-title"
              className="font-display mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[#121C2A]"
            >
              Buat akun baru
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#5A4136]">
              {isTenant
                ? "Lengkapi profil usaha dan dokumen verifikasi untuk mengajukan akun tenant."
                : "Isi data singkat di bawah untuk mulai memesan layanan wisuda di Yogyakarta."}
            </p>
          </div>

          <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
            {Object.keys(errors).length > 0 || formError ? (
              <div
                ref={errorSummaryRef}
                tabIndex={-1}
                role="alert"
                aria-labelledby="register-error-title"
                className="border border-[#BA1A1A]/45 bg-[#FFF0EE] p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BA1A1A]"
              >
                <h3 id="register-error-title" className="font-bold text-[#8F1712]">
                  {formError ? "Registrasi belum berhasil" : "Periksa kembali data berikut"}
                </h3>
                {formError ? (
                  <p className="mt-1 text-sm leading-5 text-[#8F1712]">{formError}</p>
                ) : (
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[#8F1712]">
                    {Object.entries(errors)
                      .filter((entry): entry is [FieldName, string] => Boolean(entry[1]))
                      .map(([field, message]) => (
                        <li key={field}>
                          <a href={`#${field}`} className="underline underline-offset-2">
                            {message}
                          </a>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            ) : null}

            <label htmlFor="name" className="block text-sm font-semibold text-[#121C2A]">
              <span>{isTenant ? "Nama bisnis / toko" : "Nama lengkap"}</span>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete={isTenant ? "organization" : "name"}
                required
                maxLength={255}
                value={name}
                onChange={(event) => setFieldValue("name", () => setName(event.target.value))}
                onBlur={() => validateField("name")}
                placeholder={isTenant ? "Masukkan nama usaha atau toko" : "Masukkan nama lengkap"}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "name-error" : undefined}
                className={fieldClassName}
              />
              {errors.name ? <span id="name-error" className={errorClassName}>{errors.name}</span> : null}
            </label>

            {isTenant ? (
              <>
                <fieldset id="categories" className="min-w-0" aria-describedby={errors.categories ? "categories-error" : undefined}>
                  <legend className="text-sm font-semibold text-[#121C2A]">
                    Kategori layanan <span className="font-normal text-[#5A4136]">(pilih minimal satu)</span>
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {tenantCategories.map((category) => (
                      <label
                        key={category.value}
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-2 border px-3.5 py-2 text-sm font-semibold transition-colors ${
                          categories.includes(category.value)
                            ? "border-[#A04100] bg-[#FFF0E5] text-[#7B3200]"
                            : "border-[#8E7164] bg-[#FFF8F2] text-[#121C2A] hover:bg-[#FFF0E5]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          name="categories"
                          value={category.value}
                          checked={categories.includes(category.value)}
                          onChange={(event) => {
                            setCategories((current) =>
                              event.target.checked
                                ? [...current, category.value]
                                : current.filter((value) => value !== category.value),
                            );
                            setErrors((current) => ({ ...current, categories: undefined }));
                          }}
                          className="h-4 w-4 accent-[#A04100]"
                        />
                        {category.label}
                      </label>
                    ))}
                  </div>
                  {errors.categories ? <p id="categories-error" className={errorClassName}>{errors.categories}</p> : null}
                </fieldset>

                <label htmlFor="address" className="block text-sm font-semibold text-[#121C2A]">
                  Alamat <span className="font-normal text-[#5A4136]">(opsional)</span>
                  <textarea
                    id="address"
                    name="address"
                    rows={3}
                    maxLength={1000}
                    value={address}
                    onChange={(event) => setFieldValue("address", () => setAddress(event.target.value))}
                    onBlur={() => validateField("address")}
                    placeholder="Alamat jalan, kecamatan, dan kota"
                    aria-invalid={Boolean(errors.address)}
                    aria-describedby={errors.address ? "address-error" : undefined}
                    className={`${fieldClassName} min-h-24`}
                  />
                  {errors.address ? <span id="address-error" className={errorClassName}>{errors.address}</span> : null}
                </label>

                <fieldset id="location" className="min-w-0" aria-describedby={errors.location ? "location-error" : "location-help"}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <legend className="text-sm font-semibold text-[#121C2A]">Titik lokasi usaha</legend>
                    <button
                      type="button"
                      onClick={useCurrentLocation}
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-[#A04100] underline-offset-4 hover:underline"
                    >
                      Gunakan lokasi saat ini
                    </button>
                  </div>
                  <p id="location-help" className="mt-1 text-xs leading-5 text-[#5A4136]">
                    Izinkan browser mengambil lokasi usaha atau masukkan koordinat secara manual.
                  </p>
                  {locationMessage ? <p role="status" className="mt-1 text-sm text-[#7B3200]">{locationMessage}</p> : null}
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    <label htmlFor="latitude" className="text-xs font-semibold text-[#5A4136]">
                      Latitude
                      <input
                        id="latitude"
                        name="latitude"
                        type="number"
                        step="any"
                        min="-90"
                        max="90"
                        value={latitude}
                        onChange={(event) => setFieldValue("location", () => setLatitude(event.target.value))}
                        onBlur={() => validateField("location")}
                        placeholder="-7.795600"
                        aria-invalid={Boolean(errors.location)}
                        aria-describedby={errors.location ? "location-error" : "location-help"}
                        className={`${fieldClassName} min-h-11`}
                      />
                    </label>
                    <label htmlFor="longitude" className="text-xs font-semibold text-[#5A4136]">
                      Longitude
                      <input
                        id="longitude"
                        name="longitude"
                        type="number"
                        step="any"
                        min="-180"
                        max="180"
                        value={longitude}
                        onChange={(event) => setFieldValue("location", () => setLongitude(event.target.value))}
                        onBlur={() => validateField("location")}
                        placeholder="110.369500"
                        aria-invalid={Boolean(errors.location)}
                        aria-describedby={errors.location ? "location-error" : "location-help"}
                        className={`${fieldClassName} min-h-11`}
                      />
                    </label>
                  </div>
                  {errors.location ? <p id="location-error" className={errorClassName}>{errors.location}</p> : null}
                </fieldset>
              </>
            ) : null}

            <label htmlFor="email" className="block text-sm font-semibold text-[#121C2A]">
              Email
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoCapitalize="none"
                autoComplete="email"
                required
                maxLength={255}
                value={email}
                onChange={(event) => setFieldValue("email", () => setEmail(event.target.value))}
                onBlur={() => validateField("email")}
                placeholder="email@contoh.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
                className={fieldClassName}
              />
              {errors.email ? <span id="email-error" className={errorClassName}>{errors.email}</span> : null}
            </label>

            <label htmlFor="phone" className="block text-sm font-semibold text-[#121C2A]">
              {isTenant ? "Nomor telepon / WhatsApp" : "Nomor HP"}{" "}
              <span className="font-normal text-[#5A4136]">(opsional)</span>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={20}
                value={phone}
                onChange={(event) => setFieldValue("phone", () => setPhone(event.target.value))}
                onBlur={() => validateField("phone")}
                placeholder="08xxxxxxxxxx"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : undefined}
                className={fieldClassName}
              />
              {errors.phone ? <span id="phone-error" className={errorClassName}>{errors.phone}</span> : null}
            </label>

            <label htmlFor="password" className="block text-sm font-semibold text-[#121C2A]">
              Kata sandi
              <span className="relative mt-1.5 block">
                <input
                  id="password"
                  name="password"
                  type={passwordVisible ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setFieldValue("password", () => setPassword(event.target.value))}
                  onBlur={() => validateField("password")}
                  placeholder="Minimal 8 karakter"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "password-error" : "password-help"}
                  className={`${fieldClassName} mt-0 pr-12`}
                />
                <button
                  type="button"
                  aria-label={passwordVisible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-pressed={passwordVisible}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-[#5A4136] hover:bg-[#FFF0E5] hover:text-[#121C2A]"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                    <path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" />
                    <circle cx="12" cy="12" r="2.5" />
                  </svg>
                </button>
              </span>
              {errors.password ? (
                <span id="password-error" className={errorClassName}>{errors.password}</span>
              ) : (
                <span id="password-help" className="mt-1 block text-xs font-normal text-[#5A4136]">Minimal 8 karakter</span>
              )}
            </label>

            <label htmlFor="passwordConfirmation" className="block text-sm font-semibold text-[#121C2A]">
              Konfirmasi kata sandi
              <input
                id="passwordConfirmation"
                name="password_confirmation"
                type={passwordVisible ? "text" : "password"}
                autoComplete="new-password"
                required
                value={passwordConfirmation}
                onChange={(event) => setFieldValue("passwordConfirmation", () => setPasswordConfirmation(event.target.value))}
                onBlur={() => validateField("passwordConfirmation")}
                placeholder="Ulangi kata sandi"
                aria-invalid={Boolean(errors.passwordConfirmation)}
                aria-describedby={errors.passwordConfirmation ? "password-confirmation-error" : undefined}
                className={fieldClassName}
              />
              {errors.passwordConfirmation ? (
                <span id="password-confirmation-error" className={errorClassName}>{errors.passwordConfirmation}</span>
              ) : null}
            </label>

            {isTenant ? (
              <fieldset
                id="documents"
                aria-describedby={errors.documents ? "documents-error" : "documents-help"}
                className="border border-[#E2BFB0] bg-[#FFF8F2] p-4"
              >
                <legend className="px-1 font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#A04100]">
                  Dokumen verifikasi
                </legend>
                <p id="documents-help" className="text-xs leading-5 text-[#5A4136]">
                  Format PDF/JPG/PNG. Wajib unggah KTP dan salah satu dari NIB atau portofolio.
                </p>
                <div className="mt-3 space-y-3">
                  <label htmlFor="ktp" className="block text-sm font-semibold text-[#121C2A]">
                    KTP Pemilik <span className="text-[#BA1A1A]">*</span>
                    <input
                      id="ktp"
                      name="ktp"
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                      onChange={(event) => {
                        setKtp(event.target.files?.[0] ?? null);
                        setErrors((current) => ({ ...current, documents: undefined }));
                      }}
                      className="mt-1.5 block min-h-11 w-full border border-[#8E7164] bg-[#FFFCF8] text-sm text-[#5A4136] file:mr-3 file:min-h-11 file:border-0 file:border-r file:border-[#E2BFB0] file:bg-[#FFF0E5] file:px-3.5 file:font-semibold file:text-[#7B3200]"
                    />
                  </label>
                  <label htmlFor="nib" className="block text-sm font-semibold text-[#121C2A]">
                    NIB <span className="font-normal text-[#5A4136]">(opsional jika mengunggah portofolio)</span>
                    <input
                      id="nib"
                      name="nib"
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                      onChange={(event) => {
                        setNib(event.target.files?.[0] ?? null);
                        setErrors((current) => ({ ...current, documents: undefined }));
                      }}
                      className="mt-1.5 block min-h-11 w-full border border-[#8E7164] bg-[#FFFCF8] text-sm text-[#5A4136] file:mr-3 file:min-h-11 file:border-0 file:border-r file:border-[#E2BFB0] file:bg-[#FFF0E5] file:px-3.5 file:font-semibold file:text-[#7B3200]"
                    />
                  </label>
                  <label htmlFor="portfolio" className="block text-sm font-semibold text-[#121C2A]">
                    Portofolio layanan <span className="font-normal text-[#5A4136]">(opsional jika mengunggah NIB)</span>
                    <input
                      id="portfolio"
                      name="portfolio"
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                      onChange={(event) => {
                        setPortfolio(event.target.files?.[0] ?? null);
                        setErrors((current) => ({ ...current, documents: undefined }));
                      }}
                      className="mt-1.5 block min-h-11 w-full border border-[#8E7164] bg-[#FFFCF8] text-sm text-[#5A4136] file:mr-3 file:min-h-11 file:border-0 file:border-r file:border-[#E2BFB0] file:bg-[#FFF0E5] file:px-3.5 file:font-semibold file:text-[#7B3200]"
                    />
                  </label>
                </div>
                {errors.documents ? <p id="documents-error" className={errorClassName}>{errors.documents}</p> : null}
              </fieldset>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 border border-[#121C2A] bg-[#FF6B00] px-4 py-3 text-sm font-bold text-[#121C2A] transition-colors hover:bg-[#E85F00] disabled:opacity-60"
            >
              {isSubmitting ? "Memproses..." : isTenant ? "Kirim pendaftaran tenant" : "Buat akun customer"}
            </button>
          </form>

          <p className="mt-7 border-t border-[#E2BFB0] pt-5 text-sm leading-6 text-[#5A4136]">
            Sudah punya akun?{" "}
            <Link
              href={`${ROUTES.login}?role=${role}`}
              className="font-bold text-[#A04100] underline-offset-4 hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

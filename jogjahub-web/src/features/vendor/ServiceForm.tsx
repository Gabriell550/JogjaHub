"use client";

import { useEffect, useRef, useState } from "react";
import { useApiAction, useApiQuery } from "@/src/hooks/useApiRequest";
import { apiPatch, apiPost, type Resource } from "@/src/lib/api";
import { getServicePhotoCandidates } from "@/src/lib/servicePhoto";
import { ServicePhotoImg } from "@/src/components/shared/ServicePhotoImg";
import { ActionButton, Field, fieldClass, LoadingData, panelClass, RequestError } from "@/src/components/shared/OperationsUi";
import type { Service, ServiceCategory } from "@/src/types/service";

interface Props {
  serviceId: number | null;
  onSaved: () => void;
  onCancel: () => void;
}

interface PickedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

const MAX_PHOTOS = 10;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

export function ServiceForm({ serviceId, onSaved, onCancel }: Props) {
  const categories = useApiQuery<Resource<ServiceCategory[]>>("/categories");
  const detail = useApiQuery<Resource<Service>>(serviceId === null ? null : `/tenant/services/${serviceId}`);
  const { busy, error, run, setError } = useApiAction();
  const [removedUrls, setRemovedUrls] = useState<string[]>([]);
  const [pickedPhotos, setPickedPhotos] = useState<PickedPhoto[]>([]);
  const pickedPhotosRef = useRef<PickedPhoto[]>([]);

  useEffect(() => {
    pickedPhotosRef.current = pickedPhotos;
  }, [pickedPhotos]);

  useEffect(() => {
    return () => {
      pickedPhotosRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const service = detail.data?.data;
  const photos = service?.photos ?? [];
  const hasSubcategories = categories.data?.data.some((category) => category.subcategories.length > 0);
  const loading = categories.loading || detail.loading;
  const keptExistingCount = photos.filter((photo) => !removedUrls.includes(photo.url)).length;
  const totalSelectedCount = keptExistingCount + pickedPhotos.length;

  function toggleExistingRemoval(url: string) {
    setRemovedUrls((prev) =>
      prev.includes(url) ? prev.filter((item) => item !== url) : [...prev, url],
    );
  }

  function handleSelectFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const remaining = Math.max(0, MAX_PHOTOS - totalSelectedCount);
    if (remaining === 0) {
      setError(`Maksimal ${MAX_PHOTOS} foto total.`);
      return;
    }

    const nextPicked: PickedPhoto[] = [];
    for (const file of Array.from(fileList)) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        setError("Format foto harus JPG, PNG, atau WebP.");
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setError("Ukuran setiap foto maksimal 5 MB.");
        continue;
      }
      if (nextPicked.length >= remaining) {
        setError(`Maksimal ${MAX_PHOTOS} foto total.`);
        break;
      }
      nextPicked.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (nextPicked.length > 0) {
      setPickedPhotos((prev) => [...prev, ...nextPicked]);
    }
  }

  function removePickedPhoto(id: string) {
    setPickedPhotos((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  return (
    <section className={`${panelClass} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">{serviceId === null ? "Tambah layanan" : "Edit layanan"}</h2>
        <ActionButton onClick={onCancel} disabled={busy}>Batal</ActionButton>
      </div>
      {loading && <LoadingData />}
      <RequestError message={categories.error} retry={categories.reload} />
      <RequestError message={detail.error} retry={detail.reload} />
      {categories.data && !hasSubcategories && <p>Belum ada subkategori layanan.</p>}
      {hasSubcategories && (serviceId === null || service) && (
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const input = new FormData(form);
          const removals = photos
            .filter((photo) => removedUrls.includes(photo.url))
            .map((photo) => photo.url);
          const files = pickedPhotos.map((item) => item.file);

          if (photos.length - removals.length + files.length > MAX_PHOTOS) {
            setError(`Maksimal ${MAX_PHOTOS} foto total.`);
            return;
          }
          if (files.some((file) => file.size > MAX_PHOTO_BYTES)) {
            setError("Ukuran setiap foto maksimal 5 MB.");
            return;
          }

          const payload = {
            name: String(input.get("name")).trim(),
            description: String(input.get("description")),
            subcategory_id: Number(input.get("subcategory_id")),
            price: Number(input.get("price")),
            price_type: String(input.get("price_type")),
            is_active: input.get("is_active") === "1",
          };
          if (!payload.name) {
            setError("Nama layanan wajib diisi.");
            return;
          }

          void run(async () => {
            const endpoint = serviceId === null ? "/tenant/services" : `/tenant/services/${serviceId}`;
            if (files.length) {
              const multipart = new FormData();
              Object.entries(payload).forEach(([key, value]) =>
                multipart.set(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value)),
              );
              removals.forEach((url) => multipart.append("remove_photos[]", url));
              files.forEach((file) => multipart.append("photos[]", file));
              if (serviceId !== null) multipart.set("_method", "PUT");
              await apiPost(endpoint, multipart);
            } else if (serviceId === null) {
              await apiPost(endpoint, payload);
            } else {
              await apiPatch(endpoint, { ...payload, remove_photos: removals });
            }
            onSaved();
          });
        }}>
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <Field label="Nama layanan"><input className={fieldClass} name="name" required maxLength={255} defaultValue={service?.name} /></Field>
            <Field label="Deskripsi"><textarea className={fieldClass} name="description" rows={4} defaultValue={service?.description ?? ""} /></Field>
            <Field label="Subkategori">
              <select className={fieldClass} name="subcategory_id" required defaultValue={service?.subcategory?.id ?? ""}>
                <option value="">Pilih subkategori</option>
                {categories.data?.data.map((category) => (
                  <optgroup key={category.id} label={category.name}>
                    {category.subcategories.map((subcategory) => <option key={subcategory.id} value={subcategory.id}>{subcategory.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Harga (Rp)"><input className={fieldClass} name="price" type="number" min={0} step="0.01" required defaultValue={service?.price} /></Field>
              <Field label="Tipe harga"><select className={fieldClass} name="price_type" defaultValue={service?.price_type ?? "per_session"}><option value="per_session">Per sesi</option><option value="per_night">Per malam</option></select></Field>
              <Field label="Status layanan"><select className={fieldClass} name="is_active" defaultValue={service?.is_active === false ? "0" : "1"}><option value="1">Aktif</option><option value="0">Nonaktif</option></select></Field>
            </div>
            {photos.length > 0 && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">Foto tersimpan</legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {photos.map((photo, index) => {
                    const markedForRemoval = removedUrls.includes(photo.url);
                    return (
                      <label
                        key={photo.url}
                        className={`min-w-0 border bg-[#FFF8F2] p-2 text-sm ${
                          markedForRemoval ? "border-[#BA1A1A] opacity-60" : "border-[#E2BFB0]"
                        }`}
                      >
                        <ServicePhotoImg
                          candidates={getServicePhotoCandidates(photo)}
                          alt={`Foto layanan ${index + 1}`}
                          width={180}
                          height={120}
                          className="aspect-[3/2] w-full object-cover"
                          fallback={
                            <div className="flex aspect-[3/2] w-full items-center justify-center bg-[#FFF0E5] text-xs font-semibold text-[#A04100]">
                              Foto {index + 1}
                            </div>
                          }
                        />
                        <span className="flex min-h-11 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={markedForRemoval}
                            onChange={() => toggleExistingRemoval(photo.url)}
                          />{" "}
                          Hapus foto {index + 1}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}
            <Field label={`Tambah foto (${totalSelectedCount}/${MAX_PHOTOS} foto, maks. 5 MB per foto)`}>
              <input
                className={fieldClass}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(event) => {
                  handleSelectFiles(event.currentTarget.files);
                  event.currentTarget.value = "";
                }}
              />
            </Field>
            {pickedPhotos.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">Foto baru siap diunggah</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {pickedPhotos.map((item, index) => (
                    <div key={item.id} className="min-w-0 border border-[#E2BFB0] bg-[#FFF8F2] p-2 text-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={`Pratinjau foto baru ${index + 1}`}
                        className="aspect-[3/2] w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removePickedPhoto(item.id)}
                        className="mt-2 min-h-10 w-full border border-[#E2BFB0] bg-white px-2 text-xs font-semibold text-[#BA1A1A] hover:bg-[#FFF0E5]"
                      >
                        Hapus pilihan
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </fieldset>
          <RequestError message={error} />
          <ActionButton type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan layanan"}</ActionButton>
        </form>
      )}
    </section>
  );
}

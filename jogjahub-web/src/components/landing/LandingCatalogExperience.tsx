"use client";

import { useRef, useState } from "react";
import { WeightWave } from "@/src/components/motion/WeightWave";
import {
  ServiceDiscovery,
  type CategoryQuickPreset,
  type ServiceDiscoveryHandle,
} from "@/src/components/landing/ServiceDiscovery";

const quickCategories = [
  {
    label: "Rias & busana",
    keywords: ["beauty", "rias", "mua", "style", "kebaya", "busana", "salon", "butik"],
    fallbackQuery: "MUA",
  },
  {
    label: "Penginapan",
    keywords: ["penginapan", "hotel", "homestay", "villa"],
    fallbackQuery: "Penginapan",
  },
  {
    label: "Hadiah wisuda",
    keywords: ["gifting", "hadiah", "buket", "florist", "selempang", "akrilik", "plakat"],
    fallbackQuery: "Hadiah",
  },
] as const;

export function LandingCatalogExperience() {
  const discoveryRef = useRef<ServiceDiscoveryHandle>(null);
  const [activeBandLabel, setActiveBandLabel] = useState<string | null>(null);

  function handleSelectCategory(item: (typeof quickCategories)[number]) {
    const isSame = activeBandLabel === item.label;
    const nextPreset: CategoryQuickPreset = isSame
      ? { label: "", keywords: [], fallbackQuery: "" }
      : {
          label: item.label,
          keywords: [...item.keywords],
          fallbackQuery: item.fallbackQuery,
        };

    setActiveBandLabel(isSame ? null : item.label);
    discoveryRef.current?.applyPreset(nextPreset);

    const catalogSection = document.getElementById("layanan");
    catalogSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <section className="wave-showcase" aria-label="Tipografi interaktif JogjaHub">
        <div className="frame">
          <WeightWave
            eyebrow="JogjaHub · Gelombang tipografi"
            text="Rayakan wisuda di Jogja"
            hint="Arahkan kursor atau geser huruf"
            minOpacity={0.65}
          />
        </div>
      </section>

      <div className="category-band" aria-label="Pintasan kategori layanan">
        <ul className="frame" role="list">
          {quickCategories.map((category) => {
            const selected = activeBandLabel === category.label;
            return (
              <li key={category.label}>
                <button
                  type="button"
                  className="category-band-btn"
                  aria-pressed={selected}
                  onClick={() => handleSelectCategory(category)}
                >
                  <span className="category-band-title">{category.label}</span>
                  <span className="category-band-cue micro" aria-hidden="true">
                    {selected ? "Filter aktif" : "Lihat di katalog ↓"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <ServiceDiscovery
        ref={discoveryRef}
        landing
        onUserFilterChange={() => setActiveBandLabel(null)}
      />
    </>
  );
}

import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { categoryApi } from "../../../../api/categoryApi";
import { vendorApi } from "../../../../api/vendorApi";
import { colors, radius, typography } from "../../../../constants/theme";
import { customerColors } from "../../../../constants/theme/customer";
import type {
  CustomerStackParamList,
  CustomerTabParamList,
} from "../../../../navigation/types";
import { customerPhotoUrls } from "../../../../utils/serviceImage";
import CategoryGrid from "../../home/components/CategoryGrid";
import VendorCard from "../../home/components/VendorCard";
import CustomerPhoto from "../components/CustomerPhoto";
import { CapybaraLoader } from "../../../../components/CapybaraLoader/CapybaraLoader";
import { useCatalog } from "../useCatalog";

type Filter = "Semua" | "Toko" | "Layanan";
type Category = { id: number; name: string };
type Shop = {
  uuid: string;
  business_name: string;
  logo_url?: string;
  address?: { city?: string };
  categories?: Category[];
};
const filters: Filter[] = ["Semua", "Toko", "Layanan"];
const filterIcons: Record<Filter, keyof typeof Ionicons.glyphMap> = {
  Semua: "grid-outline",
  Toko: "storefront-outline",
  Layanan: "briefcase-outline",
};

const locations = [
  { name: "UGM", latitude: -7.7714, longitude: 110.3775 },
  { name: "UNY Karangmalang", latitude: -7.7748, longitude: 110.3865 },
  { name: "UPN Veteran", latitude: -7.7623, longitude: 110.4091 },
  { name: "UIN Sunan Kalijaga", latitude: -7.7847, longitude: 110.3946 },
  { name: "Malioboro", latitude: -7.7932, longitude: 110.3658 },
];

export default function ExploreScreen({
  route,
  navigation,
}: BottomTabScreenProps<CustomerTabParamList, "Explore">) {
  const initial = route.params;
  const stack =
    navigation.getParent<NativeStackNavigationProp<CustomerStackParamList>>();
  return (
    <ExploreResults
      key={initial?.requestId ?? "default"}
      initial={initial}
      stack={stack}
    />
  );
}

function ExploreResults({
  initial,
  stack,
}: {
  initial: CustomerTabParamList["Explore"];
  stack: NativeStackNavigationProp<CustomerStackParamList> | undefined;
}) {
  const { width } = useWindowDimensions();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const toolbarHeight = useRef(0);
  const scrollTarget = useRef<Filter | null>(null);
  const [query, setQuery] = useState(initial?.query ?? "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId);
  const [filter, setFilter] = useState<Filter>(
    initial?.servicesOnly ? "Layanan" : "Semua",
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState(false);
  const [categoryAttempt, setCategoryAttempt] = useState(0);
  const [location, setLocation] = useState<(typeof locations)[number]>();
  const services = useCatalog(
    categoryId,
    query,
    false,
    location ? "nearby" : initial?.sort,
    location ?? initial?.coordinates,
  );
  const featured = services.cards[0];
  const shops = useShops(categoryId, query);
  const all = filter === "Semua";
  function showFilter(next: Filter) {
    scrollTarget.current = next !== filter && next !== "Semua" ? next : null;
    setFilter(next);
    if (!scrollTarget.current)
      scroll.current?.scrollTo({ y: 0, animated: true });
  }
  const results = ["Toko", "Layanan"] as const;
  const combinedInitialLoading =
    all &&
    shops.loading &&
    services.loading &&
    !shops.rows.length &&
    !services.cards.length;
  const empty =
    !services.loading &&
    !shops.loading &&
    !services.error &&
    !shops.error &&
    !shops.rows.length &&
    !services.cards.length;

  useEffect(() => {
    let active = true;
    setCategoryError(false);
    categoryApi
      .getCategories()
      .then(({ data }) => {
        if (active) setCategories(data.data);
      })
      .catch(() => {
        if (active) setCategoryError(true);
      });
    return () => {
      active = false;
    };
  }, [categoryAttempt]);

  return (
    <ScrollView
      ref={scroll}
      style={styles.screen}
      stickyHeaderIndices={[0]}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    >
      <View
        style={styles.toolbar}
        onLayout={(event) => {
          toolbarHeight.current = event.nativeEvent.layout.height;
        }}
      >
        <View style={styles.search}>
          <Ionicons
            name="search-outline"
            size={22}
            color={customerColors.primary}
          />
          <TextInput
            accessibilityLabel="Cari toko atau layanan"
            placeholder="Cari toko, MUA, foto, hotel..."
            value={query}
            onChangeText={setQuery}
            maxLength={120}
            returnKeyType="search"
            style={styles.input}
          />
        </View>
        <View style={styles.filters}>
          {filters.map((value) => (
            <TouchableOpacity
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: value === filter }}
              style={[styles.pill, filter === value && styles.selected]}
              onPress={() => showFilter(value)}
            >
              <Ionicons
                name={filterIcons[value]}
                size={17}
                color={colors.navy}
                aria-hidden
              />
              <Text
                style={[styles.body, filter === value && styles.activeText]}
              >
                {value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      {all && !query.trim() && categoryId === undefined && !location && (
        <View style={styles.banner}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="wisuda" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0" stopColor="#F56A00" />
                  <Stop offset="0.47" stopColor="#A44300" />
                  <Stop offset="1" stopColor="#633012" />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#wisuda)" />
            </Svg>
          </View>
          <Ionicons
            style={styles.cap}
            name="school-outline"
            size={60}
            color="rgba(255,255,255,0.25)"
            aria-hidden
          />
          <View style={styles.badge}>
            <Ionicons
              name="checkmark-circle-outline"
              size={13}
              color="white"
              aria-hidden
            />
            <Text style={styles.badgeText}>BUNDLING WISUDA 2025</Text>
          </View>
          <Text accessibilityRole="header" style={styles.bannerTitle}>
            Wisuda Besok? Tenang, Semua Beres!
          </Text>
          <Text numberOfLines={2} style={styles.bannerBody}>
            Gabungan MUA flawless, rental kebaya modern eksklusif, plus
            fotografer outdoor di Graha Sabha Pramana.
          </Text>
        </View>
      )}
      {!!categories.length && (
        <View>
          <View style={styles.sectionHeader}>
            <Text accessibilityRole="header" style={styles.heading}>
              Kategori Cepat
            </Text>
            {categoryId !== undefined && (
              <Text
                accessibilityRole="button"
                onPress={() => setCategoryId(undefined)}
                style={styles.action}
              >
                Semua kategori
              </Text>
            )}
          </View>
          <CategoryGrid
            categories={categories}
            selectedId={categoryId}
            onSelectCategory={(id) =>
              setCategoryId(id === categoryId ? undefined : id)
            }
          />
        </View>
      )}
      {categoryError && (
        <Text
          style={styles.action}
          onPress={() => setCategoryAttempt((value) => value + 1)}
        >
          Kategori gagal dimuat. Coba lagi.
        </Text>
      )}
      {filter !== "Toko" && (
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.title}>
            Layanan dekat kampus & lokasi
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            {locations.map((place) => (
              <TouchableOpacity
                key={place.name}
                accessibilityRole="button"
                accessibilityState={{ selected: location === place }}
                onPress={() => {
                  setLocation(location === place ? undefined : place);
                  setFilter("Layanan");
                }}
                style={[styles.pill, location === place && styles.selected]}
              >
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={colors.navy}
                  aria-hidden
                />
                <Text style={styles.body}>{place.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
      {all && !query.trim() && featured && (
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.feature}
          onPress={() =>
            stack?.navigate("ServiceDetail", { serviceId: featured.id })
          }
        >
          <View style={styles.featureText}>
            <Text style={styles.featureLabel}>
              {featured.category || "Layanan"}
            </Text>
            <Text style={styles.featureTitle}>{featured.serviceName}</Text>
            <Text style={styles.body}>
              {featured.name} · Rp {featured.priceFrom.toLocaleString("id-ID")}
            </Text>
          </View>
          <Ionicons name="arrow-forward-circle" size={32} color={colors.navy} />
        </TouchableOpacity>
      )}
      {all && empty && (
        <Text style={styles.notice}>
          Tidak ada toko atau layanan yang cocok.
        </Text>
      )}
      {combinedInitialLoading && (
        <CapybaraLoader label="Memuat toko dan layanan..." />
      )}
      {!combinedInitialLoading &&
        results
          .filter((kind) => all || filter === kind)
          .map((kind) => {
            const isShop = kind === "Toko";
            const state = isShop ? shops : services;
            const count = isShop ? shops.rows.length : services.cards.length;
            if (all && !count && !state.loading && !state.error) return null;
            const cards = isShop
              ? shops.rows.map((shop) => (
                  <TouchableOpacity
                    key={shop.uuid}
                    accessibilityRole="button"
                    style={[
                      styles.shop,
                      all && { width: Math.min(224, width * 0.73) },
                    ]}
                    onPress={() =>
                      stack?.navigate("VendorDetail", {
                        tenantUuid: shop.uuid,
                        businessName: shop.business_name,
                      })
                    }
                  >
                    <CustomerPhoto
                      urls={customerPhotoUrls([], shop.logo_url)}
                      style={styles.logo}
                    />
                    <Text style={styles.heading}>{shop.business_name}</Text>
                    {!!shop.address?.city && (
                      <Text style={styles.body}>{shop.address.city}</Text>
                    )}
                    {!!shop.categories?.length && (
                      <Text style={styles.body}>
                        {shop.categories
                          .map((category) => category.name)
                          .join(" / ")}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))
              : services.cards.map((card) => (
                  <View key={card.id}>
                    <VendorCard
                      vendor={card}
                      explore
                      fullWidth
                      onPressCard={() =>
                        stack?.navigate("ServiceDetail", { serviceId: card.id })
                      }
                    />
                  </View>
                ));
            return (
              <View
                key={filter + kind}
                style={styles.section}
                onLayout={(event) => {
                  if (scrollTarget.current !== kind) return;
                  scrollTarget.current = null;
                  scroll.current?.scrollTo({
                    y: Math.max(
                      0,
                      event.nativeEvent.layout.y - toolbarHeight.current,
                    ),
                    animated: true,
                  });
                }}
              >
                {all && (
                  <View style={styles.sectionHeader}>
                    <Text accessibilityRole="header" style={styles.heading}>
                      {kind === "Toko" ? "Jelajahi Toko" : "Layanan Tersedia"}
                    </Text>
                    {count > 0 && (
                      <Text
                        accessibilityRole="button"
                        style={styles.action}
                        onPress={() => showFilter(kind)}
                      >
                        Lihat semua
                      </Text>
                    )}
                  </View>
                )}
                {all && isShop ? (
                  <ScrollView
                    showsHorizontalScrollIndicator={false}
                    horizontal
                    contentContainerStyle={styles.row}
                  >
                    {cards}
                  </ScrollView>
                ) : (
                  <View style={styles.list}>{cards}</View>
                )}
                {state.loading && (
                  <CapybaraLoader
                    size={count > 0 ? "sm" : "md"}
                    label={"Memuat " + kind.toLowerCase() + "..."}
                  />
                )}
                {state.error && (
                  <Text style={styles.notice} onPress={state.retry}>
                    {kind} gagal dimuat. Coba lagi.
                  </Text>
                )}
                {!all && !count && !state.loading && !state.error && (
                  <Text style={styles.notice}>
                    Tidak ada {kind.toLowerCase()} yang cocok.
                  </Text>
                )}
                {!all && state.loadMore && (
                  <Text
                    accessibilityRole="button"
                    style={styles.notice}
                    onPress={state.loadMore}
                  >
                    Muat lagi
                  </Text>
                )}
              </View>
            );
          })}
    </ScrollView>
  );
}

function useShops(categoryId: number | undefined, query: string) {
  const key = JSON.stringify([categoryId, query.trim()]);
  const [state, setState] = useState({
    key,
    rows: [] as Shop[],
    page: 1,
    lastPage: 1,
    loading: true,
    error: false,
    attempt: 0,
  });
  const current =
    state.key === key
      ? state
      : {
          key,
          rows: [],
          page: 1,
          lastPage: 1,
          loading: true,
          error: false,
          attempt: 0,
        };
  if (state.key !== key) setState(current);
  const { page, attempt } = current;
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const { data } = await vendorApi.searchTenants({
          category_id: categoryId,
          q: query.trim() || undefined,
          page,
        });
        if (!active) return;
        setState((previous) => {
          if (previous.key !== key) return previous;
          const rows: Shop[] =
            page === 1 ? data.data : [...previous.rows, ...data.data];
          return {
            ...previous,
            rows: [...new Map(rows.map((shop) => [shop.uuid, shop])).values()],
            lastPage: data.meta.last_page,
            loading: false,
            error: false,
          };
        });
      } catch {
        if (active)
          setState((previous) =>
            previous.key === key
              ? { ...previous, loading: false, error: true }
              : previous,
          );
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [attempt, categoryId, key, page, query]);
  return {
    ...current,
    retry: () =>
      setState((previous) => ({
        ...previous,
        loading: true,
        error: false,
        attempt: previous.attempt + 1,
      })),
    loadMore:
      !current.loading && !current.error && page < current.lastPage
        ? () =>
            setState((previous) =>
              previous.loading
                ? previous
                : { ...previous, page: previous.page + 1, loading: true },
            )
        : undefined,
  };
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { gap: 20, paddingBottom: 32 },
  toolbar: {
    paddingVertical: 10,
    gap: 8,
    backgroundColor: customerColors.canvas,
    borderBottomWidth: 1,
    borderBottomColor: customerColors.border,
  },
  search: {
    marginHorizontal: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radius.full,
    backgroundColor: customerColors.surface,
    borderWidth: 1,
    borderColor: customerColors.border,
  },
  input: { flex: 1, minHeight: 48, color: colors.navy },
  title: { ...typography.titleMd, color: colors.navy, marginHorizontal: 20 },
  activeText: { color: colors.navy, fontWeight: "700" },
  filters: { flexDirection: "row", gap: 8, paddingHorizontal: 16 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: customerColors.surface,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: customerColors.border,
    borderRadius: radius.full,
  },
  banner: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 17,
    overflow: "hidden",
    backgroundColor: "#994000",
    gap: 6,
  },
  cap: { position: "absolute", top: 10, right: 10 },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 4,
    alignItems: "center",
    backgroundColor: "#9B4208",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  badgeText: { ...typography.labelSm, color: "white", fontWeight: "700" },
  bannerTitle: {
    ...typography.headlineSm,
    fontWeight: "800",
    color: "white",
    marginRight: 56,
    maxWidth: 300,
  },
  bannerBody: { ...typography.bodyMd, color: "white", maxWidth: 420 },
  selected: {
    backgroundColor: customerColors.accent,
    borderColor: customerColors.accent,
  },
  feature: {
    marginHorizontal: 20,
    borderRadius: 18,
    backgroundColor: customerColors.accent,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 20,
  },
  featureText: { flex: 1, gap: 6 },
  featureLabel: {
    ...typography.labelSm,
    color: colors.navy,
    textTransform: "uppercase",
  },
  featureTitle: { ...typography.headlineSm, color: colors.navy },
  section: { gap: 8 },
  sectionHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  row: { gap: 10, paddingHorizontal: 16 },
  list: { gap: 12, paddingHorizontal: 16 },
  shop: {
    padding: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: customerColors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceContainerLowest,
  },
  logo: { width: 56, height: 56, borderRadius: radius.md },
  heading: { ...typography.titleMd, color: colors.navy },
  body: { ...typography.bodySm, color: colors.navy },
  action: { ...typography.labelLg, color: colors.primary, paddingVertical: 12 },
  notice: {
    ...typography.bodyMd,
    color: colors.navy,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});

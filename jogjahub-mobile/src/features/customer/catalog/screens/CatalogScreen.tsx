import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { categoryApi } from '../../../../api/categoryApi';
import { colors, typography } from '../../../../constants/theme';
import type { CustomerStackParamList } from '../../../../navigation/types';
import CustomerPhoto from '../components/CustomerPhoto';
import { CapybaraLoader } from '../../../../components/CapybaraLoader/CapybaraLoader';
import { useCatalog, type CatalogCard, type CatalogSort } from '../useCatalog';

type Category = { id: number; name: string; subcategories?: { id: number; name: string }[] };
type Icon = keyof typeof Ionicons.glyphMap;

const DESIGN = {
  surface: '#F8F9FF',
  surfaceLowest: '#FFFFFF',
  surfaceLow: '#EFF4FF',
  surfaceContainer: '#E6EEFF',
  surfaceContainerHigh: '#DEE9FC',
  onSurface: '#121C2A',
  onSurfaceVariant: '#5A4136',
  outlineVariant: '#E2BFB0',
  primary: '#A04100',
  primaryContainer: '#FF6B00',
  onPrimary: '#FFFFFF',
  primaryFixed: '#FFDBCC',
  onPrimaryFixed: '#351000',
  onPrimaryFixedVariant: '#7A3000',
  secondaryContainer: '#D3E2ED',
  onSecondaryContainer: '#56656E',
  tertiary: '#0062A1',
  tertiaryContainer: '#059EFF',
  tertiaryFixed: '#D0E4FF',
  onTertiaryFixedVariant: '#00497B',
} as const;

const quickFilters: { label: string; value?: CatalogSort; icon: Icon; iconColor: string }[] = [
  { label: 'Terpopuler', value: 'popular', icon: 'flame', iconColor: DESIGN.primaryContainer },
  { label: 'Rating 4.8+', value: 'rating', icon: 'star', iconColor: DESIGN.primaryContainer },
  { label: 'Lokasi Terdekat', value: 'nearby', icon: 'location', iconColor: DESIGN.tertiaryContainer },
];

export default function CatalogScreen({ hotelCatalog = false }: { hotelCatalog?: boolean } = {}) {
  const navigation = useNavigation<NativeStackNavigationProp<CustomerStackParamList>>();
  const route = useRoute<RouteProp<CustomerStackParamList, 'Catalog'>>();
  const { categoryId, title, query } = route.params ?? {};
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 640);

  const [searchOpen, setSearchOpen] = useState(!!query);
  const [searchQuery, setSearchQuery] = useState(query ?? '');
  const [subcategoryId, setSubcategoryId] = useState<number>();
  const [sort, setSort] = useState<CatalogSort>();
  const [category, setCategory] = useState<Category>();
  const [categoryLoadFailed, setCategoryLoadFailed] = useState(false);
  const [categoryAttempt, setCategoryAttempt] = useState(0);

  useEffect(() => {
    if (categoryId === undefined && !hotelCatalog) return;
    let active = true;
    setCategoryLoadFailed(false);
    categoryApi
      .getCategories()
      .then(({ data }) => {
        if (!active) return;
        setCategory(
          (data.data as Category[]).find((item) =>
            categoryId !== undefined
              ? item.id === categoryId
              : item.name.trim().toLowerCase() === 'penginapan',
          ),
        );
      })
      .catch(() => {
        if (active) setCategoryLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, [categoryAttempt, categoryId, hotelCatalog]);

  const name = category?.name ?? title ?? (hotelCatalog ? 'Penginapan' : 'Dokumentasi');
  const isDokumentasi = name.trim().toLowerCase().includes('dokumentasi');
  const subcategories = category?.subcategories ?? [];
  const { cards, loading, error, retry, loadMore } = useCatalog(
    categoryId,
    searchQuery,
    hotelCatalog,
    sort,
    undefined,
    subcategoryId,
  );

  const spotlightCard = useMemo(() => (cards.length > 0 ? cards[0] : undefined), [cards]);
  const listCards = useMemo(
    () => (cards.length > 1 ? cards.slice(1) : cards),
    [cards],
  );

  const hasFilters = !!searchQuery.trim() || subcategoryId !== undefined || sort !== undefined;
  const clearFilters = () => {
    setSearchQuery('');
    setSubcategoryId(undefined);
    setSort(undefined);
  };

  const openDetail = (serviceId: string) => {
    navigation.navigate('ServiceDetail', { serviceId });
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Sticky Top App Bar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            style={styles.headerIconBtn}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={() =>
              navigation.canGoBack()
                ? navigation.goBack()
                : navigation.navigate('CustomerTabs', { screen: 'Home' })
            }
          >
            <Ionicons name="arrow-back" size={22} color={DESIGN.onSurface} />
          </Pressable>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={styles.brandLogo}
            resizeMode="contain"
          />
          <Text style={styles.headerTitle} numberOfLines={1}>
            {name}
          </Text>
        </View>

        <View style={styles.headerRight}>
          <Pressable
            style={[styles.headerIconBtn, searchOpen && styles.headerIconActive]}
            accessibilityRole="button"
            accessibilityLabel="Cari layanan"
            onPress={() => setSearchOpen((prev) => !prev)}
          >
            <Ionicons
              name="search"
              size={20}
              color={searchOpen ? DESIGN.primary : DESIGN.onSurfaceVariant}
            />
          </Pressable>
          <Pressable
            style={[styles.headerIconBtn, hasFilters && styles.headerIconActive]}
            accessibilityRole="button"
            accessibilityLabel="Reset filter"
            onPress={hasFilters ? clearFilters : () => setSort((prev) => (prev === 'rating' ? undefined : 'rating'))}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={hasFilters ? DESIGN.primary : DESIGN.onSurfaceVariant}
            />
          </Pressable>
          <Pressable
            style={styles.profileBadge}
            accessibilityRole="button"
            accessibilityLabel="Profil"
            onPress={() => navigation.navigate('CustomerTabs', { screen: 'Profile' })}
          >
            <Ionicons name="person" size={16} color={DESIGN.onPrimary} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={listCards}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { width: contentWidth }]}
        ListHeaderComponent={
          <View style={styles.headerSectionWrap}>
            {/* Collapsible Search Bar */}
            {searchOpen && (
              <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color={DESIGN.primary} />
                <TextInput
                  placeholder={
                    isDokumentasi
                      ? 'Cari fotografer, studio, atau paket wisuda...'
                      : 'Cari toko atau layanan di Jogja...'
                  }
                  placeholderTextColor="#64748B"
                  style={styles.searchInput}
                  value={searchQuery}
                  maxLength={120}
                  returnKeyType="search"
                  onChangeText={setSearchQuery}
                />
                {!!searchQuery && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Hapus pencarian"
                    onPress={() => setSearchQuery('')}
                  >
                    <Ionicons name="close-circle" size={18} color={DESIGN.onSurfaceVariant} />
                  </Pressable>
                )}
              </View>
            )}

            {/* Sub-Category Horizontal Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pillsRow}
            >
              <CategoryChip
                label="Semua"
                icon="infinite"
                selected={subcategoryId === undefined}
                onPress={() => setSubcategoryId(undefined)}
              />
              {subcategories.map((item) => (
                <CategoryChip
                  key={item.id}
                  label={item.name}
                  icon={isDokumentasi ? 'camera-outline' : 'grid-outline'}
                  selected={subcategoryId === item.id}
                  onPress={() => setSubcategoryId(item.id)}
                />
              ))}
            </ScrollView>

            {categoryLoadFailed && (
              <Pressable onPress={() => setCategoryAttempt((v) => v + 1)}>
                <Text style={styles.retryText}>Subkategori gagal dimuat. Ketuk untuk coba lagi.</Text>
              </Pressable>
            )}

            {/* Quick Filter Tags Bar */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pillsRow}
            >
              {quickFilters.map((filter) => {
                const selected = sort === filter.value;
                return (
                  <Pressable
                    key={filter.label}
                    onPress={() => setSort(selected ? undefined : filter.value)}
                    style={({ pressed }) => [
                      styles.filterPill,
                      selected && styles.filterPillSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name={filter.icon}
                      size={14}
                      color={selected ? DESIGN.onPrimaryFixed : filter.iconColor}
                    />
                    <Text
                      style={[
                        styles.filterPillText,
                        selected && styles.filterPillTextSelected,
                      ]}
                    >
                      {filter.label}
                    </Text>
                  </Pressable>
                );
              })}
              {hasFilters && (
                <Pressable onPress={clearFilters} style={styles.resetPill}>
                  <Ionicons name="close" size={14} color={DESIGN.primary} />
                  <Text style={styles.resetPillText}>Reset</Text>
                </Pressable>
              )}
            </ScrollView>

            {/* Section 1: Spotlight Hero */}
            {spotlightCard && (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.sectionTitleWrap}>
                    <View style={[styles.accentBar, { backgroundColor: DESIGN.primaryContainer }]} />
                    <Text style={styles.sectionTitle}>
                      {isDokumentasi ? 'Pilihan Wisudawan Jogja' : 'Rekomendasi Terbaik'}
                    </Text>
                  </View>
                  <View style={styles.topRatedBadge}>
                    <Ionicons name="ribbon" size={13} color={DESIGN.onPrimaryFixed} />
                    <Text style={styles.topRatedText}>Top Rated</Text>
                  </View>
                </View>

                <SpotlightHeroCard card={spotlightCard} categoryName={name} onPress={() => openDetail(spotlightCard.id)} />
              </View>
            )}

            {/* Section 2 Header: Services Directory */}
            <View style={[styles.sectionHeaderRow, { marginTop: 8 }]}>
              <View style={styles.sectionTitleWrap}>
                <View style={[styles.accentBar, { backgroundColor: DESIGN.tertiaryContainer }]} />
                <Text style={styles.sectionTitle}>
                  {isDokumentasi ? 'Paket Dokumentasi Wisuda' : `Daftar ${name}`}
                </Text>
              </View>
              <Text style={styles.countMeta}>
                {cards.length} Paket Siap Booking
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={!loading && !error ? <View style={styles.empty}>
          <Ionicons name={theme.icon} size={28} color={theme.ink} />
          <Text style={styles.resultsTitle}>{hasFilters ? 'Tidak ada hasil yang cocok' : 'Belum ada layanan tersedia'}</Text>
          {hasFilters && <Text style={styles.muted}>Coba kata kunci atau pilihan filter lain.</Text>}
        </View> : undefined}
        ListFooterComponent={
          error ? <Pressable style={styles.footerButton} accessibilityRole="button" onPress={retry}>
            <Text style={styles.action}>Layanan gagal dimuat. Coba lagi</Text>
          </Pressable> : loading ? <CapybaraLoader size={cards.length > 0 ? 'sm' : 'md'} label="Memuat layanan..." />
          : loadMore ? <Pressable style={styles.footerButton} accessibilityRole="button" onPress={loadMore}>
            <Text style={styles.action}>Muat layanan lainnya</Text>
          </Pressable> : undefined
        }
        renderItem={({ item }) => (
          <ServiceDirectoryCard card={item} categoryName={name} onPress={() => openDetail(item.id)} />
        )}
        ListEmptyComponent={
          !loading && !error ? (
            <View style={styles.emptyBox}>
              <Ionicons name="camera-outline" size={32} color={DESIGN.primary} />
              <Text style={styles.emptyTitle}>
                {hasFilters ? 'Tidak ada hasil yang cocok' : 'Belum ada paket tersedia'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {hasFilters
                  ? 'Coba ubah kata kunci pencarian atau reset filter.'
                  : 'Layanan pada kategori ini akan segera hadir.'}
              </Text>
            </View>
          ) : undefined
        }
        ListFooterComponent={
          <View style={styles.footerWrap}>
            {error ? (
              <Pressable style={styles.footerActionBtn} onPress={retry}>
                <Text style={styles.footerActionText}>Layanan gagal dimuat. Coba lagi</Text>
              </Pressable>
            ) : loading ? (
              <ActivityIndicator style={{ marginVertical: 20 }} color={DESIGN.primaryContainer} />
            ) : loadMore ? (
              <Pressable style={styles.footerActionBtn} onPress={loadMore}>
                <Text style={styles.footerActionText}>Muat paket lainnya</Text>
              </Pressable>
            ) : undefined}

            {/* Bottom Helper Banner */}
            <View style={styles.helperBanner}>
              <View style={styles.helperLeft}>
                <View style={styles.helperIconCircle}>
                  <Ionicons name="calendar-outline" size={20} color={DESIGN.onPrimary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.helperTitle}>Butuh jadwal wisuda serentak?</Text>
                  <Text style={styles.helperDesc}>
                    Booking H-7 untuk mengamankan slot jam favoritmu di Jogja.
                  </Text>
                </View>
              </View>
              <Pressable
                style={styles.helperChatBtn}
                accessibilityLabel="Konsultasi Jadwal"
                onPress={() => navigation.navigate('CustomerTabs', { screen: 'Messages' })}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={18} color={DESIGN.primary} />
              </Pressable>
            </View>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function CategoryChip({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon: Icon;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.categoryChip,
        selected && styles.categoryChipActive,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={icon}
        size={15}
        color={selected ? DESIGN.onPrimary : DESIGN.onSurface}
      />
      <Text style={[styles.categoryChipText, selected && styles.categoryChipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function SpotlightHeroCard({ card, categoryName, onPress }: { card: CatalogCard; categoryName: string; onPress: () => void }) {
  const extraPhotos = Math.max(0, (card.photoCount ?? card.imageUrls.length) - 3);
  const secondaryPhotos = card.imageUrls.slice(1, 3);
  const fallbackCategory = `${card.category} ${categoryName}`;

  return (
    <View style={styles.spotlightCard}>
      {/* Media Portfolio Collage Grid */}
      <View style={styles.collageGrid}>
        <View style={styles.collageMain}>
          <CustomerPhoto urls={card.imageUrls} fallbackCategory={fallbackCategory} style={styles.collageImg} />
          {card.rating !== undefined && (
            <View style={styles.ratingFloating}>
              <Ionicons name="star" size={13} color={DESIGN.primaryContainer} />
              <Text style={styles.ratingFloatingText}>
                {card.rating.toLocaleString('id-ID', { maximumFractionDigits: 1 })}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.collageSide}>
          <View style={styles.collageSubBox}>
            <CustomerPhoto
              urls={secondaryPhotos[0] ? [secondaryPhotos[0]] : card.imageUrls}
              fallbackCategory={fallbackCategory}
              style={styles.collageImg}
            />
          </View>
          <View style={styles.collageSubBox}>
            <CustomerPhoto
              urls={secondaryPhotos[1] ? [secondaryPhotos[1]] : card.imageUrls}
              fallbackCategory={fallbackCategory}
              style={styles.collageImg}
            />
            {extraPhotos > 0 && (
              <View style={styles.morePhotosOverlay}>
                <Text style={styles.morePhotosText}>+{extraPhotos} Foto</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Card Body */}
      <View style={styles.spotlightBody}>
        <View style={styles.spotlightTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.spotlightTitle} numberOfLines={2}>
              {card.name}
            </Text>
            <View style={styles.spotlightMetaRow}>
              <Ionicons name="location-sharp" size={14} color={DESIGN.primary} />
              <Text style={styles.spotlightMetaText} numberOfLines={1}>
                {card.location || 'Yogyakarta'}
              </Text>
              <View style={styles.dotSep} />
              <Text style={styles.openStatusText}>Buka Hari Ini</Text>
            </View>
          </View>

          <View style={styles.spotlightPriceCol}>
            <Text style={styles.priceHint}>Mulai dari</Text>
            <Text style={styles.spotlightPrice}>
              Rp {card.priceFrom.toLocaleString('id-ID')}
            </Text>
            <Text style={styles.priceHint}>{card.perNight ? '/ malam' : '/ sesi'}</Text>
          </View>
        </View>

        {/* Perk Pills */}
        <View style={styles.perksRow}>
          {!!card.category && (
            <View style={[styles.perkPill, { backgroundColor: 'rgba(211, 226, 237, 0.7)' }]}>
              <Ionicons name="sparkles-outline" size={13} color={DESIGN.primary} />
              <Text style={[styles.perkText, { color: DESIGN.onSecondaryContainer }]}>
                {card.category}
              </Text>
            </View>
          )}
          <View style={[styles.perkPill, { backgroundColor: DESIGN.tertiaryFixed }]}>
            <Ionicons name="cloud-done-outline" size={13} color={DESIGN.tertiary} />
            <Text style={[styles.perkText, { color: DESIGN.onTertiaryFixedVariant }]}>
              Softfile Lengkap
            </Text>
          </View>
          <View style={[styles.perkPill, { backgroundColor: DESIGN.primaryFixed }]}>
            <Ionicons name="checkmark-circle-outline" size={13} color={DESIGN.primary} />
            <Text style={[styles.perkText, { color: DESIGN.onPrimaryFixedVariant }]}>
              Vendor Terverifikasi
            </Text>
          </View>
        </View>

        {/* CTA Action Row */}
        <View style={styles.spotlightActions}>
          <Pressable
            accessibilityLabel="Lihat portofolio"
            onPress={onPress}
            style={({ pressed }) => [styles.galleryBtn, pressed && styles.pressed]}
          >
            <Ionicons name="images-outline" size={20} color={DESIGN.onSurfaceVariant} />
          </Pressable>
          <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}
          >
            <Text style={styles.primaryCtaText}>Booking Sekarang</Text>
            <Ionicons name="calendar-outline" size={18} color={DESIGN.onPrimary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ServiceDirectoryCard({ card, categoryName, onPress }: { card: CatalogCard; categoryName: string; onPress: () => void }) {
  const fallbackCategory = `${card.category} ${categoryName}`;
  return (
    <View style={styles.dirCard}>
      <View style={styles.dirTopRow}>
        {/* Left Thumbnail */}
        <View style={styles.dirThumbWrap}>
          <CustomerPhoto urls={card.imageUrls} fallbackCategory={fallbackCategory} style={styles.dirThumb} />
          {card.rating !== undefined && (
            <View style={styles.dirRatingBadge}>
              <Ionicons name="star" size={10} color={DESIGN.primaryContainer} />
              <Text style={styles.dirRatingText}>
                {card.rating.toLocaleString('id-ID', { maximumFractionDigits: 1 })}
              </Text>
            </View>
          )}
        </View>

        {/* Right Info */}
        <View style={styles.dirInfo}>
          <View style={styles.dirTagPriceRow}>
            <View style={styles.dirCategoryChip}>
              <Text style={styles.dirCategoryText} numberOfLines={1}>
                {card.category || 'Paket Dokumentasi'}
              </Text>
            </View>
            <Text style={styles.dirPrice}>
              Rp {card.priceFrom.toLocaleString('id-ID')}
            </Text>
          </View>

          <Text style={styles.dirTitle} numberOfLines={1}>
            {card.serviceName}
          </Text>
          <Text style={styles.dirSubtitle} numberOfLines={1}>
            {card.description || card.name}
          </Text>

          <View style={styles.dirMiniChips}>
            <View style={styles.miniChip}>
              <Ionicons name="storefront-outline" size={12} color={DESIGN.primary} />
              <Text style={styles.miniChipText} numberOfLines={1}>
                {card.name}
              </Text>
            </View>
            <View style={styles.miniChip}>
              <Ionicons name="time-outline" size={12} color={DESIGN.tertiary} />
              <Text style={styles.miniChipText}>
                {card.perNight ? 'Per Malam' : 'Per Sesi'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Bottom Footer Strip */}
      <View style={styles.dirFooter}>
        <View style={styles.dirLocationWrap}>
          <Ionicons name="location-sharp" size={15} color={DESIGN.primary} />
          <Text style={styles.dirLocationText} numberOfLines={1}>
            {card.location || 'Yogyakarta'}
          </Text>
        </View>

        <Pressable
          onPress={onPress}
          style={({ pressed }) => [styles.dirBookBtn, pressed && styles.pressed]}
        >
          <Text style={styles.dirBookBtnText}>Booking Sekarang</Text>
          <Ionicons name="arrow-forward" size={14} color={DESIGN.onPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: DESIGN.surface },
  header: {
    height: 60,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(248, 249, 255, 0.96)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(226, 191, 176, 0.25)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconActive: { backgroundColor: DESIGN.surfaceContainer },
  brandLogo: { width: 28, height: 28 },
  headerTitle: {
    fontFamily: typography.titleMd.fontFamily,
    fontSize: 18,
    fontWeight: '700',
    color: DESIGN.onSurface,
    flexShrink: 1,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  profileBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: DESIGN.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },

  listContent: { alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32, gap: 14 },
  headerSectionWrap: { gap: 12, marginBottom: 4 },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: 14,
    backgroundColor: DESIGN.surfaceLowest,
    borderWidth: 1,
    borderColor: DESIGN.outlineVariant,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: DESIGN.onSurface },

  pillsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: DESIGN.surfaceContainer,
  },
  categoryChipActive: { backgroundColor: DESIGN.primaryContainer },
  categoryChipText: {
    fontFamily: typography.labelMd.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN.onSurface,
  },
  categoryChipTextActive: { color: DESIGN.onPrimary },

  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: DESIGN.surfaceLow,
  },
  filterPillSelected: { backgroundColor: DESIGN.primaryFixed },
  filterPillText: { fontSize: 12, fontWeight: '500', color: DESIGN.onSurfaceVariant },
  filterPillTextSelected: { color: DESIGN.onPrimaryFixed, fontWeight: '700' },
  resetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: DESIGN.outlineVariant,
  },
  resetPillText: { fontSize: 12, fontWeight: '600', color: DESIGN.primary },
  retryText: { fontSize: 12, fontWeight: '600', color: DESIGN.primary },

  sectionBlock: { gap: 10, marginTop: 4 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  accentBar: { width: 6, height: 20, borderRadius: 4 },
  sectionTitle: {
    fontFamily: typography.headlineLgMobile.fontFamily,
    fontSize: 19,
    fontWeight: '700',
    color: DESIGN.onSurface,
    flexShrink: 1,
  },
  topRatedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: DESIGN.primaryFixed,
  },
  topRatedText: { fontSize: 11, fontWeight: '700', color: DESIGN.onPrimaryFixed },
  countMeta: { fontSize: 12, fontWeight: '500', color: DESIGN.onSurfaceVariant },

  // Spotlight Card
  spotlightCard: {
    backgroundColor: DESIGN.surfaceLowest,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#121C2A',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 16,
    elevation: 3,
  },
  collageGrid: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    height: 196,
    backgroundColor: DESIGN.surfaceLow,
  },
  collageMain: { flex: 2, borderRadius: 10, overflow: 'hidden' },
  collageSide: { flex: 1, gap: 4 },
  collageSubBox: { flex: 1, borderRadius: 10, overflow: 'hidden' },
  collageImg: { width: '100%', height: '100%' },
  ratingFloating: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  ratingFloatingText: { fontSize: 12, fontWeight: '700', color: DESIGN.onSurface },
  morePhotosOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(18, 28, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  morePhotosText: { fontSize: 12, fontWeight: '700', color: DESIGN.onPrimary },

  spotlightBody: { padding: 16, gap: 12 },
  spotlightTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  spotlightTitle: {
    fontFamily: typography.titleMd.fontFamily,
    fontSize: 17,
    fontWeight: '700',
    color: DESIGN.onSurface,
  },
  spotlightMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  spotlightMetaText: { fontSize: 13, color: DESIGN.onSurfaceVariant, flexShrink: 1 },
  dotSep: { width: 4, height: 4, borderRadius: 2, backgroundColor: DESIGN.outlineVariant, marginHorizontal: 2 },
  openStatusText: { fontSize: 12, fontWeight: '600', color: DESIGN.tertiary },
  spotlightPriceCol: { alignItems: 'flex-end' },
  priceHint: { fontSize: 11, color: DESIGN.onSurfaceVariant },
  spotlightPrice: {
    fontFamily: typography.titleMd.fontFamily,
    fontSize: 17,
    fontWeight: '700',
    color: DESIGN.primary,
  },
  perksRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  perkPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
  perkText: { fontSize: 11, fontWeight: '600' },
  spotlightActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  galleryBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: DESIGN.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCta: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: DESIGN.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: DESIGN.primaryContainer,
    shadowOpacity: 0.28,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 3,
  },
  primaryCtaText: {
    fontFamily: typography.button.fontFamily,
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN.onPrimary,
  },

  // Directory Card
  dirCard: {
    backgroundColor: DESIGN.surfaceLowest,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#121C2A',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 14,
    elevation: 2,
  },
  dirTopRow: { flexDirection: 'row', padding: 14, gap: 12 },
  dirThumbWrap: { width: 108, height: 108, borderRadius: 10, overflow: 'hidden' },
  dirThumb: { width: '100%', height: '100%' },
  dirRatingBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(18, 28, 42, 0.8)',
  },
  dirRatingText: { fontSize: 10, fontWeight: '700', color: DESIGN.onPrimary },
  dirInfo: { flex: 1, minWidth: 0, justifyContent: 'space-between' },
  dirTagPriceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  dirCategoryChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: DESIGN.tertiaryFixed,
    flexShrink: 1,
  },
  dirCategoryText: { fontSize: 11, fontWeight: '600', color: DESIGN.onTertiaryFixedVariant },
  dirPrice: { fontSize: 15, fontWeight: '700', color: DESIGN.primary },
  dirTitle: { fontSize: 16, fontWeight: '700', color: DESIGN.onSurface, marginTop: 4 },
  dirSubtitle: { fontSize: 13, color: DESIGN.onSurfaceVariant, marginTop: 2 },
  dirMiniChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  miniChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: DESIGN.surfaceContainer,
    maxWidth: '58%',
  },
  miniChipText: { fontSize: 11, fontWeight: '500', color: DESIGN.onSurface },

  dirFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(239, 244, 255, 0.65)',
  },
  dirLocationWrap: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  dirLocationText: { fontSize: 12, fontWeight: '500', color: DESIGN.onSurfaceVariant, flexShrink: 1 },
  dirBookBtn: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: DESIGN.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dirBookBtnText: { fontSize: 12, fontWeight: '700', color: DESIGN.onPrimary },

  // Footer & Helper Banner
  footerWrap: { gap: 14, marginTop: 6 },
  footerActionBtn: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN.outlineVariant,
    backgroundColor: DESIGN.surfaceLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerActionText: { fontSize: 13, fontWeight: '700', color: DESIGN.primary },
  helperBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    backgroundColor: DESIGN.surfaceContainer,
    borderWidth: 1,
    borderColor: DESIGN.primaryFixed,
  },
  helperLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  helperIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: DESIGN.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperTitle: { fontSize: 15, fontWeight: '700', color: DESIGN.onSurface },
  helperDesc: { fontSize: 12, color: DESIGN.onSurfaceVariant, marginTop: 2 },
  helperChatBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: DESIGN.surfaceLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyBox: {
    alignItems: 'center',
    gap: 8,
    padding: 28,
    borderRadius: 16,
    backgroundColor: DESIGN.surfaceLowest,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: DESIGN.onSurface },
  emptySubtitle: { fontSize: 13, color: DESIGN.onSurfaceVariant, textAlign: 'center' },
  pressed: { opacity: 0.85 },
});
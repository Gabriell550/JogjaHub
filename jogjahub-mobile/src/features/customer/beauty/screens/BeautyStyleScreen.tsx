import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSelector } from 'react-redux';
import { colors, radius, spacing, typography } from '../../../../constants/theme';
import type { CustomerStackParamList, CustomerTabParamList } from '../../../../navigation/types';
import type { RootState } from '../../../../store';
import CustomerPhoto from '../../catalog/components/CustomerPhoto';

const localLogo = require('../../../../assets/images/logo.png');
const remoteLogo =
  'https://lh3.googleusercontent.com/aida/ALJJyrCGWjJCziZCv130HUDWfFY466_cJofhyhDHAk7AILlF4KOWWSByCVxoCRk2LIWp-XnKgYFhTGoLTBoCmpIfW3yaS0bhehYXF9W3K0GSaghZmHhAIE77OzeF4PRAccHa0YqS7depMbfqg6bwUqN9P9uhENDzcmiUbsro9n6XyV7CeFn5OonN4Wn_CnKVn-VWjVUmC_A82Z7rVzaethQurplrh3tTePa8x_6EZh95HMT2';

type SubFilter = 'all' | 'mua' | 'kebaya' | 'hijab' | 'grooming';
type QuickSort = 'popular' | 'rating' | null;
type PriceOrder = 'default' | 'asc' | 'desc';

interface BeautyVendorItem {
  id: string;
  filterKey: Exclude<SubFilter, 'all'>;
  name: string;
  location: string;
  venueNote?: string;
  description: string;
  rating: number;
  reviewCount: number;
  price: number;
  priceUnit?: string;
  heroImage: string;
  thumbnails: string[];
  moreLabel: string;
  galleryTotalLabel?: string;
  imageTag?: string;
  imageTagPosition?: 'top-left' | 'bottom-right';
  responseBadge?: {
    text: string;
    icon: keyof typeof Ionicons.glyphMap;
    tone: 'primary' | 'tertiary' | 'secondary';
  };
  featureChips?: {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    bg: string;
    fg: string;
  }[];
  homeService: boolean;
  popularityRank: number;
  isHighlight?: boolean;
}

const SUB_CHIPS: { key: SubFilter; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'mua', label: 'MUA Wisuda' },
  { key: 'kebaya', label: 'Sewa Kebaya & Jas' },
  { key: 'hijab', label: 'Hijab Stylist' },
  { key: 'grooming', label: 'Hairdo & Grooming' },
];

const HIGHLIGHT_VENDOR: BeautyVendorItem = {
  id: 'glowup-studio-mua-jogja',
  filterKey: 'mua',
  isHighlight: true,
  name: 'GlowUp Studio MUA Jogja',
  location: 'Sleman, Yogyakarta',
  venueNote: 'Bisa ke Venue/Hotel',
  description: 'Spesialis makeup wisuda glowing tahan lama untuk acara pagi hingga sore.',
  rating: 4.9,
  reviewCount: 420,
  price: 350000,
  heroImage:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuC_H6-LrbDU12gMgoGYrr4ZDEK3zu3x5Zb5vAHqTBVZtJE6Dkzelx1AfcwvIRdOvSPj-sjHIfd7wRsh5AR-SFRbpkzt7rMXNU_Ti0SPQvUGSSrhgmnIIFuQkqYYfQi_kXaCZTNePGuImmr0sDrwaSP_jkTJ-mCMWpM0CkNOKC1L_j7vT-g-Tow7eu8P5_lHHKEmwpxVKky4DJho1dvqJ5OQDWuK1AlQ8WrpNeUVGsU',
  thumbnails: [
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDaJSzdeZ5lB14rlSWxTuFDycTRWLA79o1PBtsbAJghLgZs9kHrtg21YQTYmvRhO2iEaHGRCzyvv7vNenY-3Bs3b0qvsCbO39YAKGkyaKpBeE1PxeO0Lkb51nHTiNEUfqg--CZd_b2y_UdktPuSKqXhXAob_90PbelLGRNfWljY500HSSI0jhJ-Ihvkp7HzhswylanyH3YNwferQhxIJx6q14dpGpjwFz7cOJw7JCU',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBdydTgJAsvX2wtIwk-xyRwc_r0j7cAAGDZ6DgLYNGTuzDw3Hhz09Wn6bMb2StZsTmRJ_7EP_523Xu9-80fG3Q-t-tem8InTf_flvE4Jn8r8bEXtusEQ5WFP68nLZQtNj4_ENOcTlbJcIV5NCjEKLjXy3o5XS97H2dO--eeKVTxlmCcTLNPmH0iaUCT-1a2tBUPIscJM58_GhD4HtCj36Bx8AAYq9B5hPiaNLJVMKU',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCbrdjWMT6e8Y6Wm181MhO0vBm2TzD7O3EGgRJohmhpoHm6jSF2AqaALU6JXx4hYpH2WymVYeCqlIjQR1aJiIWp4i7v0g6QpbGGQ9AFHMf_6YUsdvMXnuYPNy71A488TLOc2yapF6uTijPz_vQ28P9nMM5GNib4R7MmB7nk5dgUqdPcG8tdvBklPfPYG4MqYBbV2LLH8bLGJq-WPB8gkn554aHA5wrsmoWUfDu3gJ8',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuD3VIjgQy1DBQlkSJNU6wy66tKwLrKm-tOIC44EAJjiBat421EjhKqiN3Bcqo7fqj9LKDZLohfpk1eIezOfXtyjbBN8GX8JFslb5gDCOG_FW9hSV3pInqP-BpZAxKVcdIckggKYtnYYtdK9_YKz5CHiog6oW2sAGZDJkfDvQqSdAnWoKMDUBQ4DdAM01SB4ypdcS5Y-D0HPMxidDPAVIDuXKYQGRh9CXximHWnnqFo',
  ],
  moreLabel: '+12',
  galleryTotalLabel: '16 Foto Portofolio',
  responseBadge: {
    text: 'Fast Response 5m',
    icon: 'flash',
    tone: 'primary',
  },
  featureChips: [
    {
      label: 'Home Service Tersedia',
      icon: 'home-outline',
      bg: colors.tertiaryFixed,
      fg: colors.onTertiaryFixedVariant,
    },
    {
      label: 'Free Touch Up',
      icon: 'brush-outline',
      bg: colors.secondaryContainer,
      fg: colors.onSecondaryContainer,
    },
    {
      label: 'Produk Higienis',
      icon: 'shield-checkmark-outline',
      bg: colors.primaryFixed,
      fg: colors.onPrimaryFixedVariant,
    },
  ],
  homeService: true,
  popularityRank: 1,
};

const VENDOR_ITEMS: BeautyVendorItem[] = [
  {
    id: 'ayu-anggun-kebaya',
    filterKey: 'kebaya',
    name: 'Ayu Anggun Kebaya & Beskap Rental',
    location: 'Bantul & Kota',
    description: 'Koleksi Modern & Tradisional Jogja, Fitting Gratis',
    rating: 4.8,
    reviewCount: 280,
    price: 180000,
    priceUnit: '/ paket',
    heroImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBYXFduPoG6dAzOR2Vorh2sBQ7djDgYmOHRmv_Gf_bzVHDyp0aJUy3t7BkmK3wNhw-bx6yhzXIDnx-Qni2kKOHfQBmgWzhTgvqXr1xmDkavtc7BZweUKRKVtQwoP5yT14MNVGN0BCQaS2c-aPrQp8aZa0QdapuZ4SLYvy2FYR61mw3d98TU7OHHB9owsztBGNGVx7V46OOXbNcWYogtQvUw56-pVnfJHPiJUqVwVyQ',
    thumbnails: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDBELRqhSsRmyp5E_uKDeNTA6kkH9d4wuMFFnFl3kDrGaIzKwy82w8483NQWS_yA_rTAdtd_RmdKb_PlYGccuBBZV-KNUhkIIPCE9_ItGWAaneYn_mqcPnIjJRmHIrxMxsLbeOOVvMWMMVH58HfgJluLe73pPyrb1i3UR6QkqjDn0SZVsNoUqq7MYtYDbK-LCIRrp48ppEKV0MKmtgTVzrXaEHxbBRifz77DaXsTM4',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA9y2XuhX9FOKeTsKYp3Vc7p8JP3lAEqXMH5pz-JRHqAOnaNFbd0hO-ecMXj4lHyWxZAka-3b7Ogizk9d8Z7IyGAzT0017fC0-MBlbE1Mbd6d9Kdb_NqPsR691NBXu3AHzbHTxVwzb2kRUPke_Aj5ecsrJDRtUMkILENMV8VmptLpv6Hmv2aaNMEaGvHXa2reiYca5jP-wVL_mjmLBItUowlwp-H3v_X0Qrvh7QUbA',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCYG9sD9CjnkmSwTNXdRLVYSzoNeE_I6TCDO7XJZAESvLGg4cEdwXNSek6g0SJVf3hlLjwk0nR15xDM3d7oDdilyapUmtT-Wnd0UmGfF5k8-h0d3zdJ6UNf4mzieYdCrA40AKqP-JbKOhJ3qs2NMU62VPRZh5iHG4TbRusq_uRmpt1k3oyp_YZRESBCXk-Q9Fi2ceC0G_eTkOLWE402zNPiHEiwshV7qYhHuompbxw',
    ],
    moreLabel: '+45 Set',
    imageTag: 'Sewa',
    imageTagPosition: 'bottom-right',
    responseBadge: {
      text: 'Balas < 10 mnt',
      icon: 'time-outline',
      tone: 'primary',
    },
    homeService: false,
    popularityRank: 3,
  },
  {
    id: 'flawless-by-nabila-mua',
    filterKey: 'mua',
    name: 'Flawless by Nabila MUA',
    location: 'UGM & UNY Area',
    description: 'Khusus Wisuda Pagi (Subuh ready), Free Softlens & Retouch',
    rating: 4.9,
    reviewCount: 315,
    price: 400000,
    heroImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBFqDbUJtlCRkqYmazZgYzJ8mZheK2M6isTmAisGTT758Ei_sDUgxvrYB9ZjZrATb3kI0pc774qiCux-8cpkTFhpLEAgYB47kl5_6Kv6Z7qsRwWqMRXZfytud335dqNECGdZ3AsL1R30ylBfLbD1nTrgEFg3EoBRF2rxRQw0VITg5A5r4pK19ubSZUzz5GF54WzFocNjts5-xOJNwENwwdRuPAhMIIEW3A6mkytWbE',
    thumbnails: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDTQnvNaznVVeV9kSX1G87MJlWujRAWVytG8BVDEb8eF4gvD9JQSj9q30AnX1WiD-OKPURpWxcBKAomTKU4qZdSDw6KMCcJ9W9pcROZAPaYRzvgiPBBruDl4FhcTQTf8H2Sik72bDzpS5U7EgXUaBuehe0LrFH4JLgalb65qCorSX5OkxDRHZHdHhE43_sB48roo7MfDKybHY054eo_xv5fHXPYJsg6wv45VuWSziA',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBtGqzAPddP6A-Oxl_P2bDoUu-o3S7u-wv9v7LXmm7F2ExAH06c1Pl26XOsyF6lJp4OgXV7sqEE_CR2o5_PolbkBYQhF6JkELc7yVNZ5Jc9j9TG2fFp4M1YrnVBhPHKL4iSrdbc_MrAKYAOq7Trm-DgVix-rM6wyEjrXSldxb-rth0fsi2bxyp2kAlVlE0TrIa9-5PzBGTNar7PotNIdWW4XeCAyLJp4xuF5igC4K8',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBflmPaTP74TRTBfx8hGQCmY4Xv70jO9wpeFmsIel9T3GMIyotssH1f18rK1rhQ2emZHuT79wxi7NzEm_08esRQmiipWYqm76O1RvC_o_NlQVy9nZ6duo4OkYg8a4TBZBwnpzR8PoKyyBD8eTwc4Z7q_WrcUUp4Yh_pZqT23h16ohqT-EoSDEEHWGJzDp2E68cnvKsp27x9N0M2z8MtsDm5DHXZfMYkwzmKAWxSGR8',
    ],
    moreLabel: '+32 Portofolio',
    imageTag: 'Subuh OK',
    imageTagPosition: 'top-left',
    responseBadge: {
      text: 'Kilat 2m',
      icon: 'flash',
      tone: 'tertiary',
    },
    homeService: true,
    popularityRank: 2,
  },
  {
    id: 'dapper-gentleman-grooming',
    filterKey: 'grooming',
    name: 'Dapper Gentleman Grooming & Jas',
    location: 'Kotabaru, Jogja',
    description: 'Sewa Jas Slim Fit + Grooming Rambut Pria',
    rating: 4.8,
    reviewCount: 190,
    price: 220000,
    heroImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCRNaNvY3sr6XvV0qGLtoAfpVqtqFX7AQ79vnffN2iUihzrTZVDSxiOFei-qvhEsVIXZA5ygfsF_LZ1skoHremJ_QZKG2ArC2MIbIbvecyYfTilCRjyjZN8ITmLyoTXfXFXAcqEpGNqUMJg0b1dP_pWU-OW-pgZGrmKw6piT_r_oVIndnqyfYYHHuI8bq-zJktHkeU5YN8uhZyixFixttcsIhp_PQVp69wmzVSoLSE',
    thumbnails: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCLNXEv_O4yl16-KbeTu-kzfqkA-fwj4K1pgIkhbT3_9Y1Ha2CF2orDEI40iWyja-6Vty1VjOc655SIXc5sYLs6M3p-ExmtT840eLILvIrR7WzUqPOmsB89REWuCpB67sl_azcWAAyOcNyen2gptP6ws68XFa2O7vkfUWxvTS0w94S3EnqH6wpDjPOQBYlhbYFvFsBFrnsrHQRVw8nnxIjiQUXgz9Z6L_h_DFszf3Q',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAA6cGBxEYAf46sluCAOrIb-D7cNiWx6ER3cm0ZVtgytD3F8km2761UjA52XmhEbR841uL8Ns5MYZ8O8ReyjWCbUKpdI2OU2OeU_g7gXKgDotzQqWwBYF4IyKTSZyQJ0XR_Hmdhk62jUWGlfNZIwQc6-BqKq1361mb_mfsIa5yiD5hQxA-QjcMZHWCH5XGWWGHCKjbX1HZyphlxuqnp4PLN3FtGx2acnUBXis4bI8Q',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAYeA7mTIf14O6hwy-Y7DQOlCXjVviW9HMs-gsBDSyJA4YEmiWnijzRT43KscIb69qZEJxclDjlAisKlMZI87yT9JRvmx4kRiXftEghTSItJjfwp-Dmpsb7za_ouJFoeMVg_OEfcixq-x9StWWR9CrFgygUG3s-EU7p9VgA9HX3vzjKO83VIhco0kelZqVCDF_PNNuORwtXFwBoRoSDPKZ-m14gj1gZowLz4DsXo-g',
    ],
    moreLabel: '+20 Model',
    imageTag: 'Jas Pria',
    imageTagPosition: 'bottom-right',
    responseBadge: {
      text: 'Steam Bersih',
      icon: 'shirt-outline',
      tone: 'secondary',
    },
    homeService: false,
    popularityRank: 5,
  },
  {
    id: 'hijab-do-glamour-jogja',
    filterKey: 'hijab',
    name: 'Hijab Do Glamour Jogja',
    location: 'Condongcatur',
    description: 'Styling Segiempat & Pashmina Wisuda Tahan Badai',
    rating: 4.9,
    reviewCount: 245,
    price: 120000,
    heroImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAIBRsJJ1Em-Bfq4BqslhMvgdHSU2-FmzmiWJ9deB5DQSy4fAdx4CfY3_ee1fUasYx4QC2_1AptkO-7DlPiJu_gcwf5fjpZIaC5COfU-_bBXdC3DthadJwdN1PdVsWcGTLirSZx5hcNI-fkoEwbwBKRIr70Ro1teTuojKqcar6-1V4mv7lYXxt-WdwMa79maIDDMNPG3ByTMG-qBWXh6b4WpQuoJLLhHb01wS295VA',
    thumbnails: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA4j7u6Qqjb5wIabuEWbMvSdXn4PjzI-R6Q4tDzUQIlBPzWsITpmr3kw5uJzpT3QHZoZR3HC2V7c4PqMF8UYz__FnBqxfUJGhdKXNRyCu0U1_xLSTgNRtaK_kbGwrKYFwCsgWh8tznTp40Q7aFZM3bRkDpRSxmVpZjlWuQurLFlPH1uV-B_IIK4Wphb3S6r-GAAgJ8JKZzo8XYFEFG-qKW9U5nbHZrFoIXrinLStpA',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCsLIlByRQXP2sn8qVmXtGA9V1Or8Gj4xJy307jEtdYW18bfAAFjQY1MHC_2UI0eQTUYnyvDnK6SiUgv7iM3v2cTZ7I_biEi3_vD3ifI_kHBNnykGwyZiAIiEC18QcL7HMUGapsjN9N8FxcR7n4l16vQKPDp1vOj2RdXCIb0Wg5Fv8UZw7xeAWSgQ2XxU_Hr-XW5mM0c6bSbTTLsFFdp3qqE8hSmxhwt3bJjAl9o78',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCAQODNKOaWVOm9DKMIDdgaqTftFtGBcptjxrQEhN4vqDDWa82G0wTLRW-J_m3k53tVrK7876j_4B2-eIhLHygndmh-ibLYq9OF32jyaHodxxEC-4Icp4zWTKQnp6gHgCzUr6AAr_PQb1jdi2T7sOpwQNu99_0BVmU9QNA1fg7ZJk47XOoDCgb4W-NBjYa7guHrKPsP-wP7kbNP6NWaXXrn7H0R3OgWx5YIy3G1aQE',
    ],
    moreLabel: '+18 Gaya',
    imageTag: 'Hijab Stylist',
    imageTagPosition: 'bottom-right',
    responseBadge: {
      text: 'Anti Geser',
      icon: 'shield-checkmark-outline',
      tone: 'primary',
    },
    homeService: true,
    popularityRank: 4,
  },
];

const MAX_PRICE_OPTIONS: { label: string; value?: number }[] = [
  { label: 'Semua harga' },
  { label: '≤ Rp200.000', value: 200000 },
  { label: '≤ Rp350.000', value: 350000 },
  { label: '≤ Rp500.000', value: 500000 },
];

const BOTTOM_NAV_ITEMS: {
  key: keyof CustomerTabParamList;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'Home', label: 'Home', icon: 'home-outline' },
  { key: 'Explore', label: 'Jelajah', icon: 'compass-outline' },
  { key: 'MyBookings', label: 'Pesanan', icon: 'receipt-outline' },
  { key: 'Messages', label: 'Chat', icon: 'chatbubble-outline' },
  { key: 'Profile', label: 'Profil', icon: 'person-outline' },
];

export default function BeautyStyleScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CustomerStackParamList>>();
  const route = useRoute<RouteProp<CustomerStackParamList, 'BeautyStyle'>>();
  const { query: initialQuery } = route.params ?? {};
  const user = useSelector((state: RootState) => state.auth.user);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [logoFailed, setLogoFailed] = useState(false);

  const [subFilter, setSubFilter] = useState<SubFilter>('all');
  const [quickSort, setQuickSort] = useState<QuickSort>(null);
  const [onlyHomeService, setOnlyHomeService] = useState(false);
  const [priceOrder, setPriceOrder] = useState<PriceOrder>('default');
  const [maxPrice, setMaxPrice] = useState<number>();
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [searchOpen, setSearchOpen] = useState(Boolean(initialQuery));
  const [searchQuery, setSearchQuery] = useState(initialQuery ?? '');
  const [filterVisible, setFilterVisible] = useState(false);

  const [favorites, setFavorites] = useState<string[]>([]);
  const [galleryModal, setGalleryModal] = useState<{
    title: string;
    images: string[];
    index: number;
  } | null>(null);
  const [bookingPreview, setBookingPreview] = useState<BeautyVendorItem | null>(null);

  const favoritesKey = `customer-beauty-favorites:${user?.id ?? 'guest'}`;
  const contentMaxWidth = Math.min(width, 640);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(favoritesKey)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFavorites(parsed.map(String));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [favoritesKey]);

  const toggleFavorite = useCallback(
    async (vendorId: string) => {
      const next = favorites.includes(vendorId)
        ? favorites.filter((id) => id !== vendorId)
        : [...favorites, vendorId];
      setFavorites(next);
      try {
        await AsyncStorage.setItem(favoritesKey, JSON.stringify(next));
      } catch {
        // abaikan error penyimpanan lokal
      }
    },
    [favorites, favoritesKey]
  );

  const matchesFilters = useCallback(
    (item: BeautyVendorItem) => {
      if (subFilter !== 'all' && item.filterKey !== subFilter) return false;
      if (onlyHomeService && !item.homeService) return false;
      if (quickSort === 'rating' && item.rating < 4.8) return false;
      if (maxPrice !== undefined && item.price > maxPrice) return false;
      if (onlyFavorites && !favorites.includes(item.id)) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const hay = `${item.name} ${item.location} ${item.description} ${item.imageTag ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    },
    [favorites, maxPrice, onlyFavorites, onlyHomeService, quickSort, searchQuery, subFilter]
  );

  const showHighlight = useMemo(() => matchesFilters(HIGHLIGHT_VENDOR), [matchesFilters]);

  const filteredVendors = useMemo(() => {
    const list = VENDOR_ITEMS.filter(matchesFilters);
    if (priceOrder === 'asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (priceOrder === 'desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (quickSort === 'popular') {
      list.sort((a, b) => a.popularityRank - b.popularityRank);
    } else if (quickSort === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [matchesFilters, priceOrder, quickSort]);

  const resetAllFilters = () => {
    setSubFilter('all');
    setQuickSort(null);
    setOnlyHomeService(false);
    setPriceOrder('default');
    setMaxPrice(undefined);
    setOnlyFavorites(false);
    setSearchQuery('');
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('CustomerTabs', { screen: 'Home' });
    }
  };

  const openGallery = (title: string, hero: string, thumbs: string[], index = 0) => {
    const all = [hero, ...thumbs.filter((t) => t !== hero)];
    setGalleryModal({ title, images: all, index });
  };

  const priceLabel =
    priceOrder === 'asc'
      ? 'Harga: Termurah'
      : priceOrder === 'desc'
      ? 'Harga: Termahal'
      : 'Harga';

  const bottomNavHeight = 64 + Math.max(insets.bottom, 8);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={handleBack}
            style={styles.headerIconBtn}
          >
            <Ionicons name="arrow-back" size={23} color={colors.onSurface} />
          </Pressable>
          <Image
            source={logoFailed ? localLogo : { uri: remoteLogo }}
            onError={() => setLogoFailed(true)}
            style={styles.brandLogo}
            resizeMode="contain"
            accessible={false}
          />
          <Text numberOfLines={1} style={styles.headerTitle}>
            Beauty Style
          </Text>
        </View>

        <View style={styles.headerRight}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search"
            onPress={() => setSearchOpen((prev) => !prev)}
            style={styles.headerIconBtn}
          >
            <Ionicons
              name={searchOpen ? 'close' : 'search'}
              size={22}
              color={colors.onSurfaceVariant}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filter categories"
            onPress={() => setFilterVisible(true)}
            style={styles.headerIconBtn}
          >
            <Ionicons name="options-outline" size={22} color={colors.onSurfaceVariant} />
            {(maxPrice !== undefined || onlyFavorites || priceOrder !== 'default') && (
              <View style={styles.filterDot} />
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Profil"
            onPress={() => navigation.navigate('CustomerTabs', { screen: 'Profile' })}
            style={styles.profileCircle}
          >
            <Ionicons name="person" size={16} color={colors.onPrimary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            maxWidth: contentMaxWidth,
            alignSelf: 'center',
            width: '100%',
            paddingBottom: bottomNavHeight + 24,
          },
        ]}
      >
        {/* Expandable Search Input */}
        {searchOpen && (
          <View style={styles.searchWrap}>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={colors.primary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Cari MUA, kebaya, jas, hijab stylist..."
                placeholderTextColor={colors.secondary}
                returnKeyType="search"
                maxLength={120}
                style={styles.searchInput}
              />
              {!!searchQuery && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Hapus pencarian"
                  onPress={() => setSearchQuery('')}
                  style={styles.clearBtn}
                >
                  <Ionicons name="close-circle" size={18} color={colors.secondary} />
                </Pressable>
              )}
            </View>
          </View>
        )}

        {/* Sub-Chips Category Navigation */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {SUB_CHIPS.map((chip) => {
            const active = subFilter === chip.key;
            return (
              <Pressable
                key={chip.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSubFilter(chip.key)}
                style={[styles.subChip, active && styles.subChipActive]}
              >
                <Text style={[styles.subChipText, active && styles.subChipTextActive]}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Filter & Quick Sort */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickSortRow}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: quickSort === 'popular' }}
            onPress={() =>
              setQuickSort((prev) => (prev === 'popular' ? null : 'popular'))
            }
            style={[
              styles.quickPill,
              quickSort === 'popular' && styles.quickPillActive,
            ]}
          >
            <Ionicons
              name="flame"
              size={15}
              color={quickSort === 'popular' ? colors.onPrimary : colors.primary}
            />
            <Text
              style={[
                styles.quickPillText,
                quickSort === 'popular' && styles.quickPillTextActive,
              ]}
            >
              Paling Populer
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: onlyHomeService }}
            onPress={() => setOnlyHomeService((prev) => !prev)}
            style={[
              styles.quickPill,
              onlyHomeService && styles.quickPillActive,
            ]}
          >
            <Ionicons
              name="home-outline"
              size={15}
              color={onlyHomeService ? colors.onPrimary : colors.tertiary}
            />
            <Text
              style={[
                styles.quickPillText,
                onlyHomeService && styles.quickPillTextActive,
              ]}
            >
              Sedia Home Service
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: quickSort === 'rating' }}
            onPress={() =>
              setQuickSort((prev) => (prev === 'rating' ? null : 'rating'))
            }
            style={[
              styles.quickPill,
              quickSort === 'rating' && styles.quickPillActive,
            ]}
          >
            <Ionicons
              name="star"
              size={15}
              color={quickSort === 'rating' ? colors.onPrimary : colors.primary}
            />
            <Text
              style={[
                styles.quickPillText,
                quickSort === 'rating' && styles.quickPillTextActive,
              ]}
            >
              Rating 4.8+
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: priceOrder !== 'default' }}
            onPress={() =>
              setPriceOrder((prev) =>
                prev === 'default' ? 'asc' : prev === 'asc' ? 'desc' : 'default'
              )
            }
            style={[
              styles.quickPill,
              priceOrder !== 'default' && styles.quickPillActive,
            ]}
          >
            <Text
              style={[
                styles.quickPillText,
                priceOrder !== 'default' && styles.quickPillTextActive,
              ]}
            >
              {priceLabel}
            </Text>
            <Ionicons
              name={
                priceOrder === 'asc'
                  ? 'arrow-up'
                  : priceOrder === 'desc'
                  ? 'arrow-down'
                  : 'chevron-down'
              }
              size={15}
              color={priceOrder !== 'default' ? colors.onPrimary : colors.secondary}
            />
          </Pressable>
        </ScrollView>

        {/* Micro Banner / Mood Booster — full-bleed smooth gradient */}
        <View style={styles.sectionPad}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setOnlyHomeService((prev) => !prev)}
            style={styles.moodBannerOuter}
          >
            <View pointerEvents="none" style={styles.moodGradientFill}>
              <Svg width="100%" height="100%" preserveAspectRatio="none">
                <Defs>
                  <LinearGradient id="moodGrad" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor={colors.primaryFixed} stopOpacity="1" />
                    <Stop offset="0.52" stopColor={colors.surfaceContainerHigh} stopOpacity="1" />
                    <Stop offset="1" stopColor={colors.tertiaryFixed} stopOpacity="1" />
                  </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#moodGrad)" />
              </Svg>
            </View>

            <View style={styles.moodBannerContent}>
              <View style={styles.moodLeft}>
                <View style={styles.moodCircleIcon}>
                  <Ionicons name="chevron-back" size={18} color={colors.onPrimary} />
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.moodTitle} numberOfLines={1}>
                    Tampil Memukau di Hari Toga
                  </Text>
                  <Text style={styles.moodSubtitle} numberOfLines={1}>
                    Home service subuh &amp; fitting kebaya bebas antre
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.primary} />
            </View>
          </Pressable>
        </View>

        {/* Empty state when filters exclude all */}
        {!showHighlight && filteredVendors.length === 0 && (
          <View style={styles.emptyCard}>
            <Ionicons name="sparkles-outline" size={28} color={colors.primary} />
            <Text style={styles.emptyTitle}>Tidak ada vendor yang cocok</Text>
            <Text style={styles.emptySubtitle}>
              Coba ubah kategori atau reset filter untuk melihat semua vendor Beauty Style.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={resetAllFilters}
              style={styles.resetBtn}
            >
              <Text style={styles.resetBtnText}>Reset Filter</Text>
            </Pressable>
          </View>
        )}

        {/* Section 1: MUA & Fashion Highlight */}
        {showHighlight && (
          <View style={styles.sectionPad}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="ribbon-outline" size={22} color={colors.primaryContainer} />
                <Text accessibilityRole="header" style={styles.sectionTitle}>
                  MUA &amp; Fashion Highlight
                </Text>
              </View>
              <Text style={styles.pilihanKampus}>Pilihan{'\n'}Kampus</Text>
            </View>

            <View style={styles.featuredCard}>
              {/* Media Header */}
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  openGallery(
                    HIGHLIGHT_VENDOR.name,
                    HIGHLIGHT_VENDOR.heroImage,
                    HIGHLIGHT_VENDOR.thumbnails,
                    0
                  )
                }
                style={styles.featuredMedia}
              >
                <CustomerPhoto
                  urls={[HIGHLIGHT_VENDOR.heroImage]}
                  style={styles.featuredHeroImg}
                />
                <View pointerEvents="none" style={styles.svgBg}>
                  <Svg width="100%" height="100%" preserveAspectRatio="none">
                    <Defs>
                      <LinearGradient id="heroScrim" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor="#000000" stopOpacity="0.2" />
                        <Stop offset="0.5" stopColor="#000000" stopOpacity="0" />
                        <Stop offset="1" stopColor={colors.inverseSurface} stopOpacity="0.78" />
                      </LinearGradient>
                    </Defs>
                    <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroScrim)" />
                  </Svg>
                </View>

                {/* Top Overlay Badges */}
                <View style={styles.featuredTopOverlay}>
                  <View style={styles.overlayBadgeRow}>
                    <View style={styles.verifiedOverlayPill}>
                      <Ionicons
                        name="checkmark-circle"
                        size={14}
                        color={colors.tertiaryContainer}
                      />
                      <Text style={styles.verifiedOverlayText}>Terverifikasi</Text>
                    </View>
                    <View style={styles.fastResponsePill}>
                      <Ionicons name="flash" size={12} color={colors.onPrimary} />
                      <Text style={styles.fastResponseText}>
                        {HIGHLIGHT_VENDOR.responseBadge?.text}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Simpan ke favorit"
                    onPress={() => void toggleFavorite(HIGHLIGHT_VENDOR.id)}
                    style={styles.favoriteCircleBtn}
                  >
                    <Ionicons
                      name={
                        favorites.includes(HIGHLIGHT_VENDOR.id)
                          ? 'heart'
                          : 'heart-outline'
                      }
                      size={19}
                      color={
                        favorites.includes(HIGHLIGHT_VENDOR.id)
                          ? colors.error
                          : colors.onSurface
                      }
                    />
                  </Pressable>
                </View>

                {/* Bottom Right Gallery Pill */}
                <View style={styles.portfolioCountPill}>
                  <Ionicons name="images-outline" size={13} color={colors.onSecondary} />
                  <Text style={styles.portfolioCountText}>
                    {HIGHLIGHT_VENDOR.galleryTotalLabel}
                  </Text>
                </View>
              </Pressable>

              {/* Card Details */}
              <View style={styles.featuredDetails}>
                <View style={styles.featuredTitleRow}>
                  <View style={styles.flexOne}>
                    <Text style={styles.featuredName}>{HIGHLIGHT_VENDOR.name}</Text>
                    <View style={styles.locationVenueRow}>
                      <Ionicons name="location-outline" size={15} color={colors.outline} />
                      <Text style={styles.locationMetaText}>
                        {HIGHLIGHT_VENDOR.location}
                      </Text>
                      <Text style={styles.dotSeparator}>•</Text>
                      <Text style={styles.venueHighlightText}>
                        {HIGHLIGHT_VENDOR.venueNote}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.ratingBadgeBox}>
                    <View style={styles.ratingScoreRow}>
                      <Ionicons name="star" size={14} color={colors.primaryContainer} />
                      <Text style={styles.ratingScoreValue}>
                        {HIGHLIGHT_VENDOR.rating.toFixed(1)}
                      </Text>
                    </View>
                    <Text style={styles.ratingReviewCount}>
                      ({HIGHLIGHT_VENDOR.reviewCount} ulasan)
                    </Text>
                  </View>
                </View>

                {/* Mini Feature Chips */}
                <View style={styles.miniFeatureWrap}>
                  {HIGHLIGHT_VENDOR.featureChips?.map((chip) => (
                    <View
                      key={chip.label}
                      style={[styles.miniFeatureChip, { backgroundColor: chip.bg }]}
                    >
                      <Ionicons name={chip.icon} size={13} color={chip.fg} />
                      <Text style={[styles.miniFeatureText, { color: chip.fg }]}>
                        {chip.label}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Portfolio Thumbnail Strip (4 columns) */}
                <View style={styles.thumbStripGrid}>
                  {HIGHLIGHT_VENDOR.thumbnails.map((uri, idx) => {
                    const isLast = idx === HIGHLIGHT_VENDOR.thumbnails.length - 1;
                    return (
                      <Pressable
                        key={`${uri}-${idx}`}
                        accessibilityRole="button"
                        onPress={() =>
                          openGallery(
                            HIGHLIGHT_VENDOR.name,
                            HIGHLIGHT_VENDOR.heroImage,
                            HIGHLIGHT_VENDOR.thumbnails,
                            idx + 1
                          )
                        }
                        style={styles.thumbStripSlot}
                      >
                        <CustomerPhoto urls={[uri]} style={styles.fullImg} />
                        {isLast && (
                          <View style={styles.thumbPlusOverlay}>
                            <Text style={styles.thumbPlusText}>
                              {HIGHLIGHT_VENDOR.moreLabel}
                            </Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>

                {/* Price & Action */}
                <View style={styles.featuredActionRow}>
                  <View>
                    <Text style={styles.mulaiDariLabel}>Mulai dari</Text>
                    <Text style={styles.featuredPriceText}>
                      Rp {HIGHLIGHT_VENDOR.price.toLocaleString('id-ID')}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setBookingPreview(HIGHLIGHT_VENDOR)}
                    style={({ pressed }) => [
                      styles.featuredCtaBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.featuredCtaText}>Booking Sekarang</Text>
                    <Ionicons
                      name="calendar-outline"
                      size={16}
                      color={colors.onPrimary}
                    />
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Section 2: Vertical Listing of Beauty Vendors */}
        {filteredVendors.length > 0 && (
          <View style={styles.sectionPad}>
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitleFlex}>
                Pilihan Vendor Wisuda Terbaik
              </Text>
              <Text style={styles.vendorCountLabel}>42 Vendor Siap</Text>
            </View>

            <View style={styles.vendorCardsStack}>
              {filteredVendors.map((vendor) => {
                const isFav = favorites.includes(vendor.id);
                return (
                  <View key={vendor.id} style={styles.vendorCard}>
                    <View style={styles.vendorTopRow}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() =>
                          openGallery(
                            vendor.name,
                            vendor.heroImage,
                            vendor.thumbnails,
                            0
                          )
                        }
                        style={styles.vendorSquareImgWrap}
                      >
                        <CustomerPhoto
                          urls={[vendor.heroImage]}
                          style={styles.fullImg}
                        />
                        {!!vendor.imageTag && (
                          <View
                            style={[
                              styles.vendorImgTag,
                              vendor.imageTagPosition === 'top-left'
                                ? styles.vendorImgTagTopLeft
                                : styles.vendorImgTagBottomRight,
                            ]}
                          >
                            <Text style={styles.vendorImgTagText}>
                              {vendor.imageTag}
                            </Text>
                          </View>
                        )}
                      </Pressable>

                      <View style={styles.vendorInfoCol}>
                        <View style={styles.vendorMetaTopRow}>
                          <View style={styles.vendorVerifiedAreaRow}>
                            <Ionicons
                              name="checkmark-circle"
                              size={14}
                              color={colors.tertiaryContainer}
                            />
                            <View style={styles.areaBadge}>
                              <Text style={styles.areaBadgeText} numberOfLines={1}>
                                {vendor.location}
                              </Text>
                            </View>
                          </View>

                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={
                              isFav ? 'Hapus favorit' : 'Simpan favorit'
                            }
                            onPress={() => void toggleFavorite(vendor.id)}
                            style={styles.cardHeartBtn}
                          >
                            <Ionicons
                              name={isFav ? 'heart' : 'heart-outline'}
                              size={18}
                              color={isFav ? colors.error : colors.secondary}
                            />
                          </Pressable>
                        </View>

                        <Text style={styles.vendorCardName} numberOfLines={1}>
                          {vendor.name}
                        </Text>
                        <Text style={styles.vendorCardDesc} numberOfLines={1}>
                          {vendor.description}
                        </Text>

                        <View style={styles.vendorStatsRow}>
                          <View style={styles.vendorRatingInline}>
                            <Ionicons
                              name="star"
                              size={14}
                              color={colors.primaryContainer}
                            />
                            <Text style={styles.vendorRatingNum}>
                              {vendor.rating.toFixed(1)}
                            </Text>
                            <Text style={styles.vendorRatingCount}>
                              ({vendor.reviewCount})
                            </Text>
                          </View>

                          {vendor.responseBadge && (
                            <View
                              style={[
                                styles.responseChip,
                                vendor.responseBadge.tone === 'tertiary'
                                  ? styles.responseChipTertiary
                                  : vendor.responseBadge.tone === 'secondary'
                                  ? styles.responseChipSecondary
                                  : styles.responseChipPrimary,
                              ]}
                            >
                              <Ionicons
                                name={vendor.responseBadge.icon}
                                size={12}
                                color={
                                  vendor.responseBadge.tone === 'tertiary'
                                    ? colors.tertiary
                                    : vendor.responseBadge.tone === 'secondary'
                                    ? colors.secondary
                                    : colors.primary
                                }
                              />
                              <Text
                                style={[
                                  styles.responseChipText,
                                  {
                                    color:
                                      vendor.responseBadge.tone === 'tertiary'
                                        ? colors.tertiary
                                        : vendor.responseBadge.tone === 'secondary'
                                        ? colors.secondary
                                        : colors.primary,
                                  },
                                ]}
                              >
                                {vendor.responseBadge.text}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>

                    {/* Micro Portfolio Thumbnails */}
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.microStrip}
                    >
                      {vendor.thumbnails.map((uri, idx) => (
                        <Pressable
                          key={`${uri}-${idx}`}
                          accessibilityRole="button"
                          onPress={() =>
                            openGallery(
                              vendor.name,
                              vendor.heroImage,
                              vendor.thumbnails,
                              idx + 1
                            )
                          }
                          style={styles.microThumbBox}
                        >
                          <CustomerPhoto urls={[uri]} style={styles.fullImg} />
                        </Pressable>
                      ))}
                      <Pressable
                        accessibilityRole="button"
                        onPress={() =>
                          openGallery(
                            vendor.name,
                            vendor.heroImage,
                            vendor.thumbnails,
                            0
                          )
                        }
                        style={styles.microMoreBox}
                      >
                        <Text style={styles.microMoreText}>{vendor.moreLabel}</Text>
                      </Pressable>
                    </ScrollView>

                    <View style={styles.vendorBottomRow}>
                      <View>
                        <Text style={styles.mulaiDariLabel}>Mulai dari</Text>
                        <Text style={styles.vendorPriceText}>
                          Rp {vendor.price.toLocaleString('id-ID')}
                          {!!vendor.priceUnit && (
                            <Text style={styles.vendorPriceUnit}>
                              {' '}
                              {vendor.priceUnit}
                            </Text>
                          )}
                        </Text>
                      </View>

                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setBookingPreview(vendor)}
                        style={({ pressed }) => [
                          styles.vendorCtaBtn,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={styles.vendorCtaText}>Booking Sekarang</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Trust & Assurance Footer Floating Pill */}
        <View style={styles.sectionPad}>
          <View style={styles.trustBanner}>
            <View style={styles.trustIconCircle}>
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color={colors.tertiary}
              />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.trustTitle}>Jaminan Kepuasan Hari Wisuda</Text>
              <Text style={styles.trustSubtitle}>
                Garansi refund jika vendor telat hadir di lokasi lebih dari 20 menit.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Navigation Bar */}
      <View
        style={[
          styles.bottomNav,
          { paddingBottom: Math.max(insets.bottom, 8) },
        ]}
      >
        <View style={styles.bottomNavInner}>
          {BOTTOM_NAV_ITEMS.map((item) => {
            const active = item.key === 'Explore';
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() =>
                  navigation.navigate('CustomerTabs', { screen: item.key })
                }
                style={({ pressed }) => [
                  styles.bottomNavItem,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={22}
                  color={
                    active ? colors.primaryContainer : colors.onSurfaceVariant
                  }
                />
                <Text
                  style={[
                    styles.bottomNavLabel,
                    active && styles.bottomNavLabelActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Filter Modal */}
      <Modal
        visible={filterVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Beauty Style</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup filter"
                onPress={() => setFilterVisible(false)}
                style={styles.headerIconBtn}
              >
                <Ionicons name="close" size={22} color={colors.onSurface} />
              </Pressable>
            </View>

            <Text style={styles.filterGroupLabel}>Urutkan Harga</Text>
            <View style={styles.modalChipWrap}>
              {(
                [
                  { label: 'Default', value: 'default' },
                  { label: 'Termurah', value: 'asc' },
                  { label: 'Termahal', value: 'desc' },
                ] as const
              ).map((opt) => (
                <Pressable
                  key={opt.value}
                  accessibilityRole="button"
                  onPress={() => setPriceOrder(opt.value)}
                  style={[
                    styles.modalChip,
                    priceOrder === opt.value && styles.modalChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modalChipText,
                      priceOrder === opt.value && styles.modalChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.filterGroupLabel}>Batas Harga</Text>
            <View style={styles.modalChipWrap}>
              {MAX_PRICE_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.label}
                  accessibilityRole="button"
                  onPress={() => setMaxPrice(opt.value)}
                  style={[
                    styles.modalChip,
                    maxPrice === opt.value && styles.modalChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modalChipText,
                      maxPrice === opt.value && styles.modalChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: onlyFavorites }}
              onPress={() => setOnlyFavorites((v) => !v)}
              style={styles.favoriteToggleRow}
            >
              <Ionicons
                name={onlyFavorites ? 'checkbox' : 'square-outline'}
                size={22}
                color={onlyFavorites ? colors.primaryContainer : colors.secondary}
              />
              <Text style={styles.favoriteToggleText}>
                Hanya tampilkan yang difavoritkan ({favorites.length})
              </Text>
            </Pressable>

            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  resetAllFilters();
                  setFilterVisible(false);
                }}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Reset</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setFilterVisible(false)}
                style={[styles.applyBtn, styles.flexOne]}
              >
                <Text style={styles.applyBtnText}>Terapkan</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Portfolio Lightbox Modal */}
      <Modal
        visible={galleryModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setGalleryModal(null)}
      >
        <SafeAreaView style={styles.galleryBackdrop}>
          <View style={styles.galleryTopBar}>
            <Text style={styles.galleryHeading} numberOfLines={1}>
              {galleryModal?.title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup galeri"
              onPress={() => setGalleryModal(null)}
              style={styles.galleryCloseBtn}
            >
              <Ionicons name="close" size={24} color={colors.onPrimary} />
            </Pressable>
          </View>

          {galleryModal && (
            <>
              <View style={styles.galleryMainWrap}>
                <CustomerPhoto
                  urls={[
                    galleryModal.images[galleryModal.index] ??
                      galleryModal.images[0],
                  ]}
                  style={styles.galleryMainImg}
                />
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryThumbsRow}
              >
                {galleryModal.images.map((uri, idx) => (
                  <Pressable
                    key={`${uri}-${idx}`}
                    accessibilityRole="button"
                    onPress={() =>
                      setGalleryModal({ ...galleryModal, index: idx })
                    }
                    style={[
                      styles.galleryThumbItem,
                      galleryModal.index === idx && styles.galleryThumbActive,
                    ]}
                  >
                    <CustomerPhoto urls={[uri]} style={styles.fullImg} />
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}
        </SafeAreaView>
      </Modal>

      {/* Quick Booking Preview Modal */}
      <Modal
        visible={bookingPreview !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setBookingPreview(null)}
      >
        <View style={styles.modalBackdrop}>
          {bookingPreview && (
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {bookingPreview.name}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tutup"
                  onPress={() => setBookingPreview(null)}
                  style={styles.headerIconBtn}
                >
                  <Ionicons name="close" size={22} color={colors.onSurface} />
                </Pressable>
              </View>
              <Text style={styles.vendorCardDesc}>
                {bookingPreview.location} · ★ {bookingPreview.rating.toFixed(1)} (
                {bookingPreview.reviewCount} ulasan)
              </Text>
              <Text style={styles.modalBodyText}>{bookingPreview.description}</Text>
              <Text style={styles.featuredPriceText}>
                Mulai dari Rp {bookingPreview.price.toLocaleString('id-ID')}
                {bookingPreview.priceUnit ? ` ${bookingPreview.priceUnit}` : ''}
              </Text>
              <View style={styles.modalActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    const query = bookingPreview.name.split(' ')[0];
                    setBookingPreview(null);
                    navigation.navigate('CustomerTabs', {
                      screen: 'Explore',
                      params: { query, requestId: Date.now() },
                    });
                  }}
                  style={[styles.applyBtn, styles.flexOne]}
                >
                  <Text style={styles.applyBtnText}>Cari di Jelajah</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    height: 64,
    paddingHorizontal: spacing.containerMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.stackSm,
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.stackSm,
    minWidth: 0,
  },
  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogo: {
    height: 32,
    width: 32,
  },
  headerTitle: {
    ...typography.titleMd,
    color: colors.onSurface,
    flexShrink: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  filterDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primaryContainer,
  },
  profileCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  scrollContent: {
    paddingTop: 4,
    gap: 12,
  },
  searchWrap: {
    paddingHorizontal: spacing.containerMargin,
  },
  searchBox: {
    minHeight: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingLeft: 12,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyMd,
    color: colors.onSurface,
    paddingVertical: 10,
  },
  clearBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    paddingHorizontal: spacing.containerMargin,
    paddingVertical: 6,
    gap: 8,
    alignItems: 'center',
  },
  subChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subChipActive: {
    backgroundColor: colors.primaryContainer,
  },
  subChipText: {
    ...typography.labelMd,
    color: colors.onSurface,
  },
  subChipTextActive: {
    color: colors.onPrimary,
    fontWeight: '600',
  },
  quickSortRow: {
    paddingHorizontal: spacing.containerMargin,
    paddingBottom: 4,
    gap: 8,
    alignItems: 'center',
  },
  quickPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainerLowest,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  quickPillActive: {
    backgroundColor: colors.primary,
  },
  quickPillText: {
    ...typography.labelMd,
    color: colors.onSurface,
  },
  quickPillTextActive: {
    color: colors.onPrimary,
    fontWeight: '600',
  },
  sectionPad: {
    paddingHorizontal: spacing.containerMargin,
    gap: 12,
  },
  moodBannerOuter: {
    borderRadius: radius.md,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.primaryFixed,
  },
  moodGradientFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  moodBannerContent: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  svgBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  moodLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  moodCircleIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodTitle: {
    ...typography.button,
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurface,
  },
  moodSubtitle: {
    ...typography.labelMd,
    color: colors.onSurfaceVariant,
  },
  flexOne: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.85,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 6,
  },
  sectionTitleRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    ...typography.titleMd,
    color: colors.onSurface,
    flex: 1,
    flexShrink: 1,
  },
  sectionTitleFlex: {
    ...typography.titleMd,
    color: colors.onSurface,
    flex: 1,
    minWidth: 0,
  },
  pilihanKampus: {
    ...typography.labelMd,
    color: colors.primary,
    fontWeight: '600',
    textAlign: 'left',
    flexShrink: 0,
  },
  vendorCountLabel: {
    ...typography.labelMd,
    color: colors.secondary,
    textAlign: 'right',
    flexShrink: 0,
  },
  featuredCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radius.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  featuredMedia: {
    height: 192,
    backgroundColor: colors.surfaceContainerHigh,
    position: 'relative',
  },
  featuredHeroImg: {
    width: '100%',
    height: '100%',
  },
  featuredTopOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  overlayBadgeRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  verifiedOverlayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  verifiedOverlayText: {
    ...typography.labelMd,
    color: colors.onSurface,
    fontWeight: '600',
  },
  fastResponsePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
  },
  fastResponseText: {
    ...typography.labelMd,
    color: colors.onPrimary,
    fontWeight: '600',
  },
  favoriteCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  portfolioCountPill: {
    position: 'absolute',
    bottom: 10,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.DEFAULT,
    backgroundColor: 'rgba(39, 49, 63, 0.72)',
  },
  portfolioCountText: {
    ...typography.labelMd,
    color: colors.onSecondary,
  },
  featuredDetails: {
    padding: 16,
    gap: 12,
  },
  featuredTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  featuredName: {
    ...typography.headlineLgMobile,
    fontFamily: typography.headlineXl.fontFamily,
    fontWeight: '700',
    color: colors.onSurface,
  },
  locationVenueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  locationMetaText: {
    ...typography.bodyMd,
    color: colors.onSurfaceVariant,
  },
  dotSeparator: {
    fontSize: 12,
    color: colors.outline,
  },
  venueHighlightText: {
    ...typography.bodyMd,
    color: colors.tertiary,
    fontWeight: '500',
  },
  ratingBadgeBox: {
    backgroundColor: colors.surfaceContainer,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.DEFAULT,
    alignItems: 'flex-end',
  },
  ratingScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingScoreValue: {
    ...typography.button,
    fontSize: 14,
    fontWeight: '700',
    color: colors.onSurface,
  },
  ratingReviewCount: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  miniFeatureWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  miniFeatureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  miniFeatureText: {
    ...typography.labelMd,
  },
  thumbStripGrid: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 2,
  },
  thumbStripSlot: {
    flex: 1,
    height: 56,
    borderRadius: radius.DEFAULT,
    overflow: 'hidden',
    backgroundColor: colors.surfaceContainer,
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
  thumbPlusOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(160, 65, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbPlusText: {
    ...typography.labelMd,
    color: colors.onPrimary,
    fontWeight: '700',
  },
  featuredActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 6,
  },
  mulaiDariLabel: {
    ...typography.labelMd,
    color: colors.onSurfaceVariant,
  },
  featuredPriceText: {
    ...typography.headlineLgMobile,
    fontFamily: typography.headlineXl.fontFamily,
    fontWeight: '700',
    color: colors.primary,
  },
  featuredCtaBtn: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: colors.primaryContainer,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  featuredCtaText: {
    ...typography.button,
    color: colors.onPrimary,
  },
  vendorCardsStack: {
    gap: 16,
  },
  vendorCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radius.md,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  vendorTopRow: {
    flexDirection: 'row',
    gap: 12,
  },
  vendorSquareImgWrap: {
    width: 96,
    height: 96,
    borderRadius: radius.DEFAULT,
    overflow: 'hidden',
    backgroundColor: colors.surfaceContainer,
    position: 'relative',
  },
  vendorImgTag: {
    position: 'absolute',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  vendorImgTagBottomRight: {
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(39, 49, 63, 0.82)',
  },
  vendorImgTagTopLeft: {
    top: 4,
    left: 4,
    backgroundColor: colors.primary,
  },
  vendorImgTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.onPrimary,
  },
  vendorInfoCol: {
    flex: 1,
    minWidth: 0,
  },
  vendorMetaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  vendorVerifiedAreaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  areaBadge: {
    backgroundColor: colors.surfaceContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
    flexShrink: 1,
  },
  areaBadgeText: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
    fontWeight: '500',
  },
  cardHeartBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vendorCardName: {
    ...typography.bodyLg,
    fontFamily: typography.headlineXl.fontFamily,
    fontWeight: '700',
    color: colors.onSurface,
  },
  vendorCardDesc: {
    ...typography.bodyMd,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  vendorStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },
  vendorRatingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  vendorRatingNum: {
    ...typography.bodyMd,
    fontWeight: '600',
    color: colors.onSurface,
  },
  vendorRatingCount: {
    ...typography.labelMd,
    color: colors.secondary,
  },
  responseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  responseChipPrimary: {
    backgroundColor: 'rgba(255, 219, 204, 0.65)',
  },
  responseChipTertiary: {
    backgroundColor: 'rgba(208, 228, 255, 0.65)',
  },
  responseChipSecondary: {
    backgroundColor: 'rgba(211, 226, 237, 0.65)',
  },
  responseChipText: {
    fontSize: 11,
    fontWeight: '500',
  },
  microStrip: {
    gap: 8,
    paddingTop: 2,
  },
  microThumbBox: {
    width: 64,
    height: 48,
    borderRadius: radius.DEFAULT,
    overflow: 'hidden',
    backgroundColor: colors.surfaceContainer,
  },
  microMoreBox: {
    width: 64,
    height: 48,
    borderRadius: radius.DEFAULT,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  microMoreText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  vendorBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
  },
  vendorPriceText: {
    ...typography.titleMd,
    fontFamily: typography.headlineXl.fontFamily,
    fontWeight: '700',
    color: colors.primary,
  },
  vendorPriceUnit: {
    fontSize: 12,
    fontWeight: '400',
    color: colors.secondary,
  },
  vendorCtaBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vendorCtaText: {
    ...typography.button,
    fontSize: 14,
    color: colors.onPrimary,
  },
  trustBanner: {
    backgroundColor: 'rgba(222, 233, 252, 0.85)',
    borderRadius: radius.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  trustIconCircle: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: 'rgba(5, 158, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustTitle: {
    ...typography.button,
    fontSize: 14,
    color: colors.onSurface,
  },
  trustSubtitle: {
    ...typography.labelMd,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(248, 249, 255, 0.96)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(18, 28, 42, 0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 8,
  },
  bottomNavInner: {
    height: 64,
    paddingHorizontal: spacing.containerMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  bottomNavItem: {
    width: 56,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  bottomNavLabel: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
  },
  bottomNavLabelActive: {
    color: colors.primaryContainer,
    fontWeight: '600',
  },
  emptyCard: {
    marginHorizontal: spacing.containerMargin,
    padding: 24,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    ...typography.titleMd,
    color: colors.onSurface,
  },
  emptySubtitle: {
    ...typography.bodyMd,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  resetBtn: {
    marginTop: 4,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
  },
  resetBtnText: {
    ...typography.button,
    fontSize: 14,
    color: colors.onPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 42, 0.48)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surfaceContainerLowest,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.containerMargin,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTitle: {
    ...typography.titleMd,
    color: colors.onSurface,
    flex: 1,
  },
  modalBodyText: {
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  filterGroupLabel: {
    ...typography.labelLg,
    color: colors.onSurface,
    fontWeight: '600',
  },
  modalChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalChip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    justifyContent: 'center',
  },
  modalChipActive: {
    backgroundColor: colors.primaryContainer,
  },
  modalChipText: {
    ...typography.labelMd,
    color: colors.onSurface,
  },
  modalChipTextActive: {
    color: colors.onPrimary,
    fontWeight: '600',
  },
  favoriteToggleRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  favoriteToggleText: {
    ...typography.bodyMd,
    color: colors.onSurface,
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  secondaryBtn: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    ...typography.labelLg,
    color: colors.onSurface,
  },
  applyBtn: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    ...typography.button,
    fontSize: 14,
    color: colors.onPrimary,
  },
  galleryBackdrop: {
    flex: 1,
    backgroundColor: '#0B111E',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  galleryTopBar: {
    paddingHorizontal: spacing.containerMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  galleryHeading: {
    ...typography.titleMd,
    color: colors.onPrimary,
    flex: 1,
  },
  galleryCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryMainWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  galleryMainImg: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.md,
  },
  galleryThumbsRow: {
    paddingHorizontal: spacing.containerMargin,
    gap: 10,
  },
  galleryThumbItem: {
    width: 68,
    height: 68,
    borderRadius: radius.DEFAULT,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  galleryThumbActive: {
    borderColor: colors.primaryContainer,
  },
});

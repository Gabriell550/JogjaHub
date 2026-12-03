import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  Alert,
  Linking,
  AppState,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { apiErrorMessage } from '../../../../api/apiErrorMessage';
import { bookingLabel, paidReceipt, paymentLabel, fundStatusLabel, customerOrderStatus, fulfillmentLabel, type BookingRecord } from '../../../../types/bookingRecord';
import Toast from 'react-native-toast-message';
import { bookingApi } from '../../../../api/bookingApi';
import OrderDetailsModal from '../components/OrderDetailsModal';
import ReceiptDecision from '../components/ReceiptDecision';
import { CapybaraLoader } from '../../../../components/CapybaraLoader/CapybaraLoader';

type CustomerBookingStatus = BookingRecord['status'];

interface CustomerBookingItem {
  record: BookingRecord;
  id: string;
  order_code: string;
  vendor_name: string;
  vendor_category: string;
  vendor_avatar: string;
  service_name: string;
  price: number;
  schedule_date: string;
  schedule_time: string;
  location_detail: string;
  payment_status: string;
  status: CustomerBookingStatus;
  custom_note?: string;
  payment_url?: string;
  whatsapp_url?: string;
  hasIssue: boolean;
}

const filters = { active: 'Berlangsung', completed: 'Selesai', cancelled: 'Dibatalkan' } as const;
type Filter = keyof typeof filters;

function group(status: CustomerBookingStatus): Filter {
  return status === 'completed' || status === 'cancelled' ? status : 'active';
}
export default function MyBookingsScreen() {
  const navigation = useNavigation<any>();
  const [bookings, setBookings] = useState<CustomerBookingItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<Filter>('active');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState<CustomerBookingItem | null>(null);

  const loadSequence = useRef(0);
  const paymentInProgress = useRef<string | undefined>(undefined);

  const fetching = useRef(false);
  const loadBookings = useCallback(async (silent = false, isRefresh = false) => {
    if (silent && fetching.current) return;
    const request = ++loadSequence.current;
    fetching.current = true;
    if (!silent) isRefresh ? setRefreshing(true) : setIsLoading(true);
    try {
      const records = await bookingApi.listAllBookings('customer');
      if (request !== loadSequence.current) return;
      const returningBooking = records.find(record => record.uuid === paymentInProgress.current);
      const receipt = returningBooking && paidReceipt(returningBooking);
      if (receipt) {
        paymentInProgress.current = undefined;
        navigation.navigate('PaymentSuccess', receipt);
      }
      setLoadError('');
      setBookings(records.map((booking: BookingRecord) => ({
        record: booking,
        id: booking.uuid,
        order_code: bookingLabel(booking),
        vendor_name: booking.service?.tenant?.business_name ?? 'Vendor JogjaHub',
        vendor_category: booking.service?.subcategory?.name ?? '',
        vendor_avatar: booking.service?.tenant?.logo_url ?? '',
        service_name: booking.service?.name ?? 'Layanan',
        price: Number(booking.total_amount ?? booking.service?.price ?? 0),
        schedule_date: booking.check_in_date ?? booking.slot?.slot_date.slice(0, 10) ?? 'Tanpa jadwal',
        schedule_time: booking.check_out_date ? 'Check-out ' + booking.check_out_date : booking.slot?.start_time.slice(0, 5) ?? '',
        location_detail: booking.service?.tenant?.address?.city ?? '',
        payment_status: paymentLabel(booking),
        whatsapp_url: booking.whatsapp_url,
        payment_url: booking.payment?.status === 'pending' && booking.payment.expires_at &&
          Date.parse(booking.payment.expires_at) > Date.now() ? booking.payment.payment_url ?? undefined : undefined,
        status: booking.status,
        hasIssue: !!booking.issue_reported_at && !booking.issue_resolved_at,
      })));
    } catch (error) {
      if (!silent && request === loadSequence.current) setLoadError(apiErrorMessage(error, 'Gagal memuat pesanan.'));
    } finally {
      if (request === loadSequence.current) {
        fetching.current = false;
        setRefreshing(false);
        setIsLoading(false);
      }
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      void loadBookings();
      const subscription = AppState.addEventListener('change', state => {
        if (state === 'active') void loadBookings();
      });
      return () => { loadSequence.current++; subscription.remove(); };
    }, [loadBookings])
  );

  const awaitingStore = bookings.some(item => group(item.status) === 'active');
  useFocusEffect(useCallback(() => {
    if (!awaitingStore) return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void loadBookings(true);
    }, 10000);
    return () => clearInterval(timer);
  }, [awaitingStore, loadBookings]));

  function updateDecision(record: BookingRecord) {
    setBookings(previous => previous.map(item => item.id !== record.uuid ? item : {
      ...item, record, status: record.status, payment_status: paymentLabel(record),
      hasIssue: !!record.issue_reported_at && !record.issue_resolved_at,
    }));
    void loadBookings();
  }

  const handleCancelBooking = (booking: CustomerBookingItem) => {
    Alert.alert(
      'Batalkan Pesanan',
      `Yakin ingin membatalkan pesanan "${booking.service_name}"? Sesuai ketentuan, pembatalan dapat dilakukan minimal 6 jam sebelum jadwal.`,
      [
        { text: 'Tidak', style: 'cancel' },
        {
          text: 'Ya, Batalkan',
          style: 'destructive',
          onPress: async () => {
            try {
              await bookingApi.cancelBooking(booking.id);
            } catch (error) {
              Alert.alert('Pembatalan gagal', apiErrorMessage(error, 'Coba lagi nanti.'));
              return;
            }
            setBookings((prev) =>
              prev.map((b) => (b.id === booking.id ? { ...b, record: { ...b.record, status: 'cancelled' }, status: 'cancelled', payment_url: undefined, payment_status: 'Pesanan dibatalkan' } : b))
            );
            void loadBookings();
            Toast.show({
              type: 'success',
              text1: 'Pesanan Dibatalkan',
              text2: 'Pesanan Anda telah berhasil dibatalkan.',
            });
          },
        },
      ]
    );
  };


  const visible = bookings.filter(item => group(item.status) === activeFilter);
  const awaitingReceipt = visible.filter(item => item.status === 'awaiting_completion_confirmation' && !item.hasIssue).length;

  function openDetail(item: CustomerBookingItem) {
    if ((item.status === 'pending' && !item.record.payment?.fund_status) || item.status === 'cancelled') {
      setSelectedBookingForDetail(item);
    } else {
      navigation.navigate('BookingDetail', { id: item.id });
    }
  }

  function renderCard({ item }: { item: CustomerBookingItem }) {
    const record = item.record;
    const escrow = record.payment?.fund_status;
    const unpaid = item.status === 'pending' && record.payment?.status !== 'paid';
    const steps = ['Dibayar', 'Diproses', fulfillmentLabel(record), 'Diterima'];
    const stage = item.status === 'completed' ? 3 : item.status === 'awaiting_completion_confirmation' ? 2 : item.status === 'confirmed' ? 1 : 0;
    const paymentUrl = item.whatsapp_url || item.payment_url;
    return <View style={styles.card}>
      <View style={styles.row}>
        {item.vendor_avatar ? <Image source={{ uri: item.vendor_avatar }} style={styles.avatar} /> :
          <View style={styles.avatar}><Ionicons name="storefront-outline" size={23} color="#805339" /></View>}
        <View style={styles.grow}>
          <Text style={styles.name}>{item.vendor_name}</Text>
          <Text style={styles.muted}>{item.order_code}</Text>
        </View>
        <Text style={styles.badge}>{customerOrderStatus(record)}</Text>
      </View>
      <Text style={styles.name}>{item.service_name}</Text>
      <View style={styles.summary}>
        <Text style={styles.muted}>{[item.schedule_date, item.schedule_time].filter(Boolean).join(' · ')}</Text>
        <Text style={styles.price}>Rp{item.price.toLocaleString('id-ID')}</Text>
      </View>
      {escrow && item.status !== 'cancelled' && <View style={styles.timeline}>
        {steps.map((step, index) => <View key={step} style={styles.step}>
          <View style={[styles.track, index <= stage && styles.filled]} />
          <Text style={[styles.stepText, index <= stage && styles.reached]}>{step}</Text>
        </View>)}
      </View>}
      <Text style={styles.muted}>{escrow ? 'Dana demo · ' + fundStatusLabel[escrow] : item.payment_status}</Text>
      {item.hasIssue && <Text style={styles.name}>Kendala dilaporkan</Text>}
      {!!record.completion_issue && <Text style={styles.muted}>{record.completion_issue}</Text>}
      <ReceiptDecision booking={record} onUpdated={updateDecision} />
      <View style={styles.buttons}>
        <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={() => openDetail(item)}>
          <Text style={styles.action}>Lihat rincian</Text>
        </TouchableOpacity>
        {unpaid && <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={() => handleCancelBooking(item)}>
          <Text style={styles.action}>Batalkan</Text>
        </TouchableOpacity>}
        {unpaid && paymentUrl && <TouchableOpacity accessibilityRole="button" style={[styles.button, styles.filled]} onPress={() => {
          paymentInProgress.current = item.id;
          Linking.openURL(paymentUrl).catch(() => {
            paymentInProgress.current = undefined;
            Alert.alert('Tautan pembayaran gagal dibuka');
          });
        }}><Text style={styles.white}>{item.whatsapp_url ? 'WhatsApp' : 'Bayar'}</Text></TouchableOpacity>}
      </View>
    </View>;
  }

  return <SafeAreaView style={styles.screen}>
    <StatusBar barStyle="dark-content" />
    <FlatList data={visible} keyExtractor={item => item.id} renderItem={renderCard}
      contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadBookings(false, true)} />}
      ListHeaderComponent={<View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Pesanan Saya</Text>
        <Text style={styles.muted}>Pantau pembayaran dan kesiapan pesananmu.</Text>
        <View style={styles.tabs}>
          {(Object.keys(filters) as Filter[]).map(key => {
            const selected = key === activeFilter;
            const count = bookings.filter(item => group(item.status) === key).length;
            return <TouchableOpacity key={key} accessibilityRole="tab" accessibilityState={{ selected }}
              style={[styles.tab, selected && styles.selected]} onPress={() => setActiveFilter(key)}>
              <Text style={[styles.tabText, selected && styles.reached]}>{filters[key]}{count ? ' · ' + count : ''}</Text>
            </TouchableOpacity>;
          })}
        </View>
        {activeFilter === 'active' && visible.length > 0 && <View style={styles.banner}>
          <Ionicons name={awaitingReceipt ? 'cube-outline' : 'receipt-outline'} color="white" size={28} />
          <View style={styles.grow}>
            <Text style={styles.bannerTitle}>{awaitingReceipt ? awaitingReceipt + ' pesanan menunggu konfirmasi' : visible.length + ' pesanan berlangsung'}</Text>
            <Text style={styles.white}>{awaitingReceipt ? 'Konfirmasi setelah pesanan kamu terima.' : 'Lihat perkembangan tiap pesanan di bawah.'}</Text>
          </View>
        </View>}
        {!!loadError && <TouchableOpacity accessibilityRole="button" onPress={() => void loadBookings()} style={styles.button}>
          <Text style={styles.action}>{loadError} Coba lagi</Text>
        </TouchableOpacity>}
      </View>}
      ListEmptyComponent={isLoading ? <CapybaraLoader label="Memuat pesanan..." /> : loadError ? undefined :
        <View style={styles.empty}><Ionicons name="receipt-outline" size={36} color="#526069" />
          <Text style={styles.name}>Belum ada pesanan {activeFilter === 'active' ? 'berlangsung' : filters[activeFilter].toLowerCase()}</Text>
        </View>} />
    <OrderDetailsModal visible={!!selectedBookingForDetail} booking={selectedBookingForDetail} onClose={() => setSelectedBookingForDetail(null)} />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: 16, paddingBottom: 128 },
  header: { gap: 8, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', color: '#121C2A' },
  muted: { color: '#526069', fontSize: 13, lineHeight: 19 },
  tabs: { flexDirection: 'row', marginTop: 8, padding: 4, backgroundColor: '#E3EBF7', borderRadius: 14 },
  tab: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 },
  selected: { backgroundColor: 'white', borderRadius: 10 },
  tabText: { fontSize: 12, textAlign: 'center', fontWeight: '600', color: '#465463' },
  banner: { marginTop: 6, borderRadius: 16, padding: 16, backgroundColor: '#A04100', flexDirection: 'row', alignItems: 'center', gap: 12 },
  bannerTitle: { color: 'white', fontWeight: '700', fontSize: 16, marginBottom: 4 },
  white: { color: 'white', fontSize: 13 },
  card: { backgroundColor: 'white', padding: 16, gap: 10, borderRadius: 18, borderWidth: 1, borderColor: '#E0E6EF', marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 46, height: 46, borderRadius: 12, backgroundColor: '#F8EADB', alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  name: { color: '#121C2A', fontWeight: '700', fontSize: 16 },
  badge: { maxWidth: '38%', alignSelf: 'flex-start', overflow: 'hidden', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4, color: '#773300', backgroundColor: '#FFE8D6', fontWeight: '600', fontSize: 12 },
  summary: { backgroundColor: '#EFF4FC', padding: 12, gap: 6, borderRadius: 10, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  price: { fontWeight: '700', color: '#121C2A' },
  timeline: { flexDirection: 'row', gap: 5, marginVertical: 4 },
  step: { flex: 1, gap: 5 },
  track: { height: 4, borderRadius: 2, backgroundColor: '#D8E0EC' },
  filled: { backgroundColor: '#A04100' },
  stepText: { fontSize: 11, color: '#526069' },
  reached: { color: '#903900', fontWeight: '700' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { flexGrow: 1, borderRadius: 10, minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#EFF4FC' },
  action: { color: '#293647', fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: 50, gap: 12 },
});

import React, { useCallback, useRef, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiErrorMessage } from '../../../../api/apiErrorMessage';
import { bookingApi } from '../../../../api/bookingApi';
import { chatApi } from '../../../../api/chatApi';
import { paymentApi } from '../../../../api/paymentApi';
import { API_BASE_URL } from '../../../../constants/config';
import { colors, radius, typography } from '../../../../constants/theme';
import { CapybaraLoader } from '../../../../components/CapybaraLoader/CapybaraLoader';
import type { CustomerStackParamList } from '../../../../navigation/types';
import { bookingLabel, customerOrderStatus, fulfillmentLabel, fundStatusLabel, paymentLabel, type BookingRecord } from '../../../../types/bookingRecord';

type Props = NativeStackScreenProps<CustomerStackParamList, 'BookingDetail'>;

export default function BookingDetailScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const [booking, setBooking] = useState<BookingRecord>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<'issue' | 'review'>();
  const [reason, setReason] = useState('');
  const [rating, setRating] = useState(0);
  const [qrisError, setQrisError] = useState(false);
  const busy = useRef(false);
  const mutationVersion = useRef(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let loaded = false;

    async function refresh() {
      try {
        if (busy.current) {
          timer = setTimeout(refresh, 5000);
          return;
        }
        const version = mutationVersion.current;
        const { data } = await bookingApi.getMyBooking(id);
        if (!active) return;
        if (version !== mutationVersion.current) {
          timer = setTimeout(refresh, 5000);
          return;
        }
        setBooking(data.data);
        setFailed(false);
        loaded = true;
        if (data.data.status === 'cancelled' ||
            (data.data.status === 'completed' && data.data.payment?.fund_status !== 'processing' &&
             !data.data.payment?.payout_waiting_for_destination)) {
          return;
        }
      } catch {
        if (active && !loaded) setFailed(true);
      }
      if (active) timer = setTimeout(refresh, 5000);
    }

    setFailed(false);
    void refresh();
    return () => { active = false; clearTimeout(timer); };
  }, [id, attempt]));

  const run = async (action: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    mutationVersion.current += 1;
    setSaving(true);
    try { await action(); }
    catch (error) { Alert.alert('Aksi gagal', apiErrorMessage(error, 'Coba lagi.')); }
    finally { busy.current = false; setSaving(false); }
  };

  if (failed) return <Text style={styles.content} onPress={() => setAttempt(value => value + 1)}>Pesanan gagal dimuat. Coba lagi.</Text>;
  if (booking?.uuid !== id) return <SafeAreaView style={styles.screen}><CapybaraLoader fullScreen label="Memuat detail pesanan..." /></SafeAreaView>;
  const { tenant } = booking.service ?? {};
  const waiting = booking.status === 'awaiting_completion_confirmation';
  const fundStatus = booking.payment?.fund_status;
  const openIssue = !!booking.issue_reported_at && !booking.issue_resolved_at;
  const formatTime = (value: string) => new Date(value).toLocaleString('id-ID');
  const openForm = (type: typeof form) => { setReason(''); setRating(0); setForm(type); };
  const amount = Number(booking.total_amount ?? booking.service?.price ?? 0);

  const pickAndUploadProof = () => void run(async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (picked.canceled || !picked.assets[0]) return;
    const asset = picked.assets[0];
    const formData = new FormData();
    formData.append('payment_proof', {
      uri: asset.uri,
      name: asset.fileName ?? `proof-${Date.now()}.jpg`,
      type: asset.mimeType ?? 'image/jpeg',
    } as unknown as Blob);
    await paymentApi.uploadPaymentProof(id, formData);
    Alert.alert('Berhasil', 'Bukti pembayaran berhasil diunggah. Menunggu verifikasi Admin JogjaHub.');
    setAttempt(value => value + 1);
  });

  return (
    <SafeAreaView style={styles.screen} edges={['bottom', 'left', 'right']}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={styles.title}>{booking.service?.name ?? 'Layanan'}</Text>
        <Text>{[bookingLabel(booking), tenant?.business_name].filter(Boolean).join(' · ')}</Text>
        <Text style={styles.heading}>{customerOrderStatus(booking)}</Text>
        <Text>{paymentLabel(booking)}</Text>
        {fundStatus && <Text>Dana demo · {fundStatusLabel[fundStatus]}</Text>}
        <Text>Rp {Number(booking.total_amount ?? booking.service?.price ?? 0).toLocaleString('id-ID')}</Text>
        {!!booking.check_in_date && <Text>Check-in {booking.check_in_date} · Check-out {booking.check_out_date}</Text>}
        {!!booking.slot && <Text>Jadwal {booking.slot.slot_date.slice(0, 10)} · {booking.slot.start_time.slice(0, 5)} WIB</Text>}
        {!!booking.fulfilled_at && <Text>{fulfillmentLabel(booking)} pada {formatTime(booking.fulfilled_at)}</Text>}
        {!!booking.completed_at && <Text>Pesanan diterima pada {formatTime(booking.completed_at)}</Text>}
        {!!booking.issue_reported_at && <View style={styles.issue}>
          <Text style={styles.heading}>{fundStatus ? (openIssue ? 'Menunggu penanganan admin' : 'Kendala diselesaikan') : (waiting ? 'Kendala dilaporkan' : 'Riwayat kendala')}</Text>
          <Text>{formatTime(booking.issue_reported_at)}</Text>
          <Text>{booking.completion_issue}</Text>
          {!!booking.issue_resolution && <Text>{booking.issue_resolution}</Text>}
        </View>}
        {booking.status === 'pending' && booking.payment?.status === 'pending' && (
          <View style={styles.paymentCard}>
            <Text style={styles.heading}>Pembayaran QRIS JogjaHub</Text>
            <Text style={styles.hint}>
              Bayar tepat Rp {amount.toLocaleString('id-ID')} untuk pesanan {bookingLabel(booking)}. Dana ditahan di escrow dan dicairkan ke tenant setelah pesanan selesai.
            </Text>
            {qrisError ? (
              <Text style={styles.hint}>Gambar QRIS belum tersedia di server backend.</Text>
            ) : (
              <Image
                source={{ uri: `${API_BASE_URL}/payment/qris` }}
                style={styles.qrisImage}
                resizeMode="contain"
                onError={() => setQrisError(true)}
              />
            )}
            {!!booking.payment.payment_proof_url && (
              <Text style={styles.hint}>Bukti pembayaran sudah diunggah. Menunggu verifikasi Admin JogjaHub.</Text>
            )}
            <Action
              label={saving ? 'Mengunggah…' : booking.payment.payment_proof_url ? 'Ganti Bukti Pembayaran' : 'Upload Bukti Pembayaran'}
              disabled={saving}
              onPress={pickAndUploadProof}
            />
          </View>
        )}
        {booking.status === 'confirmed' && <Text style={styles.hint}>
          {'Tenant sedang memproses pesananmu.'}
        </Text>}
        {waiting && !(fundStatus && openIssue) && (
          <Action label="Pesanan diterima" disabled={saving} onPress={() => Alert.alert(
            'Pesanan diterima',
            fundStatus ? 'Konfirmasi penerimaan agar pencairan dana demo ke toko dapat diproses.' : 'Pastikan pesanan sudah diterima sesuai permintaan.',
            [
              { text: 'Batal', style: 'cancel' },
              { text: 'Konfirmasi', onPress: () => void run(async () => {
                const { data } = await bookingApi.confirmCompletion(id);
                setBooking(data.data);
                setForm(undefined);
              }) },
            ],
          )} />
        )}
        {(waiting || (fundStatus && booking.status === 'confirmed')) && !booking.issue_reported_at &&
          <Action label={waiting ? "Tolak penerimaan" : "Laporkan kendala"} secondary disabled={saving} onPress={() => openForm('issue')} />}
        {waiting && !fundStatus && !!booking.issue_reported_at && !!tenant?.uuid &&
          <Action label="Chat toko" disabled={saving} onPress={() => void run(async () => {
            const { data } = await chatApi.start(tenant.uuid!);
            navigation.navigate('CustomerChatRoom', { id: data.data.id, name: tenant.business_name });
          })} />}
        {fundStatus && (openIssue || fundStatus === 'processing' || booking.payment?.payout_waiting_for_destination) &&
          <Action label="Perbarui status" disabled={saving} onPress={() => setAttempt(value => value + 1)} />}
        {booking.status === 'completed' && !booking.review && <Action label="Beri ulasan" disabled={saving} onPress={() => openForm('review')} />}
        {form && <View style={styles.form}>
          <Text style={styles.heading}>{form === 'issue' ? 'Jelaskan kendala' : 'Beri ulasan'}</Text>
          {form === 'issue' && fundStatus && <Text style={styles.hint}>Dana tetap ditahan selama admin menangani kendala.</Text>}
          {form === 'review' && <View style={styles.ratings}>
            {[1, 2, 3, 4, 5].map(value => <TouchableOpacity key={value} accessibilityRole="button"
              accessibilityLabel={value + ' bintang'} accessibilityState={{ selected: rating === value }}
              style={[styles.rating, rating === value && styles.selected]} disabled={saving} onPress={() => setRating(value)}>
              <Text>{value}</Text>
            </TouchableOpacity>)}
          </View>}
          <TextInput style={styles.input} accessibilityLabel={form === 'issue' ? 'Alasan kendala' : 'Komentar ulasan'}
            maxLength={1000} editable={!saving} multiline value={reason} onChangeText={setReason} />
          <Action label={saving ? 'Mengirim…' : form === 'issue' ? 'Kirim kendala' : 'Kirim ulasan'} disabled={saving || (form === 'issue' ? !reason.trim() : !rating)}
            onPress={() => void run(async () => {
              if (form === 'issue') {
                const { data } = await bookingApi.reportCompletionIssue(id, reason.trim());
                setBooking(data.data);
              } else {
                await bookingApi.submitReview(id, { rating, comment: reason.trim() || undefined });
                setBooking(previous => previous && { ...previous, review: { rating, comment: reason.trim() } });
              }
              setForm(undefined);
            })} />
          <Action label="Batal" disabled={saving} onPress={() => setForm(undefined)} />
        </View>}
      </ScrollView>
    </SafeAreaView>
  );
}

function Action({ label, disabled, onPress, secondary }: { label: string; disabled: boolean; onPress: () => void; secondary?: boolean }) {
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} style={[styles.action, secondary && styles.secondaryAction, disabled && styles.disabled]} onPress={onPress}>
    <Text style={styles.actionLabel}>{label}</Text>
  </TouchableOpacity>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: 20, gap: 12 },
  title: { ...typography.headlineLg, color: colors.navy },
  heading: { ...typography.titleMd, color: colors.navy },
  issue: { padding: 12, gap: 4, borderRadius: radius.md, backgroundColor: colors.errorContainer },
  paymentCard: { padding: 14, gap: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.outline, backgroundColor: colors.surfaceContainerLowest },
  qrisImage: { width: '100%', height: 280, backgroundColor: '#FFFFFF', borderRadius: radius.md },
  form: { gap: 10, padding: 12, backgroundColor: colors.surfaceContainerLowest, borderRadius: radius.md },
  ratings: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rating: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.outline, borderRadius: radius.md },
  selected: { backgroundColor: colors.primaryFixed },
  input: { minHeight: 80, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.outline, color: colors.onSurface },
  action: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: radius.full, backgroundColor: colors.primaryContainer },
  secondaryAction: { backgroundColor: colors.surfaceContainerLowest, borderWidth: 1, borderColor: colors.outline },
  hint: { ...typography.bodyMd, color: colors.onSurfaceVariant },
  actionLabel: { ...typography.labelLg, color: colors.onPrimaryFixed },
  disabled: { opacity: 0.5 },
});

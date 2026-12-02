import React, { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { bookingApi } from '../../../../api/bookingApi';
import { apiErrorMessage } from '../../../../api/apiErrorMessage';
import { colors, radius, typography } from '../../../../constants/theme';
import type { BookingRecord } from '../../../../types/bookingRecord';

type Props = {
  booking: BookingRecord;
  onUpdated: (booking: BookingRecord) => void;
};

export default function ReceiptDecision({ booking, onUpdated }: Props) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const demo = !!booking.payment?.fund_status;
  const openIssue = !!booking.issue_reported_at && !booking.issue_resolved_at;
  if (booking.status !== 'awaiting_completion_confirmation' || (demo && openIssue)) return null;

  async function submit(decision: 'accept' | 'reject') {
    if (busy.current || (decision === 'reject' && !reason.trim())) return;
    busy.current = true;
    setSaving(true);
    try {
      const { data } = decision === 'accept'
        ? await bookingApi.confirmCompletion(booking.uuid)
        : await bookingApi.reportCompletionIssue(booking.uuid, reason.trim());
      onUpdated(data.data);
      setRejecting(false);
      setReason('');
    } catch (error) {
      Alert.alert('Konfirmasi gagal', apiErrorMessage(error, 'Coba lagi.'));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  const button = (label: string, action: () => void, primary = false, disabled = saving) => (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
      style={[styles.button, primary && styles.primary, disabled && styles.disabled]} onPress={action}>
      <Text style={[styles.label, primary && styles.white]}>{label}</Text>
    </TouchableOpacity>
  );
  return <View style={styles.actions}>
    {rejecting && !booking.issue_reported_at ? <>
      <Text style={styles.label}>Alasan penolakan</Text>
      <TextInput accessibilityLabel="Alasan penolakan" placeholder="Apa yang belum sesuai dengan pesanan Anda?"
        multiline maxLength={1000} editable={!saving} value={reason} onChangeText={setReason} style={styles.input} />
      {demo && <Text>Dana demo tetap ditahan selama admin memeriksa laporan Anda.</Text>}
      {button('Kirim penolakan', () => void submit('reject'), true, saving || !reason.trim())}
      {button('Batal', () => setRejecting(false))}
    </> : <>
      {button('Pesanan diterima', () => Alert.alert('Terima pesanan ini?',
        demo ? 'Konfirmasi untuk memproses pencairan dana demo ke toko.' : 'Pastikan pesanan sudah Anda terima.',
        [{ text: 'Batal', style: 'cancel' }, { text: 'Ya, terima', onPress: () => void submit('accept') }]), true)}
      {!booking.issue_reported_at && button('Tolak penerimaan', () => setRejecting(true))}
    </>}
  </View>;
}

const styles = StyleSheet.create({
  actions: { gap: 8, paddingVertical: 8 },
  button: { minHeight: 46, justifyContent: 'center', alignItems: 'center', padding: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary },
  primary: { backgroundColor: colors.primary },
  label: { ...typography.labelLg, color: colors.primary },
  white: { color: '#fff' },
  disabled: { opacity: 0.5 },
  input: { minHeight: 80, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.outline, textAlignVertical: 'top', color: colors.onSurface },
});

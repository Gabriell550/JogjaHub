import React, { useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, radius, typography } from '../../../../constants/theme';
import type { CustomerStackParamList } from '../../../../navigation/types';

type Props = NativeStackScreenProps<CustomerStackParamList, 'PaymentSuccess'>;

export default function PaymentSuccessScreen({ navigation, route }: Props) {
  const { orderCode, serviceName, vendorName, amount, demo } = route.params;
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active || reduced) return;
      scale.setValue(0.8);
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 5 }).start();
    }).catch(() => {});
    return () => { active = false; scale.stopAnimation(); };
  }, [scale]);
  const openTab = (screen: 'Home' | 'MyBookings') => navigation.navigate('CustomerTabs', { screen });

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.receipt}>
        <Animated.View style={[styles.halo, { transform: [{ scale }] }]}><View style={styles.circle}>
          <Ionicons name="checkmark" size={64} color="#fff" aria-hidden />
        </View></Animated.View>
        <Text accessibilityRole="header" style={styles.title}>Pembayaran Berhasil!</Text>
        <Text style={styles.subtitle}>{demo ? 'Pembayaran demo untuk pesanan ini berhasil disimulasikan.' : 'Pembayaran untuk pesanan ini sudah diterima.'}</Text>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View><Text style={styles.label}>ID Pesanan</Text><Text style={styles.heading}>#{orderCode}</Text></View>
            <Text style={styles.badge}>Dibayar</Text>
          </View>
          <View style={styles.serviceRow}>
            <Ionicons name="bag-check-outline" size={26} color={colors.primary} aria-hidden />
            <View style={styles.details}><Text style={styles.heading}>{serviceName}</Text>
              {!!vendorName && <Text style={styles.label}>{vendorName}</Text>}
              {amount != null && <Text style={styles.label}>Rp {Number(amount).toLocaleString('id-ID')}</Text>}
            </View>
          </View>
        </View>
        <Pressable accessibilityRole="button" style={styles.primary} onPress={() => openTab('MyBookings')}>
          <Text style={styles.primaryText}>Lihat Pesanan Saya</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.secondary} onPress={() => openTab('Home')}>
          <Text style={styles.secondaryText}>Kembali ke Beranda</Text>
        </Pressable>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 22 },
  receipt: { width: '100%', maxWidth: 440, gap: 12 },
  halo: { alignSelf: 'center', padding: 14, borderRadius: 80, backgroundColor: colors.primaryFixed, marginBottom: 8 },
  circle: { width: 106, height: 106, alignItems: 'center', justifyContent: 'center', borderRadius: 53, backgroundColor: colors.primaryContainer },
  title: { ...typography.headlineLg, color: colors.primary, textAlign: 'center' },
  subtitle: { ...typography.bodyMd, color: colors.onSurfaceVariant, textAlign: 'center' },
  card: { padding: 18, gap: 16, borderRadius: radius.lg, backgroundColor: colors.surfaceContainerLowest, marginVertical: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, paddingBottom: 14, borderBottomWidth: 1, borderColor: colors.outlineVariant },
  badge: { ...typography.labelSm, paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.full, color: colors.onPrimaryFixed, backgroundColor: colors.primaryFixed },
  serviceRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  details: { flex: 1, gap: 3 },
  heading: { ...typography.titleMd, color: colors.onSurface },
  label: { ...typography.bodySm, color: colors.onSurfaceVariant },
  primary: { minHeight: 52, padding: 12, justifyContent: 'center', alignItems: 'center', borderRadius: radius.md, backgroundColor: colors.primary },
  secondary: { minHeight: 52, padding: 12, justifyContent: 'center', alignItems: 'center', borderRadius: radius.md, backgroundColor: colors.primaryFixed },
  primaryText: { ...typography.labelLg, color: '#fff' },
  secondaryText: { ...typography.labelLg, color: colors.onPrimaryFixed },
});

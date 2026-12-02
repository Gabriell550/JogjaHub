import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { chatApi, type ChatRole, type Conversation } from '../../../api/chatApi';
import { colors, radius, typography } from '../../../constants/theme';

const canvas = '#F6F7FC';
const orange = '#FF6B00';

export default function ChatInbox({ role, open, onUnread, onNotifications }: {
  role: ChatRole; open: (id: number, name: string) => void; onUnread?: (count?: number) => void; onNotifications?: () => void;
}) {
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const unread = items.reduce((total, item) => total + (item.unread_count ?? 0), 0);
  const filtered = useMemo(() => items.filter(item => {
    const name = role === 'tenant' ? item.customer.name : item.tenant.name;
    return (!unreadOnly || item.unread_count > 0) && (name + ' ' + (item.latest_message?.body ?? '')).toLowerCase().includes(query.trim().toLowerCase());
  }), [items, query, role, unreadOnly]);
  const retry = () => setAttempt(value => value + 1);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setError(false);
    chatApi.list(role).then(({ data }) => {
      if (active) {
        setItems(data.data);
        onUnread?.(data.data.reduce((total, item) => total + (item.unread_count ?? 0), 0));
      }
    }).catch(() => {
      if (active) { setError(true); onUnread?.(); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [role, attempt, onUnread]));

  return <SafeAreaView edges={['top']} style={styles.screen}>
    <View style={styles.topBar}>
      <View style={styles.brand}><View style={styles.logo}><Text style={styles.logoText}>JH</Text></View><Text style={styles.brandName}>JogjaHub</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Lokasi Jogja" style={styles.location}><Ionicons name="location-outline" size={20} color={orange} /><Text style={styles.locationText}>Jogja</Text><Ionicons name="chevron-down" size={16} color={colors.onSurface} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Notifikasi" onPress={onNotifications} style={styles.topIcon}><Ionicons name="notifications-outline" size={25} color={colors.onSurface} /></Pressable>
    </View>
    <FlatList data={filtered} keyExtractor={item => String(item.id)} refreshing={loading} onRefresh={retry}
      contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
      ListHeaderComponent={<>
        <View style={styles.searchRow}><View style={styles.search}><Ionicons name="search-outline" size={21} color={colors.onSurfaceVariant} /><TextInput value={query} onChangeText={setQuery} placeholder="Cari pesan atau nama vendor..." placeholderTextColor="#66717D" accessibilityLabel="Cari pesan atau nama vendor" style={styles.input} /></View><Pressable accessibilityRole="button" accessibilityLabel={unreadOnly ? 'Tampilkan semua chat' : 'Filter belum dibaca'} onPress={() => setUnreadOnly(value => !value)} style={[styles.filterButton, unreadOnly && styles.filterActive]}><Ionicons name="options-outline" size={23} color={unreadOnly ? 'white' : colors.onSurface} />{unread > 0 && <View style={styles.filterDot} />}</Pressable></View>
        <View style={styles.filters}><Pressable accessibilityRole="button" onPress={() => setUnreadOnly(false)} style={[styles.chip, !unreadOnly && styles.chipSelected]}><Text style={[styles.chipText, !unreadOnly && styles.chipTextSelected]}>Semua Chat</Text></Pressable><Pressable accessibilityRole="button" onPress={() => setUnreadOnly(value => !value)} style={[styles.chip, unreadOnly && styles.chipSelected]}><Text style={[styles.chipText, unreadOnly && styles.chipTextSelected]}>Belum Dibaca</Text>{unread > 0 && <Text style={[styles.count, unreadOnly && styles.countSelected]}>{unread}</Text>}</Pressable></View>
        <Text style={styles.sectionTitle}>PERCAKAPAN TERKINI</Text>
        {error && <Pressable onPress={retry}><Text style={styles.error}>Percakapan gagal dimuat. Coba lagi.</Text></Pressable>}
      </>}
      ListEmptyComponent={!loading && !error ? <Text style={styles.empty}>{query || unreadOnly ? 'Tidak ada percakapan yang cocok.' : 'Belum ada percakapan.'}</Text> : loading ? <ActivityIndicator color={orange} style={{ marginTop: 20 }} /> : null}
      renderItem={({ item }) => {
        const participant = role === 'tenant' ? item.customer : item.tenant;
        return <Pressable accessibilityRole="button" onPress={() => open(item.id, participant.name)} style={styles.conversation}>
          {participant.avatar_url ? <Image source={{ uri: participant.avatar_url }} style={styles.avatar} /> : <View style={styles.avatarFallback}><Ionicons name="person" size={26} color="#496477" /></View>}
          <View style={styles.conversationBody}><View style={styles.titleLine}><Text numberOfLines={1} style={styles.name}>{participant.name}</Text>{item.unread_count > 0 && <View style={styles.unreadBadge}><Text style={styles.unreadText}>{item.unread_count}</Text></View>}</View><Text numberOfLines={1} style={styles.preview}>{item.latest_message?.body ?? 'Belum ada pesan'}</Text></View>
        </Pressable>;
      }} />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: canvas },
  topBar: { height: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FBFCFF' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 }, logo: { width: 27, height: 27, borderRadius: 8, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' }, logoText: { color: 'white', fontSize: 12, fontWeight: '700' }, brandName: { ...typography.titleMd, color: colors.navy },
  location: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 13, paddingVertical: 9, borderRadius: radius.full, backgroundColor: '#EFF3FF' }, locationText: { ...typography.labelLg, color: colors.onSurface }, topIcon: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 10, paddingBottom: 24 }, searchRow: { flexDirection: 'row', gap: 10 }, search: { flex: 1, minHeight: 50, borderRadius: radius.full, backgroundColor: 'white', paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', gap: 12 }, input: { flex: 1, ...typography.bodyMd, color: colors.onSurface }, filterButton: { width: 50, height: 50, borderRadius: radius.full, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, filterActive: { backgroundColor: colors.navy }, filterDot: { position: 'absolute', right: 11, top: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: orange },
  filters: { flexDirection: 'row', gap: 8, marginTop: 2 }, chip: { minHeight: 38, paddingHorizontal: 14, borderRadius: radius.full, backgroundColor: 'white', flexDirection: 'row', alignItems: 'center', gap: 8 }, chipSelected: { backgroundColor: orange }, chipText: { ...typography.labelMd, color: colors.onSurfaceVariant }, chipTextSelected: { color: 'white' }, count: { ...typography.labelMd, color: 'white', backgroundColor: orange, minWidth: 21, textAlign: 'center', overflow: 'hidden', borderRadius: radius.full, paddingHorizontal: 5 }, countSelected: { color: orange, backgroundColor: 'white' },
  sectionTitle: { ...typography.labelLg, color: '#56656E', marginTop: 8, marginBottom: 2 }, conversation: { backgroundColor: 'white', borderRadius: 16, minHeight: 88, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 13 }, avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#E5ECF5' }, avatarFallback: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#DCE8F1', alignItems: 'center', justifyContent: 'center' }, conversationBody: { flex: 1, gap: 6 }, titleLine: { flexDirection: 'row', alignItems: 'center', gap: 8 }, name: { ...typography.headlineSm, color: colors.navy, flex: 1 }, preview: { ...typography.bodySm, color: colors.onSurfaceVariant }, unreadBadge: { minWidth: 23, height: 23, paddingHorizontal: 6, borderRadius: 14, backgroundColor: orange, alignItems: 'center', justifyContent: 'center' }, unreadText: { ...typography.labelMd, color: 'white' }, empty: { ...typography.bodyMd, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 25 }, error: { ...typography.bodyMd, color: colors.primary, paddingVertical: 10 },
});

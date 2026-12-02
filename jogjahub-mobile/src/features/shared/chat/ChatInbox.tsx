import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { chatApi, type ChatRole, type Conversation } from '../../../api/chatApi';
import { CapybaraLoader } from '../../../components/CapybaraLoader/CapybaraLoader';

const canvas = '#F6F7FC';
const orange = '#FF6B00';

export default function ChatInbox({ role, open, onUnread, onNotifications }: {
  role: ChatRole; open: (id: number, name: string) => void; onUnread?: (count?: number) => void; onNotifications?: () => void;
}) {
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const retry = () => {
    setRefreshing(true);
    setAttempt(value => value + 1);
  };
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
      if (active) {
        setError(true);
        onUnread?.();
      }
    }).finally(() => {
      if (active) {
        setLoading(false);
        setRefreshing(false);
      }
    });
    return () => { active = false; };
  }, [role, attempt, onUnread]));

  return <FlatList data={items} keyExtractor={item => String(item.id)} refreshing={refreshing} onRefresh={retry}
    contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
    ListHeaderComponent={error ? <Text onPress={retry}>Percakapan gagal dimuat. Coba lagi.</Text> : undefined}
    ListEmptyComponent={loading ? <CapybaraLoader fullScreen label="Memuat percakapan..." /> : !error ? <Text>Belum ada percakapan.</Text> : undefined}
    renderItem={({ item }) => {
      const name = role === 'tenant' ? item.customer.name : item.tenant.name;
      return <TouchableOpacity accessibilityRole="button" style={{ padding: 14, backgroundColor: 'white' }} onPress={() => open(item.id, name)}>
        <Text style={{ fontWeight: '600' }}>{name}{item.unread_count > 0 ? ' (' + item.unread_count + ')' : ''}</Text>
        <Text numberOfLines={1}>{item.latest_message?.body ?? 'Belum ada pesan'}</Text>
      </TouchableOpacity>;
    }} />;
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

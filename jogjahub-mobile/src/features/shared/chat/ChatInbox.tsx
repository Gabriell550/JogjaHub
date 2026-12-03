import React, { useCallback, useState } from 'react';
import { AppState, FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { chatApi, type ChatRole, type Conversation } from '../../../api/chatApi';
import { CapybaraLoader } from '../../../components/CapybaraLoader/CapybaraLoader';


export default function ChatInbox({ role, open, onUnread }: {
  role: ChatRole; open: (id: number, name: string) => void; onUnread?: (count?: number) => void;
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
    let fetching = false;
    async function refresh() {
      if (fetching) return;
      fetching = true;
      try {
        const { data } = await chatApi.list(role);
        if (!active) return;
        setItems(data.data);
        setError(false);
        onUnread?.(data.data.reduce((total, item) => total + (item.unread_count ?? 0), 0));
      } catch {
        if (!active) return;
        setError(true);
      } finally {
        fetching = false;
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }
    void refresh();
    const timer = setInterval(() => { if (AppState.currentState === 'active') void refresh(); }, 15000);
    return () => { active = false; clearInterval(timer); };
  }, [role, attempt, onUnread]));

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const categories = role === 'customer' ? [...new Set(items.flatMap(item => item.tenant.categories ?? []))].sort() : [];
  const filters = [{ key: 'all', label: 'Semua chat' }, { key: 'unread', label: 'Belum dibaca' },
    ...categories.map(name => ({ key: 'category:' + name, label: name }))];
  const activeFilter = filters.some(option => option.key === filter) ? filter : 'all';
  const unreadOnly = activeFilter === 'unread';
  const unreadThreads = items.filter(item => item.unread_count > 0).length;
  const search = query.trim().toLocaleLowerCase('id-ID');
  const peer = (item: Conversation) => role === 'customer' ? item.tenant : item.customer;
  const visible = items.filter(item =>
    (!unreadOnly || item.unread_count > 0) &&
    (!activeFilter.startsWith('category:') || item.tenant.categories?.includes(activeFilter.slice(9))) &&
    [peer(item).name, item.latest_message?.body].some(text => text?.toLocaleLowerCase('id-ID').includes(search))
  );
  const searchLabel = role === 'customer' ? 'Cari tenant atau pesan terakhir' : 'Cari pelanggan atau pesan terakhir';

  return <View style={styles.screen}>
    <View style={styles.controls}>
      <View style={styles.search}>
        <Ionicons name="search-outline" size={21} color="#526069" />
        <TextInput accessibilityLabel={searchLabel} placeholder={searchLabel} placeholderTextColor="#586572"
          value={query} onChangeText={setQuery} returnKeyType="search" style={styles.input} />
        {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Hapus pencarian" onPress={() => setQuery('')} style={styles.clear}>
          <Ionicons name="close-circle" size={20} color="#526069" />
        </Pressable>}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} keyboardShouldPersistTaps="handled">
        {filters.map(option => <Pressable key={option.key} accessibilityRole="button"
          accessibilityState={{ selected: activeFilter === option.key }} onPress={() => setFilter(option.key)}
          style={[styles.chip, activeFilter === option.key && styles.active]}>
          <Text style={[styles.chipText, activeFilter === option.key && styles.white]}>
            {option.label}{option.key === 'unread' && unreadThreads ? ' · ' + unreadThreads : ''}
          </Text>
        </Pressable>)}
      </ScrollView>
      <Text accessibilityRole="header" style={styles.heading}>{role === 'customer' ? 'Percakapan dengan tenant' : 'Percakapan pelanggan'}</Text>
    </View>
    <FlatList data={visible} refreshing={refreshing} onRefresh={retry} keyboardShouldPersistTaps="handled"
      keyExtractor={item => String(item.id)} contentContainerStyle={styles.list}
      ListHeaderComponent={error ? <Text accessibilityRole="button" onPress={retry} style={styles.retry}>Percakapan gagal dimuat. Coba lagi.</Text> : undefined}
      ListEmptyComponent={loading ? <CapybaraLoader label="Memuat percakapan..." /> : error ? undefined :
        <View style={styles.empty}><Ionicons name="chatbubbles-outline" size={34} color="#526069" />
          <Text style={styles.meta}>{search ? 'Percakapan tidak ditemukan.' : unreadOnly ? 'Semua pesan sudah dibaca.' : 'Belum ada percakapan.'}</Text>
        </View>}
      renderItem={({ item }) => {
        const person = peer(item);
        const latest = item.latest_message;
        const sent = latest && new Date(latest.created_at);
        const time = sent && (sent.toDateString() === new Date().toDateString()
          ? sent.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
          : sent.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
        return <Pressable accessibilityRole="button" onPress={() => open(item.id, person.name)}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
          {person.avatar_url ? <Image source={{ uri: person.avatar_url }} style={styles.avatar} /> :
            <View style={styles.avatar}><Text style={styles.initial}>{person.name.trim().slice(0, 1).toUpperCase()}</Text></View>}
          <View style={styles.body}>
            <View style={styles.line}><Text numberOfLines={1} style={styles.name}>{person.name}</Text>
              {!!time && <Text style={styles.meta}>{time}</Text>}</View>
            <View style={styles.line}><Text numberOfLines={1} style={[styles.preview, item.unread_count > 0 && styles.unreadPreview]}>
              {latest?.body ?? 'Belum ada pesan'}
            </Text>
            {item.unread_count > 0 && <Text style={styles.badge}>{item.unread_count}</Text>}</View>
          </View>
        </Pressable>;
      }} />
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  controls: { paddingHorizontal: 16, paddingTop: 16, gap: 13 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: '#D8E0EC', borderRadius: 24, backgroundColor: 'white' },
  input: { flex: 1, minHeight: 48, color: '#121C2A' },
  clear: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  filters: { flexDirection: 'row', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 22, backgroundColor: '#E9EFF9' },
  active: { backgroundColor: '#A04100' },
  chipText: { color: '#384651', fontWeight: '600' },
  white: { color: 'white' },
  heading: { fontSize: 17, color: '#121C2A', fontWeight: '700', marginVertical: 3 },
  list: { padding: 16, paddingTop: 8, paddingBottom: 120, gap: 9 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'white', borderColor: '#E0E6F0', borderWidth: 1, borderRadius: 16, minHeight: 82, padding: 12 },
  pressed: { backgroundColor: '#EFF4FF' },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFE8DA' },
  initial: { color: '#823600', fontSize: 20, fontWeight: '700' },
  body: { flex: 1, gap: 5 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, color: '#121C2A', fontSize: 15, fontWeight: '700' },
  preview: { flex: 1, color: '#526069', fontSize: 13 },
  unreadPreview: { color: '#253340', fontWeight: '600' },
  badge: { minWidth: 22, textAlign: 'center', overflow: 'hidden', borderRadius: 11, color: 'white', backgroundColor: '#A04100', paddingHorizontal: 5, paddingVertical: 2, fontWeight: '700' },
  meta: { color: '#526069', fontSize: 12 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  retry: { color: '#903900', padding: 14 },
});

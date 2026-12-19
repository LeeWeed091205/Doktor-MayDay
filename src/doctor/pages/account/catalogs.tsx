import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/shared/api/client';
import { getCatalogEntry, listCatalog, type CatalogEntry, type CatalogKind } from '@/doctor/api/catalogs';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ProfileError, ProfileLoading } from '@/doctor/components/profile/profile-states';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';

const KINDS: { value: CatalogKind; label: string; empty: string }[] = [
  { value: 'medicines', label: 'Thuốc', empty: 'Danh mục thuốc chưa có mục nào.' },
  { value: 'test-types', label: 'Nghiệm pháp', empty: 'Chưa có loại nghiệm pháp nào.' },
  { value: 'wheal', label: 'Sẩn phù', empty: 'Chưa có đặc điểm sẩn phù nào.' },
];

type LoadState = { kind: 'loading' } | { kind: 'ready'; items: CatalogEntry[] } | { kind: 'error'; error: unknown };

/** "Danh mục": the medicines, provocation test types and wheal characteristics the backend keeps, read only. */
export default function CatalogsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<CatalogKind>('medicines');
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string>();
  // Rows read afresh when opened (GET by id); until then the list row is shown.
  const [fresh, setFresh] = useState<Record<string, CatalogEntry>>({});

  const load = useCallback(() => {
    let active = true;
    listCatalog(kind)
      .then((items) => active && setState({ kind: 'ready', items }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [kind]);

  useEffect(() => load(), [load]);

  function pick(next: CatalogKind) {
    setKind(next);
    setState({ kind: 'loading' });
    setQuery('');
    setOpenId(undefined);
  }

  function toggle(id: string) {
    const opening = openId !== id;
    setOpenId(opening ? id : undefined);
    const key = `${kind}:${id}`;
    if (opening && !fresh[key]) {
      getCatalogEntry(kind, id)
        .then((entry) => entry && setFresh((current) => ({ ...current, [key]: entry })))
        // The list row already holds the same facts, so a failed re-read leaves it as it is.
        .catch(() => undefined);
    }
  }

  const needle = query.trim().toLowerCase();
  const items =
    state.kind === 'ready'
      ? state.items.filter((item) => !needle || `${item.title} ${item.subtitle}`.toLowerCase().includes(needle))
      : [];

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={styles.back}>
            <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
          </Pressable>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Danh mục
          </ThemedText>
        </View>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View accessibilityRole="tablist" style={styles.chips}>
          {KINDS.map((option) => {
            const selected = option.value === kind;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => pick(option.value)}
                style={[styles.chip, selected && styles.chipOn]}>
                <ThemedText numberOfLines={1} themeColor={selected ? 'onPrimary' : 'primary'} style={styles.chipText}>
                  {option.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {state.kind === 'loading' ? <ProfileLoading /> : null}

        {state.kind === 'error' ? (
          <ProfileError
            title="Không tải được danh mục"
            status={state.error instanceof ApiError ? state.error.status : undefined}
            onRetry={() => {
              setState({ kind: 'loading' });
              load();
            }}
          />
        ) : null}

        {state.kind === 'ready' ? (
          <>
            <View style={styles.search}>
              <AntIcon name="SearchOutlined" size={16} color={Colors.inkTertiary} />
              <TextInput
                accessibilityLabel="Tìm trong danh mục"
                placeholder="Tìm theo tên"
                placeholderTextColor={Colors.inkTertiary}
                value={query}
                onChangeText={setQuery}
                style={styles.searchInput}
              />
            </View>
            {items.length === 0 ? (
              <ThemedText themeColor="inkSecondary" style={styles.empty}>
                {state.items.length === 0 ? KINDS.find((option) => option.value === kind)?.empty : 'Không có mục phù hợp.'}
              </ThemedText>
            ) : (
              <View style={styles.list}>
                {items.map((item) => {
                  const open = openId === item.id;
                  const shown = fresh[`${kind}:${item.id}`] ?? item;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: open }}
                      onPress={() => toggle(item.id)}
                      style={styles.card}>
                      <View style={styles.cardHead}>
                        <View style={styles.cardText}>
                          <ThemedText style={styles.cardTitle}>{item.title}</ThemedText>
                          {item.subtitle && !open ? (
                            <ThemedText themeColor="inkSecondary" numberOfLines={1} style={styles.cardSub}>
                              {item.subtitle}
                            </ThemedText>
                          ) : null}
                        </View>
                        <AntIcon name={open ? 'UpOutlined' : 'DownOutlined'} size={14} color={Colors.inkTertiary} />
                      </View>
                      {open ? (
                        <View style={styles.facts}>
                          {shown.facts.map((entry) => (
                            <View key={entry.label} style={styles.fact}>
                              <ThemedText themeColor="inkTertiary" style={styles.factLabel}>
                                {entry.label}
                              </ThemedText>
                              <ThemedText style={styles.factValue}>{entry.value}</ThemedText>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: { height: 56, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: FontFamily.heading, fontSize: 22, lineHeight: 30, fontWeight: 700 },
  content: { gap: 14, paddingTop: 4, paddingHorizontal: 24 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  chipOn: { backgroundColor: Colors.primary },
  chipText: { fontSize: 14, lineHeight: 22, fontWeight: 600 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  searchInput: { flex: 1, fontSize: 15, color: Colors.text, paddingVertical: 0 },
  empty: { fontSize: 15, lineHeight: 22, textAlign: 'center', paddingVertical: 24 },
  list: { gap: 10 },
  card: {
    gap: 10,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardText: { flex: 1, minWidth: 0, gap: 2 },
  cardTitle: { fontSize: 16, lineHeight: 24, fontWeight: 600 },
  cardSub: { fontSize: 13, lineHeight: 20 },
  facts: { gap: 8, paddingTop: 4, borderTopWidth: 1, borderTopColor: Colors.borderSecondary },
  fact: { gap: 2 },
  factLabel: { fontSize: 12, lineHeight: 18, fontWeight: 600 },
  factValue: { fontSize: 15, lineHeight: 22 },
});

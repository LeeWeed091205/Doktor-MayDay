import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { listTemplates, type TemplateFilter } from '@/admin/api/templates';
import { SegmentedTabs } from '@/admin/components/segmented-tabs';
import { AdminResourceView } from '@/admin/components/states';
import { AdminTemplateRow } from '@/admin/components/template-row';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { Routes } from '@/routes';

type TemplateSection = 'template' | 'rules' | 'catalog';

// "Quy tắc" opens AD-40 (phase admin-config).
const SECTION_OPTIONS: { value: TemplateSection; label: string }[] = [
  { value: 'template', label: 'Template' },
  { value: 'rules', label: 'Quy tắc' },
  { value: 'catalog', label: 'Danh mục' },
];

const FILTER_OPTIONS: { value: TemplateFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'chronic', label: 'Mạn' },
  { value: 'acute', label: 'Cấp' },
  { value: 'patient', label: 'Bệnh nhân' },
];

// ASSUMPTION [Inference]: the SPEC draws only the catalog `tinh_trang_benh` (AD-36), so there is no list of catalogs yet and
// "Danh mục" opens that one.
const FIRST_CATALOG_KEY = 'tinh_trang_benh';

/** The templates for one filter. It is mounted with `key` = the filter, so a new filter loads again from the start. */
function TemplateList({ filter }: { filter: TemplateFilter }) {
  const router = useRouter();
  const load = useCallback(() => listTemplates(filter), [filter]);
  const resource = useAdminResource(load);

  return (
    // Needs designer sign-off: AD-30 draws no empty or error state; both titles are the agent's wording.
    <AdminResourceView
      resource={resource}
      isEmpty={(data) => data.items.length === 0}
      emptyTitle="Không có template phù hợp"
      errorTitle="Không tải được danh sách">
      {(data) => (
        <View style={styles.list}>
          {data.items.map((item) => (
            <AdminTemplateRow key={item.key} item={item} onPress={() => router.push(Routes.admin.template(item.templateId))} />
          ))}
        </View>
      )}
    </AdminResourceView>
  );
}

/**
 * AD-30 "Template & Quy tắc", tab Template: the versions of every template, with a filter by kind.
 * The note under the phone in the design ("Template đã có hồ sơ không xoá cứng, chỉ ngừng dùng hoặc khoá version.") is outside
 * the phone, so it is not drawn; it is the rule of this screen: nothing here deletes a template.
 */
export default function AdminTemplatesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<TemplateFilter>('all');

  function choose(section: TemplateSection) {
    if (section === 'rules') {
      router.push(Routes.admin.rules());
    } else if (section === 'catalog') {
      router.push(Routes.admin.catalog(FIRST_CATALOG_KEY));
    }
  }

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
          Template & Quy tắc
        </ThemedText>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <SegmentedTabs options={SECTION_OPTIONS} value="template" onChange={choose} />

        <View style={styles.chips}>
          {FILTER_OPTIONS.map((option) => {
            const selected = option.value === filter;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected }}
                hitSlop={{ top: 4, bottom: 4 }}
                onPress={() => setFilter(option.value)}
                style={[styles.chip, selected && styles.chipSelected]}>
                <ThemedText
                  themeColor={selected ? 'onPrimary' : 'text'}
                  style={[styles.chipLabel, { fontWeight: selected ? 600 : 500 }]}>
                  {option.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        <TemplateList key={filter} filter={filter} />
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: 58 px high, padding 0 16 0 8, gap 6, a 12 px spacer before the title (the tab has no back arrow).
  header: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 8,
    paddingRight: 16,
  },
  title: {
    flex: 1,
    marginLeft: 12,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 600,
  },
  // Design: padding 0 24 12, gap 12.
  content: {
    gap: 12,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  // Design: min height 36, padding 0 14, radius 20, 14 px text; white with a 1 px border, or purple when chosen.
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  chipSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  chipLabel: {
    fontSize: 14,
    lineHeight: 22,
  },
  list: {
    gap: 12,
  },
});

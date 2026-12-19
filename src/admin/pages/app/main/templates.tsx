import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { useEntityEditor } from '@/admin/logic/use-entity-editor';
import { listTemplates, type TemplateFilter } from '@/admin/api/templates';
import {
  emptyTemplateValues,
  kindLabel,
  listLiveTemplates,
  saveLiveTemplate,
  TEMPLATE_FORM_FIELDS,
  type LiveTemplate,
  type LiveTemplateFilter,
} from '@/admin/api/backend/templates';
import { EntityEditorSheets } from '@/admin/components/entity-form-sheet';
import { SegmentedTabs } from '@/admin/components/segmented-tabs';
import { AdminResourceView } from '@/admin/components/states';
import { AdminTemplateRow } from '@/admin/components/template-row';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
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
 * With the backend the tab is `LiveTemplatesScreen` (task 6.9): "Quy tắc" and "Danh mục" only exist as mocks, so they go.
 */
export default function AdminTemplatesScreen() {
  return getApiBaseUrl() ? <LiveTemplatesScreen /> : <MockTemplatesScreen />;
}

function MockTemplatesScreen() {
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

// --- With the backend (tasks 6.9, 6.10) ------------------------------------------------------------------------------------------

const LIVE_FILTER_OPTIONS: { value: LiveTemplateFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'active', label: 'Đang dùng' },
  { value: 'inactive', label: 'Ngừng dùng' },
];

/** The grey line of a backend template: its kind (guessed from the code), its code and the day it last changed. */
function liveMeta(template: LiveTemplate): string {
  const parts = [kindLabel(template.kind), template.id];
  if (template.updatedLabel !== '') {
    parts.push(`sửa ${template.updatedLabel}`);
  }
  return parts.join(' · ');
}

/**
 * AD-30 with the backend: every template of `/templates/all` is one row ("Đang dùng" or "Ngừng dùng"; the backend has no
 * drafts or versions), filtered by status on the server. "+" creates a template and opens it, to add its sections.
 */
function LiveTemplatesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<LiveTemplateFilter>('all');
  const resource = useAdminResource(() => listLiveTemplates(filter));
  const { reload } = resource;
  const firstFilter = useRef(true);
  const firstFocus = useRef(true);
  const created = useRef<string | null>(null);

  // The mount already loads "Tất cả"; another filter loads again.
  useEffect(() => {
    if (firstFilter.current) {
      firstFilter.current = false;
      return;
    }
    reload();
  }, [filter, reload]);

  // Back from a template that was edited, switched off or deleted.
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  const editor = useEntityEditor({
    empty: emptyTemplateValues,
    save: async (values) => {
      created.current = (await saveLiveTemplate(values)).id;
    },
    onDone: () => {
      const id = created.current;
      created.current = null;
      if (id) {
        router.push(Routes.admin.template(id));
      }
    },
  });

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
          Template
        </ThemedText>
      </View>

      <ScrollView contentContainerStyle={[styles.content, styles.liveContent]}>
        <View style={styles.chips}>
          {LIVE_FILTER_OPTIONS.map((option) => {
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

        <AdminResourceView
          resource={resource}
          isEmpty={(items) => items.length === 0}
          emptyTitle={filter === 'all' ? 'Chưa có template nào' : 'Không có template phù hợp'}
          emptyMessage={filter === 'all' ? 'Bấm dấu + để tạo template đầu tiên.' : undefined}
          errorTitle="Không tải được danh sách">
          {(items) => (
            <View style={styles.list}>
              {items.map((template) => (
                <AdminTemplateRow
                  key={template.id}
                  item={{
                    name: template.name,
                    version: template.versionLabel,
                    status: template.active ? 'active' : 'retired',
                    meta: liveMeta(template),
                  }}
                  onPress={() => router.push(Routes.admin.template(template.id))}
                />
              ))}
            </View>
          )}
        </AdminResourceView>
      </ScrollView>

      <Pressable accessibilityRole="button" accessibilityLabel="Tạo template" onPress={() => editor.openCreate()} style={styles.fab}>
        <AntIcon name="PlusOutlined" size={24} color={Colors.onPrimary} />
      </Pressable>

      <EntityEditorSheets editor={editor} fields={TEMPLATE_FORM_FIELDS.create} createTitle="Tạo template" editTitle="Sửa template" />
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
  // Room under the last row for the "+" button.
  liveContent: {
    paddingBottom: 88,
  },
  // As the "+" of the Người dùng tab (AD-20).
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 10,
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 6,
  },
});

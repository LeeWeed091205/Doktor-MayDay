import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  deleteMedicalCatalogItem,
  listMedicalCatalog,
  NO_TREATMENT_GROUP,
  saveMedicalCatalogItem,
  TREATMENT_GROUP_OPTIONS,
  type MedicalCatalogKind,
} from '@/admin/api/backend/catalogs';
import { fold } from '@/admin/api/users';
import { CatalogValueRow } from '@/admin/components/catalog-value-row';
import { EntityEditorSheets, type EntityFormField } from '@/admin/components/entity-form-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminSearchField } from '@/admin/components/search-field';
import { SegmentedTabs } from '@/admin/components/segmented-tabs';
import { AdminEmptyState, AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { useEntityEditor } from '@/admin/logic/use-entity-editor';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';

// A11 "Danh mục y khoa" (task 5.4). Only with the backend: the menu row is hidden without it.

type TabConfig = {
  label: string;
  /** "Thuốc" in "Thêm thuốc", "Sửa thuốc", "Xoá thuốc ...?". */
  noun: string;
  searchPlaceholder: string;
  emptyTitle: string;
  fields: (editing: boolean) => EntityFormField[];
  empty: () => Record<string, string>;
};

const TABS: Record<MedicalCatalogKind, TabConfig> = {
  medicines: {
    label: 'Thuốc',
    noun: 'thuốc',
    searchPlaceholder: 'Tìm tên, mã hoặc hoạt chất',
    emptyTitle: 'Chưa có thuốc nào',
    fields: (editing) => [
      {
        key: 'code',
        label: 'Mã thuốc',
        placeholder: 'Ví dụ CET10',
        autoCapitalize: 'characters',
        readOnly: editing,
      },
      { key: 'name', label: 'Tên thuốc', placeholder: 'Ví dụ Cetirizine 10mg' },
      { key: 'ingredient', label: 'Hoạt chất', placeholder: 'Ví dụ Cetirizine' },
      { key: 'group', label: 'Nhóm điều trị', kind: 'select', options: TREATMENT_GROUP_OPTIONS },
    ],
    empty: () => ({ code: '', name: '', ingredient: '', group: NO_TREATMENT_GROUP }),
  },
  'test-types': {
    label: 'Nghiệm pháp',
    noun: 'nghiệm pháp',
    searchPlaceholder: 'Tìm tên nghiệm pháp',
    emptyTitle: 'Chưa có loại nghiệm pháp nào',
    fields: () => [
      { key: 'name', label: 'Tên nghiệm pháp', placeholder: 'Ví dụ Test đá lạnh' },
      { key: 'method', label: 'Cách làm', multiline: true },
      { key: 'duration', label: 'Thời gian chuẩn (phút)', keyboardType: 'decimal-pad' },
    ],
    empty: () => ({ name: '', method: '', duration: '' }),
  },
  wheals: {
    label: 'Sẩn phù',
    noun: 'đặc điểm sẩn phù',
    searchPlaceholder: 'Tìm đặc điểm',
    emptyTitle: 'Chưa có đặc điểm nào',
    fields: () => [
      { key: 'name', label: 'Tên đặc điểm', placeholder: 'Ví dụ Sẩn phù dạng vòng' },
      { key: 'description', label: 'Mô tả', multiline: true },
    ],
    empty: () => ({ name: '', description: '' }),
  },
};

const TAB_OPTIONS = (Object.keys(TABS) as MedicalCatalogKind[]).map((value) => ({ value, label: TABS[value].label }));

export default function AdminMedicalCatalogsScreen() {
  const router = useRouter();
  const [kind, setKind] = useState<MedicalCatalogKind>('medicines');
  const [query, setQuery] = useState('');
  const resource = useAdminResource(() => listMedicalCatalog(kind));
  const { reload } = resource;
  const tab = TABS[kind];

  // `useAdminResource` loads once; a new tab loads again (the load function reads the new tab after the render).
  const shownKind = useRef(kind);
  useEffect(() => {
    if (shownKind.current !== kind) {
      shownKind.current = kind;
      reload();
    }
  }, [kind, reload]);

  const editor = useEntityEditor({
    empty: tab.empty,
    save: (values, id) => saveMedicalCatalogItem(kind, values, id),
    remove: (id) => deleteMedicalCatalogItem(kind, id),
    onDone: reload,
  });
  const editing = editor.editingId !== undefined;
  const fields = useMemo(() => tab.fields(editing), [tab, editing]);

  if (!getApiBaseUrl()) {
    return (
      <AuthBackground>
        <AdminScreenHeader title="Danh mục y khoa" onBack={() => router.back()} />
        <AdminEmptyState title="Cần kết nối máy chủ" message="Danh mục y khoa chỉ có khi ứng dụng nối với backend." />
      </AuthBackground>
    );
  }

  const needle = fold(query.trim());

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Danh mục y khoa"
        subtitle="Thuốc · nghiệm pháp · sẩn phù"
        action={{ icon: 'PlusOutlined', label: `Thêm ${tab.noun}`, onPress: () => editor.openCreate() }}
        onBack={() => router.back()}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <SegmentedTabs
          options={TAB_OPTIONS}
          value={kind}
          onChange={(next) => {
            setKind(next);
            setQuery('');
          }}
        />
        <AdminSearchField value={query} onChangeText={setQuery} placeholder={tab.searchPlaceholder} />
        <AdminResourceView
          resource={resource}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle={tab.emptyTitle}
          emptyMessage="Bấm dấu + ở góc trên để thêm."
          errorTitle="Không tải được danh mục">
          {(rows) => {
            const shown = needle === '' ? rows : rows.filter((row) => fold(`${row.title} ${row.subtitle}`).includes(needle));
            if (shown.length === 0) {
              return <AdminEmptyState title="Không có mục phù hợp" />;
            }
            return (
              <View>
                {shown.map((row) => (
                  <CatalogValueRow
                    key={row.id}
                    value={{ label: row.title, code: row.subtitle, hidden: false }}
                    onPress={() => editor.openEdit(row.id, row.values)}
                  />
                ))}
              </View>
            );
          }}
        </AdminResourceView>
      </ScrollView>

      <EntityEditorSheets
        editor={editor}
        fields={fields}
        createTitle={`Thêm ${tab.noun}`}
        editTitle={`Sửa ${tab.noun}`}
        deleteTitle={`Xoá ${tab.noun} này?`}
        deleteMessage="Mục đã dùng trong hồ sơ thì máy chủ sẽ không cho xoá."
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
});

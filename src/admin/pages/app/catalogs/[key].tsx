import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addCatalogValue, CatalogDuplicateError, getCatalog, setCatalogValueHidden, type CatalogValue } from '@/admin/api/templates';
import { CatalogValueRow } from '@/admin/components/catalog-value-row';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminSearchField } from '@/admin/components/search-field';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, Radius } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type Sheet = { kind: 'none' } | { kind: 'add' } | { kind: 'toggle'; value: CatalogValue };

/** Lower case and no accents, so "do nhieu" finds "Đỡ nhiều". A table is used because `normalize` is [Unverified] on Hermes. */
const ACCENTED = 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ';
const PLAIN = 'a'.repeat(17) + 'e'.repeat(11) + 'i'.repeat(5) + 'o'.repeat(17) + 'u'.repeat(11) + 'y'.repeat(5) + 'd';

function fold(text: string): string {
  let out = '';
  for (const char of text.toLowerCase()) {
    const index = ACCENTED.indexOf(char);
    out += index === -1 ? char : PLAIN[index];
  }
  return out;
}

/**
 * AD-36 "Danh mục đóng": the values of a closed list. A value is never deleted: a tap asks for a reason and hides it from new
 * choices (or shows it again). Adding a value that means the same as one that exists is refused with the sentence of the SPEC.
 *
 * Not drawn: the drag handle "⋮⋮" of the design (no drag and drop on mobile, sorting stays on the web). The sentence "Không xoá
 * cứng: giá trị đã dùng chỉ ẩn khỏi lựa chọn mới." is outside the phone frame in the design; it is the message of the hide sheet.
 * "Thêm giá trị" reuses the reason sheet as a required input, so its field is the new label and not a reason.
 * Needs designer sign-off: "Không tải được danh mục", "Thêm giá trị", "Ẩn “…” khỏi lựa chọn mới?", "Hiện lại “…”?" (agent's wording).
 */
function AdminCatalogScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { key } = useLocalSearchParams<{ key: string }>();
  const load = useCallback(() => getCatalog(key), [key]);
  const resource = useAdminResource(load);
  const catalog = resource.state.kind === 'ready' ? resource.state.data : undefined;
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<Sheet>({ kind: 'none' });
  const [duplicateMessage, setDuplicateMessage] = useState<string | null>(null);
  const [lastDetail, setLastDetail] = useState('');
  const labelRef = useRef('');
  const duplicateRef = useRef(false);
  const toggleRef = useRef<{ code: string; hidden: boolean; reason: string }>({ code: '', hidden: false, reason: '' });

  // A duplicate is not thrown out of the task: retrying it would be useless, so the hook never shows "Thử lại" for it.
  const add = useAdminOperation(async () => {
    try {
      await addCatalogValue(key, labelRef.current);
      return 'added' as const;
    } catch (error) {
      if (error instanceof CatalogDuplicateError) {
        duplicateRef.current = true;
        setDuplicateMessage(error.message);
        return 'duplicate' as const;
      }
      throw error;
    }
  });
  const toggle = useAdminOperation(() =>
    setCatalogValueHidden(key, toggleRef.current.code, toggleRef.current.hidden, toggleRef.current.reason),
  );
  const [active, setActive] = useState<'add' | 'toggle'>('add');
  const running = add.phase === 'running' || toggle.phase === 'running';

  async function runAdd(label: string) {
    labelRef.current = label;
    setDuplicateMessage(null);
    duplicateRef.current = false;
    setActive('add');
    toggle.reset();
    setLastDetail(`Thêm giá trị vào ${key}`);
    setSheet({ kind: 'none' });
    const ok = await add.run();
    if (!ok) {
      return;
    }
    if (duplicateRef.current) {
      add.reset();
      return;
    }
    resource.reload();
  }

  async function runToggle(value: CatalogValue, reason: string) {
    toggleRef.current = { code: value.code, hidden: !value.hidden, reason };
    setActive('toggle');
    add.reset();
    setLastDetail(value.hidden ? `Hiện lại giá trị ${value.label}` : `Ẩn giá trị ${value.label}`);
    setSheet({ kind: 'none' });
    if (await toggle.run()) {
      resource.reload();
    }
  }

  const needle = fold(query.trim());
  const visible = (catalog?.values ?? []).filter((value) => needle === '' || fold(value.label).includes(needle) || value.code.includes(needle));
  const target = sheet.kind === 'toggle' ? sheet.value : null;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Danh mục đóng"
        subtitle={catalog ? `${catalog.key} · ${catalog.values.length} giá trị` : undefined}
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AdminResourceView resource={resource} emptyTitle="Không có giá trị" errorTitle="Không tải được danh mục">
          {() => (
            <>
              <AdminSearchField value={query} onChangeText={setQuery} placeholder="Tìm giá trị" />
              <View>
                {visible.map((value) => (
                  <CatalogValueRow key={value.code} value={value} onPress={() => setSheet({ kind: 'toggle', value })} />
                ))}
              </View>
              {duplicateMessage ? (
                <View accessibilityRole="alert" style={styles.error}>
                  <View style={styles.errorIcon}>
                    <AntIcon name="CloseCircleFilled" size={16} color={Colors.error} />
                  </View>
                  <ThemedText style={styles.errorText}>{duplicateMessage}</ThemedText>
                </View>
              ) : null}
              <OperationStatus operation={active === 'add' ? add : toggle} detail={lastDetail} />
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {catalog ? (
        <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
          <Button
            label="Thêm giá trị"
            shape="pill"
            disabled={running}
            onPress={() => {
              setDuplicateMessage(null);
              setSheet({ kind: 'add' });
            }}
          />
        </View>
      ) : null}

      <AdminReasonSheet
        visible={sheet.kind === 'add'}
        title="Thêm giá trị"
        reasonLabel="Giá trị mới"
        confirmLabel="Thêm"
        busy={running}
        onConfirm={(label) => {
          void runAdd(label);
        }}
        onCancel={() => setSheet({ kind: 'none' })}
      />
      <AdminReasonSheet
        visible={target !== null}
        title={target?.hidden ? `Hiện lại “${target.label}”?` : `Ẩn “${target?.label ?? ''}” khỏi lựa chọn mới?`}
        message="Không xoá cứng: giá trị đã dùng chỉ ẩn khỏi lựa chọn mới."
        confirmLabel={target?.hidden ? 'Hiện lại' : 'Ẩn'}
        busy={running}
        onConfirm={(reason) => {
          if (target) {
            void runToggle(target, reason);
          }
        }}
        onCancel={() => setSheet({ kind: 'none' })}
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 12.
  content: {
    gap: 12,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Design: white card, radius 16, red border, a 32 px soft red tile for the icon.
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.background,
  },
  errorIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.errorSoft,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminCatalogScreen, 'Danh mục đóng');

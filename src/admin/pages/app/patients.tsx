import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { formatInt } from '@/admin/logic/format';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { listPatients, type PatientListItem, type PatientStatus } from '@/admin/api/users';
import { MONO_FONT } from '@/admin/components/detail-field';
import { PatientPiiSheet } from '@/admin/components/patient-pii-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminSearchField } from '@/admin/components/search-field';
import { AdminResourceView } from '@/admin/components/states';
import { StatusTag, type StatusTagTone } from '@/admin/components/user-row';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const SEARCH_DELAY_MS = 300;

const STATUS_TONE: Record<PatientStatus, StatusTagTone> = {
  active: 'success',
  stopped: 'default',
  'deletion-requested': 'error',
};

/** One patient: the shortened patient_uuid, a status tag, and the masked HIS code and phone. Never a name. */
function PatientRow({ patient, onPress }: { patient: PatientListItem; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Bệnh nhân ${patient.shortUuid}, ${patient.statusLabel}. Mở chi tiết PII`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.rowTop}>
        <ThemedText style={styles.uuid}>{patient.shortUuid}</ThemedText>
        <StatusTag label={patient.statusLabel} tone={STATUS_TONE[patient.status]} />
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.rowDetail}>
        {`HIS ${patient.hisMasked} · ${patient.phoneMasked}`}
      </ThemedText>
    </Pressable>
  );
}

/** AD-25 "Bệnh nhân": masked patient list. Opening one patient's PII asks for a reason first and is logged. */
export default function AdminPatientsScreen() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<PatientListItem | null>(null);
  const resource = useAdminResource(() => listPatients(query));
  const { reload } = resource;
  const queryRef = useRef('');

  // The box keeps what the admin types; the list loads again after a short pause. `useAdminResource` loads only on `reload`,
  // so the pause ends with the new query and a reload (the load function reads the new query after the render).
  useEffect(() => {
    if (text === queryRef.current) {
      return;
    }
    const timer = setTimeout(() => {
      queryRef.current = text;
      setQuery(text);
      reload();
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, reload]);

  const subtitle = resource.state.kind === 'ready' ? `${formatInt(resource.state.data.total)} hồ sơ · PII che` : 'PII che';

  return (
    <AuthBackground>
      <AdminScreenHeader title="Bệnh nhân" subtitle={subtitle} onBack={() => router.back()} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.searchRow}>
          <AdminSearchField value={text} onChangeText={setText} placeholder="Tìm patient_uuid hoặc mã HIS" />
          {/* ASSUMPTION: the SPEC draws the filter button but no filter sheet, so it is shown and not wired yet. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bộ lọc"
            accessibilityState={{ disabled: true }}
            disabled
            style={styles.filterButton}>
            <AntIcon name="FilterOutlined" size={18} color={Colors.primary} />
          </Pressable>
        </View>

        {/* Needs designer sign-off: AD-25 draws no empty or error state; both titles are the agent's wording. */}
        <AdminResourceView
          resource={resource}
          isEmpty={(data) => data.items.length === 0}
          emptyTitle="Không tìm thấy hồ sơ"
          errorTitle="Không tải được danh sách bệnh nhân">
          {(data) => (
            <>
              <View>
                {data.items.map((patient) => (
                  <PatientRow key={patient.patientUuid} patient={patient} onPress={() => setSelected(patient)} />
                ))}
              </View>
              <View accessible style={styles.note}>
                <View style={styles.noteIcon}>
                  <AntIcon name="EyeInvisibleOutlined" size={16} color={Colors.primary} />
                </View>
                <ThemedText style={styles.noteText}>
                  Danh sách chỉ hiện UUID và PII đã che. Mở chi tiết PII cần lý do và được ghi vào nhật ký truy cập PII.
                </ThemedText>
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      <PatientPiiSheet patient={selected} onClose={() => setSelected(null)} />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  // Design: padding 12 0, gap 4, a light line under each row.
  row: {
    gap: 4,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  rowPressed: {
    backgroundColor: Colors.fillQuaternary,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uuid: {
    flex: 1,
    fontFamily: MONO_FONT,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  rowDetail: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  // Design: padding 12 14, radius 14, soft purple fill, gap 10.
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});

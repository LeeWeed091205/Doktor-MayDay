import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ACCOUNT_STATUS_LABEL,
  DOCTOR_UNIT_OPTIONS,
  type AccountStatus,
  type DoctorFilter,
} from '@/admin/api/users';
import { AdminSheetFrame } from '@/admin/components/reason-sheet';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { FilterChip } from '@/shared/components/ui/filter-chip';

// Needs designer sign-off: SPEC AD-20 draws only the "+ Lọc" chip, not the sheet it opens. The layout reuses the AD-24 sheet
// and every word on this sheet is the agent's.

const STATUS_OPTIONS: AccountStatus[] = ['active', 'locked', 'no-2fa'];

type DoctorFilterSheetProps = {
  visible: boolean;
  value: DoctorFilter;
  onApply: (next: DoctorFilter) => void;
  onClose: () => void;
};

/** Mounted only while the sheet is open, so the choices start from the current filter on every opening. */
function FilterBody({ value, onApply, onClose }: Omit<DoctorFilterSheetProps, 'visible'>) {
  const [unit, setUnit] = useState(value.unit);
  const [status, setStatus] = useState(value.status);

  return (
    <>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Bộ lọc
      </ThemedText>

      <View style={styles.group}>
        <ThemedText themeColor="inkSecondary" style={styles.groupLabel}>
          Khoa/phòng
        </ThemedText>
        <View style={styles.chips}>
          <FilterChip label="Tất cả" selected={unit === null} onPress={() => setUnit(null)} />
          {DOCTOR_UNIT_OPTIONS.map((option) => (
            <FilterChip key={option} label={option} selected={unit === option} onPress={() => setUnit(option)} />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <ThemedText themeColor="inkSecondary" style={styles.groupLabel}>
          Trạng thái
        </ThemedText>
        <View style={styles.chips}>
          <FilterChip label="Tất cả" selected={status === null} onPress={() => setStatus(null)} />
          {STATUS_OPTIONS.map((option) => (
            <FilterChip
              key={option}
              label={ACCOUNT_STATUS_LABEL[option]}
              selected={status === option}
              onPress={() => setStatus(option)}
            />
          ))}
        </View>
      </View>

      <Button label="Áp dụng" shape="pill" onPress={() => onApply({ ...value, unit, status })} />
      <Button label="Huỷ" shape="pill" variant="secondary" onPress={onClose} />
    </>
  );
}

/** The filter of the doctor list (AD-20): one choice of unit and one of status. The search text is not part of it. */
export function DoctorFilterSheet({ visible, value, onApply, onClose }: DoctorFilterSheetProps) {
  return (
    <AdminSheetFrame visible={visible} onRequestClose={onClose}>
      {visible ? <FilterBody value={value} onApply={onApply} onClose={onClose} /> : null}
    </AdminSheetFrame>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  group: {
    gap: 8,
  },
  groupLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

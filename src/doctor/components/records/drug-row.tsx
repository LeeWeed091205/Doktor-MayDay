import { Pressable, StyleSheet, View } from 'react-native';

import type { PreviousTreatment } from '@/doctor/api/records';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { FieldInput } from '@/doctor/components/records/field-input';
import { FieldRow } from '@/doctor/components/records/field-row';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type DrugRowProps = {
  treatment: PreviousTreatment;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
  onChange: (patch: Partial<PreviousTreatment>) => void;
};

/** One earlier drug on BS-35: name, "dose · duration", "adherence · response" and an edit button that opens the fields. */
export function DrugRow({ treatment, editing, onEdit, onDone, onChange }: DrugRowProps) {
  if (editing) {
    // The design only draws the edit icon: the edit form is drafted by the agent. Needs designer sign-off.
    return (
      <View style={styles.card}>
        <View style={styles.form}>
          <FieldRow label="Tên thuốc">
            <FieldInput
              accessibilityLabel="Tên thuốc"
              value={treatment.name}
              onChangeText={(name) => onChange({ name })}
              placeholder="Ví dụ: Fexofenadine 180 mg"
              active
            />
          </FieldRow>
          <View style={styles.pair}>
            <View style={styles.cell}>
              <FieldRow label="Liều dùng">
                <FieldInput accessibilityLabel="Liều dùng" value={treatment.perDay} onChangeText={(perDay) => onChange({ perDay })} />
              </FieldRow>
            </View>
            <View style={styles.cell}>
              <FieldRow label="Thời gian">
                <FieldInput accessibilityLabel="Thời gian dùng" value={treatment.weeks} onChangeText={(weeks) => onChange({ weeks })} />
              </FieldRow>
            </View>
          </View>
          <View style={styles.pair}>
            <View style={styles.cell}>
              <FieldRow label="Tuân thủ">
                <FieldInput
                  accessibilityLabel="Mức tuân thủ"
                  value={treatment.adherence}
                  onChangeText={(adherence) => onChange({ adherence })}
                />
              </FieldRow>
            </View>
            <View style={styles.cell}>
              <FieldRow label="Đáp ứng">
                <FieldInput accessibilityLabel="Mức đáp ứng" value={treatment.response} onChangeText={(response) => onChange({ response })} />
              </FieldRow>
            </View>
          </View>
          <Button label="Xong" variant="secondary" shape="pill" onPress={onDone} />
        </View>
      </View>
    );
  }

  const dose = [treatment.perDay, treatment.weeks].filter(Boolean).join(' · ');
  const outcome = [treatment.adherence, treatment.response].filter(Boolean).join(' · ');

  return (
    <View style={[styles.card, styles.row]}>
      <View style={styles.text}>
        <ThemedText style={styles.name}>{treatment.name || 'Thuốc chưa đặt tên'}</ThemedText>
        {dose ? (
          <ThemedText themeColor="inkSecondary" style={styles.line}>
            {dose}
          </ThemedText>
        ) : null}
        {outcome ? (
          <ThemedText themeColor="inkTertiary" style={styles.line}>
            {outcome}
          </ThemedText>
        ) : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Sửa ${treatment.name || 'thuốc'}`} onPress={onEdit} style={styles.edit}>
        <AntIcon name="EditOutlined" size={18} color={Colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  line: {
    fontSize: 13,
    lineHeight: 20,
  },
  edit: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    gap: 12,
    paddingVertical: 4,
  },
  pair: {
    flexDirection: 'row',
    gap: 12,
  },
  cell: {
    flex: 1,
    minWidth: 0,
  },
});

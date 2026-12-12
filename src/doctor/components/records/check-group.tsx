import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { ChoiceOption } from '@/doctor/components/records/choice-group';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type CheckGroupProps<T extends string> = {
  options: ChoiceOption<T>[];
  values: T[];
  onChange: (values: T[]) => void;
  accessibilityLabel: string;
  /** Fields that belong to an option and show under it while it is ticked (the drug fields of "Kháng histamine H1"). */
  renderChildren?: (value: T) => ReactNode;
};

/** Multiple choice of the record forms: square boxes (22 px) with the label at the right; a ticked box is filled primary. */
export function CheckGroup<T extends string>({ options, values, onChange, accessibilityLabel, renderChildren }: CheckGroupProps<T>) {
  function toggle(value: T) {
    onChange(values.includes(value) ? values.filter((candidate) => candidate !== value) : [...values, value]);
  }

  return (
    <View accessibilityLabel={accessibilityLabel} style={styles.list}>
      {options.map((option) => {
        const checked = values.includes(option.value);
        return (
          <View key={option.value}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={option.label}
              onPress={() => toggle(option.value)}
              style={styles.option}>
              <View style={[styles.box, checked ? styles.boxChecked : styles.boxIdle]}>
                {checked ? <AntIcon name="CheckOutlined" size={14} color={Colors.onPrimary} /> : null}
              </View>
              <ThemedText style={styles.label}>{option.label}</ThemedText>
            </Pressable>
            {checked ? renderChildren?.(option.value) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    flexDirection: 'column',
  },
  option: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  box: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  boxChecked: {
    backgroundColor: Colors.primary,
  },
  // ASSUMPTION [Unverified]: the design uses `--ant-color-border` for an empty box; `fill` is the closest token.
  boxIdle: {
    borderWidth: 1.5,
    borderColor: Colors.fill,
    backgroundColor: Colors.background,
  },
  label: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 22,
  },
});

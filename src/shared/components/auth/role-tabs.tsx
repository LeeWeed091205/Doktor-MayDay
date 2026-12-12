import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type Role = 'doctor' | 'patient';

const OPTIONS: { value: Role; label: string }[] = [
  { value: 'doctor', label: 'Bác sĩ' },
  { value: 'patient', label: 'Bệnh nhân' },
];

type RoleTabsProps = {
  active: Role;
  onChange: (role: Role) => void;
};

/**
 * Switch between the doctor and the patient sign-in, on top of the white sheet. Copy drafted by the agent: neither design
 * has role tabs (the user asked for them on 2026-12-10, the place is set in patient-entry-DESIGN.md). Needs designer sign-off.
 * Both roles are one screen (`UnifiedLogin`): choosing a tab changes the screen's state, it does not navigate.
 */
export function RoleTabs({ active, onChange }: RoleTabsProps) {
  return (
    <View accessibilityRole="tablist" style={styles.track}>
      {OPTIONS.map((option) => {
        const selected = option.value === active;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) {
                onChange(option.value);
              }
            }}
            style={[styles.tab, selected && styles.tabSelected]}>
            <ThemedText themeColor={selected ? 'onPrimary' : 'primary'} style={styles.label}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 24,
    backgroundColor: Colors.primarySoft,
  },
  // `alignItems: 'stretch'` + centred text: the label fills the tab, so it is not measured before the font is applied and cut
  // ("Bác sĩ" showed as "Bác" on Android after the tab changed). Same fix as the BS-01b title.
  tab: {
    flex: 1,
    height: 44,
    alignItems: 'stretch',
    justifyContent: 'center',
    borderRadius: 20,
  },
  tabSelected: {
    backgroundColor: Colors.primary,
  },
  label: {
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});

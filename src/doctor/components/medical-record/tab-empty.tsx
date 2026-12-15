import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type TabEmptyProps = {
  icon: AntIconName;
  title: string;
  text: string;
};

/** A friendly card for a D3 tab with nothing to show yet: a big tinted icon, a title and one line of explanation. */
export function TabEmpty({ icon, title, text }: TabEmptyProps) {
  return (
    <View style={styles.card}>
      <View style={styles.halo}>
        <View style={styles.disc}>
          <AntIcon name={icon} size={30} color={Colors.primary} />
        </View>
      </View>
      <ThemedText accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText themeColor="inkSecondary" style={styles.text}>
        {text}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 28,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: Colors.primarySoft,
  },
  halo: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 48,
    backgroundColor: Colors.tagNewBg,
  },
  disc: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 34,
    backgroundColor: Colors.background,
  },
  title: {
    marginTop: 8,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
    textAlign: 'center',
  },
  text: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
});

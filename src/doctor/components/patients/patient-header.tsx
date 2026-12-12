import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';

type PatientHeaderProps = {
  title: string;
  /** Second line under the title ("Tên · Mã"), as in BS-24 and BS-25. */
  subtitle?: string;
  /** BS-23 uses the serif face at 22/700; the other screens use the body face at 20/600. */
  serif?: boolean;
  /** BS-22 draws its title 20/28 where BS-24 and BS-25 draw 20/26. */
  tall?: boolean;
  /** Something at the right edge (44 px wide), e.g. the phone icon of BS-23. */
  right?: ReactNode;
};

/** Top bar of the patient screens: back button, title (and subtitle), optional right element. */
export function PatientHeader({ title, subtitle, serif = false, tall = false, right }: PatientHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { marginTop: insets.top }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        onPress={() => router.back()}
        style={styles.iconButton}>
        <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
      </Pressable>
      <View style={styles.titles}>
        <ThemedText accessibilityRole="header" style={[serif ? styles.serifTitle : styles.title, tall && styles.titleTall]}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText themeColor="inkTertiary" style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export const patientHeaderStyles = StyleSheet.create({
  iconSlot: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const styles = StyleSheet.create({
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: {
    flex: 1,
  },
  serifTitle: {
    fontFamily: FontFamily.heading,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: 600,
  },
  titleTall: {
    lineHeight: 28,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
});

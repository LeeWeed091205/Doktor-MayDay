import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { Colors, FontFamily } from '@/shared/constants/theme';

type AdminSearchFieldProps = {
  value: string;
  onChangeText: (next: string) => void;
  placeholder: string;
  accessibilityLabel?: string;
};

/** The search box of AD-20 and AD-25: a magnifier, the text and, once there is text, a button that clears it. */
export function AdminSearchField({ value, onChangeText, placeholder, accessibilityLabel }: AdminSearchFieldProps) {
  return (
    <View style={styles.box}>
      <AntIcon name="SearchOutlined" size={16} color={Colors.inkTertiary} />
      <TextInput
        accessibilityLabel={accessibilityLabel ?? placeholder}
        placeholder={placeholder}
        placeholderTextColor={Colors.inkTertiary}
        value={value}
        onChangeText={onChangeText}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
      />
      {value !== '' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Xoá nội dung tìm"
          hitSlop={14}
          onPress={() => onChangeText('')}>
          <AntIcon name="CloseCircleOutlined" size={16} color={Colors.inkTertiary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: min height 48, radius 14, 2% fill, 1 px light border, padding 0 14, gap 10, 15 px text.
  box: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.fillQuaternary,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    color: Colors.text,
    fontFamily: FontFamily.body,
    fontSize: 15,
    fontWeight: 400,
  },
});

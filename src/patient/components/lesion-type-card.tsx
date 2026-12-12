import { Pressable, StyleSheet, View } from 'react-native';

import { RadioDot } from '@/patient/components/choice-row';
import { PhotoPlaceholder } from '@/patient/components/photo-placeholder';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type LesionTypeCardProps = {
  title: string;
  description: string;
  /** Caption of the placeholder until the hospital supplies the real photo ("ảnh sẩn phù"). */
  photoLabel: string;
  selected: boolean;
  onPress: () => void;
};

/** One kind of lesion of BN-13: a 96 px picture, the name, a short description and a radio. */
export function LesionTypeCard({ title, description, photoLabel, selected, onPress }: LesionTypeCardProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${title}. ${description}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.card, selected && styles.cardSelected]}>
      <View style={styles.photo}>
        <PhotoPlaceholder height={96} radius={12} label={photoLabel} />
      </View>
      <View style={styles.text}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.description}>
          {description}
        </ThemedText>
      </View>
      <RadioDot selected={selected} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardSelected: {
    // 2 px border instead of 1: the padding drops by 1 px so the card keeps its size.
    padding: 9,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  photo: {
    width: 96,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 600,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
});

import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/shared/components/ui/button';

type RecordActionBarProps = {
  nextLabel: string;
  onNext?: () => void;
  nextDisabled?: boolean;
  loading?: boolean;
  /** Shows the "Lưu nháp" button at the left (the step screens); BS-30 and BS-31 have only the main button. */
  onDraft?: () => void;
};

/**
 * Bottom button bar of the record screens. No fill and no divider: the page gradient (`--scr-bg`) shows through to the
 * bottom edge (a white bar clashed with it on BS-11).
 */
export function RecordActionBar({ nextLabel, onNext, nextDisabled = false, loading = false, onDraft }: RecordActionBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
      {onDraft ? (
        <View style={styles.draft}>
          <Button label="Lưu nháp" variant="secondary" shape="pill" onPress={onDraft} />
        </View>
      ) : null}
      <View style={styles.next}>
        <Button label={nextLabel} shape="pill" elevated loading={loading} disabled={nextDisabled} onPress={onNext} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
  draft: {
    width: 124,
  },
  next: {
    flex: 1,
  },
});

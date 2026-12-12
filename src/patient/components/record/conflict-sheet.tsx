import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AnswerConflict, ConflictChoice } from '@/patient/api/record';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { RadioDot } from '@/patient/components/choice-row';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type ConflictSheetProps = {
  /** The conflict to settle; the sheet is closed while this is null. */
  conflict: AnswerConflict | null;
  onResolve: (choice: ConflictChoice) => Promise<void>;
};

/**
 * BN-75: the sheet over a record step when the same answer was also changed on another device. It shows the two versions, the one
 * on the server chosen first, and "Giữ bản đã chọn" keeps the chosen one. It has no way to close without choosing.
 * Only for what the patient typed (drug cards and the like): the doctor's side has its own flow (BS-44).
 */
export function ConflictSheet({ conflict, onResolve }: ConflictSheetProps) {
  // Mounted only while there is a conflict, so the next one starts again on the server version.
  return conflict ? <ConflictBody conflict={conflict} onResolve={onResolve} /> : null;
}

function ConflictBody({ conflict, onResolve }: { conflict: AnswerConflict; onResolve: (choice: ConflictChoice) => Promise<void> }) {
  const insets = useSafeAreaInsets();
  const [choice, setChoice] = useState<ConflictChoice>('server');
  const [busy, setBusy] = useState(false);

  async function handleKeep() {
    setBusy(true);
    await onResolve(choice);
    setBusy(false);
  }

  const options: { value: ConflictChoice; label: string; detail: string }[] = [
    { value: 'local', label: 'Bản trên máy này', detail: conflict.local.summary },
    { value: 'server', label: 'Bản đã lưu trên máy chủ', detail: conflict.server.summary },
  ];

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <View style={styles.mask}>
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: 12 + Math.max(insets.bottom, 16) }]}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <View style={styles.tile}>
              <AntIcon name="SwapOutlined" size={16} color={Colors.warning} />
            </View>
            <ThemedText accessibilityRole="header" style={styles.title}>
              Câu trả lời đã thay đổi ở thiết bị khác
            </ThemedText>
          </View>
          <ThemedText themeColor="textSecondary" style={styles.text}>
            {conflict.title}. Chọn phiên bản muốn giữ.
          </ThemedText>
          <View accessibilityRole="radiogroup" style={styles.options}>
            {options.map((option) => {
              const selected = choice === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityLabel={`${option.label}: ${option.detail}`}
                  accessibilityState={{ checked: selected }}
                  onPress={() => setChoice(option.value)}
                  style={[styles.option, selected && styles.optionSelected]}>
                  <RadioDot selected={selected} />
                  <View style={styles.optionText}>
                    <ThemedText style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{option.label}</ThemedText>
                    <ThemedText themeColor="textSecondary" style={styles.optionDetail}>
                      {option.detail}
                    </ThemedText>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Button shape="pill" elevated label="Giữ bản đã chọn" loading={busy} onPress={handleKeep} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.worklistConflictMask,
  },
  sheet: {
    gap: 14,
    paddingTop: 28,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: -14,
    borderRadius: 2,
    backgroundColor: Colors.tagDefaultBorder,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tile: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: Colors.warningSoft,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  text: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  options: {
    gap: 10,
  },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  optionSelected: {
    // The chosen card has a 2 px border; the padding drops by 1 px so the card keeps its size.
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  optionText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  optionLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  optionLabelSelected: {
    fontWeight: 600,
  },
  optionDetail: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
});

import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { AddButton, ChipRows, LineInput } from '@/patient/components/record/grid-question';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import type { AnswerValue, Question, QuestionOption } from '@/patient/logic/record/types';

/** One drug the patient has used (BN-A7, BN-B6). */
export type MedItem = {
  id: string;
  name: string;
  /** "1 viên/ngày" */
  dose: string;
  /** "5 ngày" */
  duration: string;
  adherence?: string;
  response?: string;
  /** Local `uri`s of the photos of the packaging; not uploaded yet (ASSUMPTION: there is no upload contract). */
  photos?: string[];
};

const ADHERENCE: QuestionOption[] = [
  { value: 'regular', label: 'Đều' },
  { value: 'irregular', label: 'Không đều' },
  { value: 'unknown', label: 'Không rõ' },
];

// BN-A7 wording; BN-B6 words them "Hết hẳn / Đỡ một phần / Không đỡ" and passes its own `options`.
const RESPONSE: QuestionOption[] = [
  { value: 'full', label: 'Hết hoàn toàn' },
  { value: 'partial', label: 'Một phần' },
  { value: 'none', label: 'Không đáp ứng' },
];

// The card shown while the list is empty keeps one id, so it does not remount while the patient types in it.
const BLANK: MedItem = { id: 'med-0', name: '', dose: '', duration: '' };

let nextId = 1;

function newItem(): MedItem {
  return { id: `med-${Date.now()}-${nextId++}`, name: '', dose: '', duration: '' };
}

function asItems(value: AnswerValue | undefined): MedItem[] {
  return Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' ? (value as unknown as MedItem[]) : [];
}

type MedCardsProps = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: MedItem[]) => void;
};

/**
 * The drug cards of BN-A7 and BN-B6: "Thuốc n" with "Xoá", name, dose and time, "TUÂN THỦ" and "ĐÁP ỨNG", then "+ Thêm thuốc" and
 * "Chụp vỏ thuốc". `question.options` replaces the "ĐÁP ỨNG" answers. An empty list shows one blank card, as the design does.
 */
export function MedCards({ question, value, onChange }: MedCardsProps) {
  const stored = asItems(value);
  const items = stored.length > 0 ? stored : [BLANK];
  // BN-B6: one card open, the others folded to a line; the card added last opens.
  const folding = question.variant === 'collapsible';
  const [openId, setOpenId] = useState<string>();
  const open = items.find((item) => item.id === openId) ?? items[0];

  function patch(id: string, change: Partial<MedItem>) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  function remove(id: string) {
    onChange(items.filter((item) => item.id !== id));
  }

  function addItem() {
    const added = newItem();
    onChange([...items, added]);
    setOpenId(added.id);
  }

  // ASSUMPTION: the button sits under all the cards in the design, so the photo goes to the last card (the open one when folded).
  async function shootPackaging() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Chưa có quyền dùng camera', 'Cho phép camera trong Cài đặt của điện thoại để chụp ảnh.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
      if (result.canceled) {
        return;
      }
      const target = folding ? open : items[items.length - 1];
      patch(target.id, { photos: [...(target.photos ?? []), result.assets[0].uri] });
    } catch {
      Alert.alert('Không mở được camera', 'Thử lại sau.');
    }
  }

  return (
    <View style={styles.container}>
      {items.map((item, index) =>
        folding && item.id !== open.id ? (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`Mở thuốc ${index + 1}`}
            accessibilityState={{ expanded: false }}
            onPress={() => setOpenId(item.id)}
            style={styles.folded}>
            <ThemedText style={styles.cardTitle}>{`Thuốc ${index + 1}`}</ThemedText>
            <ThemedText
              numberOfLines={1}
              themeColor={item.name ? 'text' : 'inkTertiary'}
              style={styles.foldedName}>
              {item.name || 'Tên thuốc…'}
            </ThemedText>
            <ThemedText themeColor="inkTertiary" style={styles.foldedArrow}>
              ▾
            </ThemedText>
          </Pressable>
        ) : (
        <View key={item.id} style={styles.card}>
          <View style={styles.cardHead}>
            <ThemedText style={styles.cardTitle}>{`Thuốc ${index + 1}`}</ThemedText>
            <Pressable accessibilityRole="button" accessibilityLabel={`Xoá thuốc ${index + 1}`} hitSlop={8} onPress={() => remove(item.id)}>
              <ThemedText themeColor="error" style={styles.remove}>
                Xoá
              </ThemedText>
            </Pressable>
          </View>
          {/* ASSUMPTION: the design shows filled sample values only; the hints in the empty fields are ours. */}
          <LineInput
            accessibilityLabel={`Tên thuốc ${index + 1}`}
            placeholder="Tên thuốc…"
            prefixIcon="MedicineBoxOutlined"
            value={item.name}
            onChangeText={(name) => patch(item.id, { name })}
          />
          <View style={styles.pair}>
            <View style={styles.half}>
              <LineInput
                accessibilityLabel={`Liều dùng thuốc ${index + 1}`}
                placeholder="Liều dùng"
                value={item.dose}
                onChangeText={(dose) => patch(item.id, { dose })}
              />
            </View>
            <View style={styles.half}>
              <LineInput
                accessibilityLabel={`Thời gian dùng thuốc ${index + 1}`}
                placeholder="Thời gian dùng"
                suffix={question.unit}
                value={item.duration}
                onChangeText={(duration) => patch(item.id, { duration })}
              />
            </View>
          </View>
          {folding ? null : (
            <ThemedText themeColor="inkTertiary" style={styles.caption}>
              TUÂN THỦ
            </ThemedText>
          )}
          <ChipRows
            options={ADHERENCE}
            columns={3}
            height={44}
            label={`Tuân thủ thuốc ${index + 1}`}
            value={item.adherence}
            onChange={(adherence) => patch(item.id, { adherence })}
          />
          {folding ? null : (
            <ThemedText themeColor="inkTertiary" style={styles.caption}>
              ĐÁP ỨNG
            </ThemedText>
          )}
          <ChipRows
            options={question.options && question.options.length > 0 ? question.options : RESPONSE}
            columns={3}
            height={44}
            fontSize={13}
            label={`Đáp ứng thuốc ${index + 1}`}
            value={item.response}
            onChange={(response) => patch(item.id, { response })}
          />
          {item.photos && item.photos.length > 0 ? (
            <ThemedText themeColor="inkSecondary" style={styles.photoCount}>
              {`${item.photos.length} ảnh vỏ thuốc`}
            </ThemedText>
          ) : null}
        </View>
        ),
      )}
      <View style={styles.actions}>
        <View style={styles.half}>
          <AddButton label="Thêm thuốc" onPress={addItem} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Chụp vỏ thuốc" onPress={() => void shootPackaging()} style={styles.camera}>
          <AntIcon name="CameraOutlined" size={16} color={Colors.peachInk} />
          <ThemedText style={styles.cameraText}>Chụp vỏ thuốc</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  card: {
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  remove: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  // BN-B6 "Thuốc 2": a folded card is one line 52 high.
  folded: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  foldedName: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  foldedArrow: {
    fontSize: 14,
    lineHeight: 14,
  },
  pair: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  photoCount: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  camera: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    backgroundColor: Colors.peachSoft,
  },
  cameraText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
    color: Colors.peachInk,
  },
});

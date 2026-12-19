import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { HardButton } from '@/shared/components/flat-records/hard-button';
import { PhotoStack3D } from '@/shared/components/flat-records/photo-stack-3d';
import { PurposeChips, type Purpose } from '@/shared/components/flat-records/purpose-chips';
import { RP } from '@/shared/components/flat-records/record-palette';
import { TagIcon } from '@/shared/components/flat-records/status-tag';
import { ThemedText } from '@/shared/components/themed-text';

/** The form keeps at most 200 characters of description. */
export const DESCRIPTION_MAX = 200;

type FieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Small text at the right of the label ("Không bắt buộc", "12/200"). */
  aside?: string;
};

/** A labelled box: pale fill and a 1.5 px edge; focused, the edge turns purple, the fill white and a 3 px pale ring shows. */
function Field({ label, aside, multiline, ...rest }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <ThemedText style={styles.label}>{label}</ThemedText>
        {aside ? <ThemedText style={styles.aside}>{aside}</ThemedText> : null}
      </View>
      <View style={[styles.ring, focused && styles.ringOn]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#706D8C"
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          {...rest}
          onFocus={(event) => {
            setFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          style={[styles.input, multiline && styles.textarea, focused && styles.inputOn]}
        />
      </View>
    </View>
  );
}

type AddPhotoCardProps = {
  purpose: Purpose | undefined;
  onPurpose: (purpose: Purpose | undefined) => void;
  /** The box that opens with "Khác". */
  otherPurpose: string;
  onOtherPurpose: (text: string) => void;
  description: string;
  onDescription: (text: string) => void;
  busy: boolean;
  onCamera: () => void;
  onLibrary: () => void;
};

/**
 * "Thêm ảnh vào hồ sơ": the little stack of photos with the title and the size limit, the purpose as chips ("Khác" opens a
 * box), the description with its counter, the two buttons and a tip. Logic (picking, the 5 MB limit, upload) stays in the tab.
 */
export function AddPhotoCard({
  purpose,
  onPurpose,
  otherPurpose,
  onOtherPurpose,
  description,
  onDescription,
  busy,
  onCamera,
  onLibrary,
}: AddPhotoCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <PhotoStack3D size="small" />
        <View style={styles.headText}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Thêm ảnh vào hồ sơ
          </ThemedText>
          <ThemedText style={styles.sub}>JPG, PNG · tối đa 5 MB mỗi ảnh</ThemedText>
        </View>
      </View>

      <View style={styles.field}>
        <View style={styles.labelRow}>
          <ThemedText style={styles.label}>Mục đích</ThemedText>
          <ThemedText style={styles.aside}>Không bắt buộc</ThemedText>
        </View>
        <PurposeChips value={purpose} onChange={onPurpose} disabled={busy} />
        {purpose === 'Khác' ? (
          <Field
            label="Nhập mục đích khác"
            value={otherPurpose}
            onChangeText={onOtherPurpose}
            maxLength={100}
            editable={!busy}
          />
        ) : null}
      </View>

      <Field
        label="Mô tả"
        aside={`${description.length}/${DESCRIPTION_MAX}`}
        value={description}
        onChangeText={onDescription}
        maxLength={DESCRIPTION_MAX}
        multiline
        editable={!busy}
        placeholder="Vị trí, thời điểm, ghi chú thêm…"
      />

      <View style={styles.actions}>
        <HardButton label="Chụp ảnh" icon="camera" variant="solid" loading={busy} disabled={busy} onPress={onCamera} />
        <HardButton label="Chọn ảnh" icon="image" variant="outline" phase={1} disabled={busy} onPress={onLibrary} />
      </View>

      <View style={styles.tip}>
        <TagIcon name="info" color={RP.purple} size={16} />
        <ThemedText style={styles.tipText}>Chụp nơi đủ sáng, để vùng da chiếm phần lớn khung hình.</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EEEAF6',
    backgroundColor: '#FFFFFF',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  headText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 700,
    color: RP.ink,
  },
  sub: {
    fontSize: 13,
    lineHeight: 20,
    color: '#6A6785',
  },
  field: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
    color: RP.ink,
  },
  aside: {
    fontSize: 12,
    lineHeight: 18,
    color: '#6A6785',
  },
  // The 3 px ring of a focused box is a wrapper border, since a shadow with no offset has no ring on Android.
  ring: {
    borderRadius: 15,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  ringOn: {
    borderColor: RP.purpleSoft,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: RP.chipBorder,
    backgroundColor: '#FCFBFF',
    fontSize: 15,
    color: RP.ink,
  },
  inputOn: {
    borderColor: RP.purple,
    backgroundColor: '#FFFFFF',
  },
  textarea: {
    minHeight: 84,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FBF9FF',
  },
  tipText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 19,
    color: '#55536A',
  },
});

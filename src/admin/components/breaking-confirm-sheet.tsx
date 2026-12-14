import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import type { BreakingInfo } from '@/admin/api/templates';
import { AdminSheetFrame } from '@/admin/components/reason-sheet';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, FontFamily } from '@/shared/constants/theme';

type BreakingConfirmSheetProps = {
  visible: boolean;
  /** "v2.2". */
  version: string;
  breaking: BreakingInfo;
  /** The publish is running: every control is off. */
  busy?: boolean;
  onConfirm: (input: { reason: string; typedVersion: string }) => void;
  onCancel: () => void;
};

type BodyProps = Omit<BreakingConfirmSheetProps, 'visible'>;

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <ThemedText themeColor="textSecondary" style={styles.summaryLabel}>
        {label}
      </ThemedText>
      <ThemedText style={styles.summaryValue}>{value}</ThemedText>
    </View>
  );
}

/** Mounted only while the sheet is open, so the two fields start empty on every opening. */
function BreakingConfirmBody({ version, breaking, busy = false, onConfirm, onCancel }: BodyProps) {
  const [reason, setReason] = useState('');
  const [typed, setTyped] = useState('');
  const [focused, setFocused] = useState<'reason' | 'typed' | null>(null);
  const canConfirm = reason.trim() !== '' && typed.trim().toLowerCase() === version.toLowerCase();

  return (
    <>
      <View style={styles.headRow}>
        <View style={styles.headIcon}>
          <AntIcon name="WarningFilled" size={20} color={Colors.error} />
        </View>
        <ThemedText themeColor="error" style={styles.stage}>
          XÁC NHẬN LẦN 2
        </ThemedText>
      </View>
      <ThemedText accessibilityRole="header" style={styles.title}>
        {`Xuất bản ${version} có thay đổi breaking?`}
      </ThemedText>
      <View style={styles.summary}>
        <SummaryRow label="Ảnh hưởng" value={breaking.affectedRecordsLabel} />
        <SummaryRow label="Trường đổi kiểu" value={breaking.fields.join(', ')} />
        <SummaryRow label="Rollback" value={breaking.rollbackLabel} />
      </View>
      <View style={styles.field}>
        <ThemedText themeColor="textSecondary" style={styles.fieldLabel}>
          Lý do <ThemedText themeColor="error" style={styles.fieldLabel}>*</ThemedText>
        </ThemedText>
        <TextInput
          accessibilityLabel="Lý do (bắt buộc)"
          value={reason}
          onChangeText={setReason}
          onFocus={() => setFocused('reason')}
          onBlur={() => setFocused(null)}
          editable={!busy}
          multiline
          textAlignVertical="top"
          style={[styles.reasonInput, focused === 'reason' && styles.inputFocused]}
        />
      </View>
      <View style={styles.field}>
        <ThemedText themeColor="textSecondary" style={styles.typedLabel}>
          Gõ <ThemedText style={styles.typedVersion}>{version}</ThemedText> để xác nhận
        </ThemedText>
        <TextInput
          accessibilityLabel={`Gõ ${version} để xác nhận`}
          value={typed}
          onChangeText={setTyped}
          onFocus={() => setFocused('typed')}
          onBlur={() => setFocused(null)}
          editable={!busy}
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.typedInput, focused === 'typed' && styles.inputFocused]}
        />
      </View>
      <Button
        label={`Xuất bản ${version}`}
        shape="pill"
        variant="destructive"
        loading={busy}
        disabled={busy || !canConfirm}
        onPress={() => onConfirm({ reason: reason.trim(), typedVersion: typed.trim() })}
      />
      {/* Needs designer sign-off: AD-34 draws no cancel button; "Huỷ" is the agent's wording (same as the reason sheet). */}
      <Button label="Huỷ" shape="pill" variant="secondary" disabled={busy} onPress={onCancel} />
    </>
  );
}

function noop() {}

/**
 * AD-34 "Xác nhận lần 2": the second confirmation of a publish with a breaking change. The publish button stays off until the
 * reason is not blank and the version is typed again. ASSUMPTION [Inference]: the design draws "Gõ v2.2 để xác nhận" and one
 * input under it. The sentence under the screen, "Hồ sơ cũ giữ nguyên version đã tạo; chỉ hồ sơ mới dùng v2.2.", is outside the
 * phone frame in the design, so it is not drawn.
 */
export function BreakingConfirmSheet({ visible, ...body }: BreakingConfirmSheetProps) {
  return (
    <AdminSheetFrame visible={visible} onRequestClose={body.busy ? noop : body.onCancel}>
      {visible ? <BreakingConfirmBody {...body} /> : null}
    </AdminSheetFrame>
  );
}

const styles = StyleSheet.create({
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  // Design: 40 px, radius 12, soft red fill.
  headIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.errorSoft,
  },
  stage: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 19,
    lineHeight: 27,
    fontWeight: 600,
  },
  // Design: radius 16, quaternary fill, padding 10 14, rows of 14/21 with 4 px padding.
  summary: {
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: Colors.fillQuaternary,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  summaryLabel: {
    fontSize: 14,
    lineHeight: 21,
  },
  summaryValue: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 500,
    textAlign: 'right',
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  typedLabel: {
    fontSize: 13,
    lineHeight: 20,
  },
  typedVersion: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  reasonInput: {
    minHeight: 72,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    color: Colors.text,
    fontFamily: FontFamily.body,
    fontSize: 15,
    lineHeight: 22,
  },
  typedInput: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    color: Colors.text,
    fontFamily: FontFamily.body,
    fontSize: 15,
    lineHeight: 22,
  },
  inputFocused: {
    borderColor: Colors.primary,
  },
});

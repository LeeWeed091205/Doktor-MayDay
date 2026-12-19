import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { describeFilter, useAuditFilter } from '@/admin/logic/audit-filter';
import { formatInt } from '@/admin/logic/format';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { countAuditEvents, rangeLabel, requestAuditExport, RETENTION_START_LABEL } from '@/admin/api/audit';
import { DetailCard, DetailField } from '@/admin/components/detail-field';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

// Design note under the phone, not shown in the app: "Thời hạn lưu tối thiểu 5 năm, chờ BA xác nhận theo từng cơ sở."
// The retention period is waiting for the BA to confirm (see SPEC), so the date in the notice below is RETENTION_START_LABEL.

type ExportFormat = 'csv' | 'json';

const FORMATS: { value: ExportFormat; label: string }[] = [
  { value: 'csv', label: 'CSV' },
  { value: 'json', label: 'JSON' },
];

type ChoiceCardProps = {
  role: 'radio' | 'checkbox';
  selected: boolean;
  label: string;
  caption?: string;
  onPress: () => void;
};

/** A 52 px option card of AD-54: a radio for the format, a check box for "Ký số file xuất". Selected is purple with a 2 px border. */
function ChoiceCard({ role, selected, label, caption, onPress }: ChoiceCardProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={caption ? `${label}. ${caption}` : label}
      accessibilityState={role === 'radio' ? { selected } : { checked: selected }}
      onPress={onPress}
      style={[styles.choice, selected ? styles.choiceSelected : styles.choiceOff]}>
      {role === 'radio' ? (
        <View style={[styles.radio, selected ? styles.radioOn : styles.radioOff]} />
      ) : (
        <View style={[styles.box, selected && styles.boxOn]}>
          {selected ? (
            <ThemedText themeColor="onPrimary" style={styles.tick}>
              ✓
            </ThemedText>
          ) : null}
        </View>
      )}
      <View style={styles.choiceText}>
        <ThemedText style={[styles.choiceLabel, { fontWeight: selected ? 600 : 400 }]}>{label}</ThemedText>
        {caption ? (
          <ThemedText themeColor="inkSecondary" style={styles.choiceCaption}>
            {caption}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

/** AD-54 "Xuất nhật ký": asks for the events of the current filter as a file. The reason is required. */
function AdminLogsExportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { filter } = useAuditFilter();
  const description = describeFilter(filter);
  const count = useAdminResource(() => countAuditEvents(filter));

  const [format, setFormat] = useState<ExportFormat>('csv');
  const [reason, setReason] = useState('');
  const [reasonFocused, setReasonFocused] = useState(false);
  // Ticked at first, as the design draws it.
  const [signed, setSigned] = useState(true);
  const operation = useAdminOperation(() => requestAuditExport({ filter, format, reason, signed }));

  const filterText = [description.actions, description.roles].filter(Boolean).join(' · ');
  const countText = count.state.kind === 'ready' ? formatInt(count.state.data) : '—';
  // ASSUMPTION: only the custom range reaches past the retention limit, so only it shows the notice.
  const beyondRetention = filter.range === 'custom';
  const canSend = reason.trim() !== '' && operation.phase !== 'running' && operation.phase !== 'success';
  const needsAuditor = operation.phase === 'success' && operation.result?.needsAuditorApproval === true;

  return (
    <AuthBackground>
      <AdminScreenHeader title="Xuất nhật ký" onBack={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <DetailCard>
            {/* Needs designer sign-off: "Không lọc" is the agent's wording for a filter with no action and no role. */}
            <DetailField label="Bộ lọc" value={filterText || 'Không lọc'} />
            <DetailField label="Khoảng" value={rangeLabel(filter.range)} />
            <DetailField label="Số sự kiện" value={countText} />
          </DetailCard>

          <View style={styles.group}>
            <ThemedText themeColor="inkTertiary" style={styles.section}>
              ĐỊNH DẠNG
            </ThemedText>
            <View style={styles.formats}>
              {FORMATS.map((item) => (
                <View key={item.value} style={styles.flex}>
                  <ChoiceCard role="radio" selected={format === item.value} label={item.label} onPress={() => setFormat(item.value)} />
                </View>
              ))}
            </View>
          </View>

          {beyondRetention ? (
            <View accessibilityRole="alert" style={styles.notice}>
              <View style={styles.noticeTile}>
                <AntIcon name="ExclamationCircleFilled" size={16} color={Colors.warning} />
              </View>
              <View style={styles.noticeText}>
                <ThemedText style={styles.noticeTitle}>Khoảng thời gian vượt thời hạn lưu</ThemedText>
                <ThemedText themeColor="inkSecondary" style={styles.noticeBody}>
                  {`Dữ liệu trước ${RETENTION_START_LABEL} có thể đã lưu trữ lạnh. Xuất phần này cần Auditor duyệt.`}
                </ThemedText>
              </View>
            </View>
          ) : null}

          <View style={styles.reason}>
            <ThemedText themeColor="inkSecondary" style={styles.reasonLabel}>
              Lý do <ThemedText themeColor="error" style={styles.reasonLabel}>*</ThemedText>
            </ThemedText>
            {/* The design shows "Báo cáo thanh tra quý IV" as a filled example; the field starts empty. */}
            <TextInput
              accessibilityLabel="Lý do (bắt buộc)"
              value={reason}
              onChangeText={setReason}
              onFocus={() => setReasonFocused(true)}
              onBlur={() => setReasonFocused(false)}
              multiline
              textAlignVertical="top"
              style={[styles.reasonInput, reasonFocused && styles.reasonInputFocused]}
            />
          </View>

          <ChoiceCard
            role="checkbox"
            selected={signed}
            label="Ký số file xuất"
            caption="Dùng chứng thư của tài khoản quản trị"
            onPress={() => setSigned((value) => !value)}
          />

          {/* `detail` is the agent's wording: AD-54 draws no result for the request. */}
          <OperationStatus operation={operation} detail="Yêu cầu xuất nhật ký" />
          {needsAuditor ? (
            // Agent's wording, taken from the notice "Xuất phần này cần Auditor duyệt." of AD-54.
            <View style={styles.approval}>
              <AntIcon name="InfoCircleFilled" size={16} color={Colors.info} />
              <ThemedText style={styles.approvalText}>Cần Auditor duyệt</ThemedText>
            </View>
          ) : null}
        </ScrollView>

        <View style={[styles.actions, { paddingBottom: 8 + insets.bottom }]}>
          <Button
            shape="pill"
            label="Gửi yêu cầu xuất"
            disabled={!canSend}
            loading={operation.phase === 'running'}
            onPress={() => {
              void operation.run();
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  group: {
    gap: 8,
  },
  section: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  formats: {
    flexDirection: 'row',
    gap: 10,
  },
  // Design: min height 52, radius 14, padding 12 14, gap 12.
  choice: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  choiceSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  choiceOff: {
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  choiceText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  choiceLabel: {
    fontSize: 15,
    lineHeight: 22,
  },
  choiceCaption: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  // Design: a 22 px circle; selected has a 7 px purple ring around a white dot.
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.background,
  },
  radioOn: {
    borderWidth: 7,
    borderColor: Colors.primary,
  },
  radioOff: {
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  boxOn: {
    borderWidth: 0,
    backgroundColor: Colors.primary,
  },
  tick: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: 700,
  },
  // Design: white card, 1 px border of the warning colour, radius 16, padding 14, gap 10, a faint orange shadow.
  notice: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
    shadowColor: Colors.warningCardShadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 7,
    elevation: 1,
  },
  noticeTile: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.warningSoft,
  },
  noticeText: {
    flex: 1,
    gap: 4,
  },
  noticeTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  noticeBody: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  reason: {
    gap: 6,
  },
  reasonLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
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
    fontWeight: 400,
  },
  reasonInputFocused: {
    borderColor: Colors.primary,
  },
  approval: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  approvalText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  // Design: padding 12 24 8, transparent with no line (the design's colour mode; only its mono mode draws white and a line).
  actions: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminLogsExportScreen, 'Xuất nhật ký');

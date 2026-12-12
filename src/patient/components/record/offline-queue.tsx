import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { OfflineNotice } from '@/patient/components/offline-notice';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import type { IntakeBranch } from '@/patient/logic/branching';
import { SECTIONS } from '@/patient/logic/record/flow';
import { useRecordDraft, type SaveStatus } from '@/patient/logic/record/record-draft';
import { STEPS } from '@/patient/logic/record/steps';
import type { Question } from '@/patient/logic/record/types';

/** "TUỔI KHỞI PHÁT" is the caption of a field in the schema; the sync list writes it as the design does: "Tuổi khởi phát". */
function sentenceCase(text: string): string {
  return text === text.toUpperCase() ? text.charAt(0) + text.slice(1).toLowerCase() : text;
}

function findQuestion(questions: Question[], id: string): Question | undefined {
  for (const question of questions) {
    if (question.id === id) {
      return question;
    }
    for (const children of Object.values(question.children ?? {})) {
      const found = findQuestion(children, id);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

/**
 * "B.5 Tuổi khởi phát": the section code and the name of the question, read from the schema. An id the schema does not hold (the
 * "done" mark of a section, a field of a screen written by hand) shows the section code and name from the section map.
 */
export function queueItemLabel(branch: IntakeBranch, id: string): string {
  const sectionId = id.split('.')[0];
  const section = SECTIONS[branch].find((item) => item.id === sectionId);
  const question = STEPS.filter((step) => step.branch === branch && step.section === sectionId)
    .map((step) => findQuestion(step.questions, id))
    .find((found) => found !== undefined);
  if (!section) {
    return id;
  }
  return `${section.label} ${question?.label ? sentenceCase(question.label) : section.name}`;
}

const STATUS_TEXT: Record<SaveStatus, string> = {
  queued: 'Lưu trên máy',
  saving: 'Đang lưu',
  saved: 'Đã lưu',
  failed: 'Lỗi lưu',
};

const STATUS_COLOR: Record<SaveStatus, string> = {
  queued: Colors.tagGoldText,
  saving: Colors.info,
  saved: Colors.success,
  failed: Colors.error,
};

/**
 * BN-72: on top of a record step while the phone is offline ("Đang ngoại tuyến") and while answers wait to be stored ("Chờ đồng bộ ·
 * n mục"), each with its save state; "Lỗi lưu" has "Thử lại". Shows nothing when online and nothing waits.
 */
export function OfflineQueue() {
  const { branch, online, pending, status, retry } = useRecordDraft();
  if (online && pending.length === 0) {
    return null;
  }

  const waiting = pending.filter((id) => status[id] !== 'saved').length;

  return (
    <View style={styles.wrap}>
      {online ? null : (
        <OfflineNotice title="Đang ngoại tuyến" message="Câu trả lời lưu trên máy (đã mã hoá) và gửi khi có mạng." />
      )}
      {pending.length > 0 ? (
        <View style={styles.card}>
          <View style={styles.head}>
            <View style={styles.tile}>
              <AntIcon name="SyncOutlined" size={16} color={Colors.tagGoldText} />
            </View>
            {/* ASSUMPTION: "Đã đồng bộ" once every item is stored; the design only draws the waiting list. */}
            <ThemedText style={styles.title}>
              {waiting > 0 ? 'Chờ đồng bộ' : 'Đã đồng bộ'} · {waiting > 0 ? waiting : pending.length} mục
            </ThemedText>
          </View>
          {pending.map((id) => {
            const state = status[id] ?? 'queued';
            return (
              <View key={id} style={styles.row}>
                <ThemedText numberOfLines={1} style={styles.label}>
                  {queueItemLabel(branch, id)}
                </ThemedText>
                <ThemedText style={[styles.state, { color: STATUS_COLOR[state] }]}>{STATUS_TEXT[state]}</ThemedText>
                {state === 'failed' ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Thử lại" hitSlop={8} onPress={() => retry(id)}>
                    <ThemedText themeColor="primary" style={styles.state}>
                      Thử lại
                    </ThemedText>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: the bar and the card are 14 apart, like the screen's own gap.
  wrap: {
    gap: 14,
  },
  card: {
    gap: 4,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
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
    backgroundColor: Colors.tagGoldBg,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  label: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 400,
  },
  state: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 600,
  },
});

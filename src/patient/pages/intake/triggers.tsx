import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SimilarReaction, TriggerGroup } from '@/patient/api/intake';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { CapsulesIllustration } from '@/shared/components/auth/illustrations/capsules';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { BnToggle } from '@/patient/components/bn-toggle';
import { IntakeHeader } from '@/patient/components/intake-header';
import { TriggerGroupCard } from '@/patient/components/trigger-group-card';
import { RecordTag } from '@/shared/components/records/record-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import type { ThemeColor } from '@/shared/constants/theme';
import { branchFor } from '@/patient/logic/branching';
import { useAutosave, useIntakeDraft } from '@/patient/logic/intake-draft';
import { intakeProgress } from '@/patient/logic/intake-progress';
import { mockOnlyScreen } from '@/patient/logic/mock-only';

type GroupSpec = {
  id: TriggerGroup;
  title: string;
  icon: AntIconName;
  tile: { background: ThemeColor; ink: ThemeColor };
  placeholder: string;
};

// The prompts of "Thuốc", "Côn trùng đốt / chích" and "Yếu tố khác" are the design's. The design draws "Thức ăn" ticked with a sample
// answer and no prompt, so its prompt is drafted by the agent (needs designer sign-off).
const GROUPS: readonly GroupSpec[] = [
  {
    id: 'food',
    title: 'Thức ăn',
    icon: 'ShopOutlined',
    tile: { background: 'peachSoft', ink: 'peachInk' },
    placeholder: 'Tên thức ăn và thời gian từ lúc ăn…',
  },
  {
    id: 'drug',
    title: 'Thuốc',
    icon: 'MedicineBoxOutlined',
    tile: { background: 'primarySoft', ink: 'primary' },
    placeholder: 'Tên thuốc và thời gian từ lúc dùng…',
  },
  {
    id: 'insect',
    title: 'Côn trùng đốt / chích',
    icon: 'BugOutlined',
    tile: { background: 'successSoft', ink: 'success' },
    placeholder: 'Loại và thời gian từ lúc bị đốt…',
  },
  {
    id: 'other',
    title: 'Yếu tố khác',
    icon: 'ExperimentOutlined',
    tile: { background: 'tagCyanBg', ink: 'tagCyanText' },
    placeholder: 'Mỹ phẩm, hoá chất, phấn hoa…',
  },
];

const SIMILAR: readonly { value: SimilarReaction; label: string }[] = [
  { value: 'yes', label: 'Có' },
  { value: 'no', label: 'Không' },
  { value: 'unknown', label: 'Không rõ' },
];

/**
 * BN-17 (P1): step 3/4, which factor the patient suspects. Each group ticked opens a field to say which one and when. The step is
 * shared by both branches; the tag names the record section ("BA CẤP 3.1"; ASSUMPTION [Unverified]: "BA MẠN 3.1" for branch B).
 */
function TriggersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update } = useIntakeDraft();

  useAutosave(draft);

  const ticked = GROUPS.filter((group) => draft.triggers[group.id] !== undefined);
  const canContinue = ticked.length === 0 || draft.similarReaction !== undefined;
  const branch = branchFor(draft.over6Weeks === true);

  function toggle(id: TriggerGroup) {
    update((current) => {
      const next = { ...current.triggers };
      if (next[id] === undefined) {
        next[id] = '';
      } else {
        delete next[id];
      }
      return { triggers: next };
    });
  }

  return (
    <AuthBackground>
      <IntakeHeader
        {...intakeProgress('triggers', draft)}
        illustration={<CapsulesIllustration size={66} />}
      />
      {/* On Android the window already shrinks above the keyboard, so `padding` there would count the keyboard twice and squeeze the content. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.block}>
            <RecordTag label={branch === 'A' ? 'BA CẤP 3.1' : 'BA MẠN 3.1'} tone="purple" />
            <ThemedText accessibilityRole="header" style={styles.title}>
              Yếu tố nào bạn nghi ngờ gây ra đợt này?
            </ThemedText>
          </View>

          <View style={styles.groups}>
            {GROUPS.map((group) => (
              <TriggerGroupCard
                key={group.id}
                title={group.title}
                icon={group.icon}
                tile={group.tile}
                placeholder={group.placeholder}
                selected={draft.triggers[group.id] !== undefined}
                detail={draft.triggers[group.id] ?? ''}
                onToggle={() => toggle(group.id)}
                onChangeDetail={(text) => update((current) => ({ triggers: { ...current.triggers, [group.id]: text } }))}
              />
            ))}
          </View>

          {ticked.length > 0 ? (
            <>
              <ThemedText accessibilityRole="header" style={styles.title}>
                Bạn đã từng phản ứng tương tự với yếu tố này chưa?
              </ThemedText>
              <BnToggle
                accessibilityLabel="Đã từng phản ứng tương tự"
                options={SIMILAR}
                value={draft.similarReaction}
                onChange={(similarReaction) => update({ similarReaction })}
              />
            </>
          ) : null}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
          <Button shape="pill" label="Tiếp tục" disabled={!canContinue} onPress={() => router.push('/intake/history')} />
        </View>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  block: {
    gap: 6,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  groups: {
    gap: 10,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(TriggersScreen, 'Khai báo bệnh án');

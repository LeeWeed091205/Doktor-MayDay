import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Folder3D } from '@/shared/components/flat-records/folder-3d';
import { PatientCodeTag, RecordCodeTag } from '@/shared/components/flat-records/record-tags';
import { RP, type RecordTone } from '@/shared/components/flat-records/record-palette';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';

const LOOK: Record<RecordTone, { stripe: string; border: string; avatar: string; avatarText: string }> = {
  purple: { stripe: RP.purple, border: RP.purpleBorder, avatar: RP.purpleSoft, avatarText: RP.purpleDeep },
  orange: { stripe: RP.orange, border: RP.orangeBorder, avatar: RP.orangeSoft, avatarText: RP.orangeText },
  grey: { stripe: '#6F6C85', border: RP.greyBorder, avatar: RP.grey, avatarText: RP.greyText },
};

type RecordListCardProps = {
  patientName: string;
  initials: string;
  tone: RecordTone;
  /** The type tag, under the name. */
  tags: ReactNode;
  /** The status tag, at the foot beside the record code. */
  status: ReactNode;
  recordCode: string;
  /** "Mã BN 2". */
  patientCode: string;
  onPress: () => void;
};

/**
 * One record of the list (D1): a flat 18 px card with a colour bar at the left, the little 3D folders poking out of the top
 * right corner, the patient's initials and name, the tags, and the record and patient codes at the foot.
 */
export function RecordListCard({ patientName, initials, tone, tags, status, recordCode, patientCode, onPress }: RecordListCardProps) {
  const look = LOOK[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mở hồ sơ ${patientName}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { borderColor: look.border }, pressed && styles.pressed]}>
      <View pointerEvents="none" style={[styles.stripe, { backgroundColor: look.stripe }]} />
      <View style={styles.folder}>
        <Folder3D tone={tone} />
      </View>
      <View style={styles.top}>
        <View style={[styles.avatar, { backgroundColor: look.avatar }]}>
          <ThemedText style={[styles.avatarText, { color: look.avatarText }]}>{initials}</ThemedText>
        </View>
        <View style={styles.identity}>
          <ThemedText numberOfLines={2} style={styles.name}>
            {patientName}
          </ThemedText>
          <View style={styles.tags}>{tags}</View>
        </View>
        <View style={styles.chevron}>
          <AntIcon name="RightOutlined" size={14} color={RP.purple} />
        </View>
      </View>
      <View style={styles.footer}>
        <View style={styles.codes}>
          {/* The status tag keeps free room above it for its picture; the code tag sits on the same bottom line. */}
          <View style={styles.codeTag}>
            <RecordCodeTag code={recordCode} />
          </View>
          {status}
        </View>
        <PatientCodeTag label={patientCode} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    paddingVertical: 14,
    paddingLeft: 22,
    paddingRight: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  pressed: {
    opacity: 0.85,
  },
  stripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 5,
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
  },
  // Pokes 30 px out of the card, over the gap above it (the list leaves room for it).
  folder: {
    position: 'absolute',
    top: -30,
    right: 18,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
  },
  avatar: {
    alignSelf: 'flex-start',
    width: 66,
    height: 66,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  identity: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: 700,
    color: RP.ink,
  },
  // No gap: the status tag already keeps 10 px free above it for its picture, which is the space between the two tags.
  tags: {
    gap: 0,
    alignItems: 'flex-start',
  },
  // Sits at the bottom of the top row, not centred on it.
  chevron: {
    alignSelf: 'flex-end',
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: RP.chipBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  // Record code and status side by side; the patient code stays at the right.
  codes: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  codeTag: {
    alignSelf: 'flex-end',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: 8,
    rowGap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: RP.chipBorder,
  },
});

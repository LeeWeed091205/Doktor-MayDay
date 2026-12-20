import { Pressable, StyleSheet, View } from 'react-native';

import { EXAM_STATUS_LABEL, type ExamSummary } from '@/doctor/api/exams';
import { DateTile3D, TILE_WIDTH } from '@/shared/components/flat-records/date-tile-3d';
import { formatDay } from '@/doctor/components/medical-record/dates';
import { RP } from '@/shared/components/flat-records/record-palette';
import { TagIcon } from '@/shared/components/flat-records/status-tag';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const CARD_PADDING = 16;
const INFO_ICON = '#7A76A0';

/** "Thứ Ba" for 'YYYY-MM-DD'; '' for anything else. The weekday is worked out from the day of the visit. */
function weekdayOf(date: string | null): string {
  const match = date ? /^(\d{4})-(\d{2})-(\d{2})/.exec(date) : null;
  return match ? WEEKDAY[new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getDay()] : '';
}

type VisitCardProps = {
  exam: ExamSummary;
  /** The newest visit: orange date tile and the "Mới nhất" tag. */
  latest: boolean;
  /** Position in the list, so the date tiles do not float in step. */
  index: number;
  onPress: () => void;
};

/**
 * One visit: the 3D date tile, "Lần N" with the weekday and date, the clinic and the doctor on a line each, and a ">" box.
 * The whole card is one button.
 */
export function VisitCard({ exam, latest, index, onPress }: VisitCardProps) {
  const title = exam.visitNumber != null ? `Lần ${exam.visitNumber}` : 'Phiên khám';
  const day = formatDay(exam.date);
  const when = [weekdayOf(exam.date), day].filter(Boolean).join(' · ');
  const doctor = exam.doctorName ? `BS. ${exam.doctorName}` : '';
  const status = exam.status ? EXAM_STATUS_LABEL[exam.status] : '';
  const label = [title, day, status, exam.clinicName, doctor].filter(Boolean).join(', ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <DateTile3D date={exam.date ?? ''} latest={latest} phase={index} />
      <View style={styles.text}>
        <View style={styles.head}>
          <ThemedText style={styles.title}>{title}</ThemedText>
          {latest ? (
            <View style={styles.newest}>
              <ThemedText style={styles.newestText}>Mới nhất</ThemedText>
            </View>
          ) : null}
          {status ? (
            <View style={[styles.status, exam.status === 'completed' ? styles.statusDone : styles.statusDraft]}>
              <ThemedText style={[styles.statusText, { color: exam.status === 'completed' ? Colors.success : RP.purple }]}>{status}</ThemedText>
            </View>
          ) : null}
        </View>
        {when ? (
          <ThemedText style={styles.when}>{when}</ThemedText>
        ) : null}
        {exam.clinicName ? (
          <View style={styles.info}>
            <TagIcon name="hospital" color={INFO_ICON} size={15} />
            <ThemedText numberOfLines={1} style={styles.infoText}>
              {exam.clinicName}
            </ThemedText>
          </View>
        ) : null}
        {doctor ? (
          <View style={styles.info}>
            <TagIcon name="person" color={INFO_ICON} size={15} />
            <ThemedText numberOfLines={1} style={styles.infoText}>
              {doctor}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <View style={styles.chevron}>
        <AntIcon name="RightOutlined" size={13} color={RP.purple} />
      </View>
    </Pressable>
  );
}

/** A dotted line, 18 px high, in line with the centre of the date tiles: it joins a card to the one below. */
function Connector() {
  return (
    <View pointerEvents="none" style={styles.connector}>
      {[0, 1, 2].map((dash) => (
        <View key={dash} style={styles.dash} />
      ))}
    </View>
  );
}

type VisitTimelineProps = {
  exams: ExamSummary[];
  onOpen: (exam: ExamSummary) => void;
};

/** The visits, newest first, joined by a dotted line; the last card has none under it. */
export function VisitTimeline({ exams, onOpen }: VisitTimelineProps) {
  const sorted = [...exams].sort(
    (a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')) || (b.visitNumber ?? 0) - (a.visitNumber ?? 0),
  );
  return (
    <View>
      {sorted.map((exam, index) => (
        <View key={exam.id}>
          <VisitCard exam={exam} latest={index === 0} index={index} onPress={() => onOpen(exam)} />
          {index < sorted.length - 1 ? <Connector /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: CARD_PADDING,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EEEAF6',
    backgroundColor: '#FFFFFF',
  },
  pressed: {
    borderColor: RP.purpleBorder,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
    color: RP.ink,
  },
  newest: {
    paddingVertical: 1,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: RP.orange,
  },
  newestText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 700,
    color: RP.ink,
  },
  status: {
    paddingVertical: 1,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusDone: {
    backgroundColor: Colors.successSoft,
  },
  statusDraft: {
    backgroundColor: Colors.primarySoft,
  },
  statusText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 700,
  },
  when: {
    fontSize: 13,
    lineHeight: 20,
    color: '#6A6785',
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: '#55536A',
  },
  chevron: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: RP.chipBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  // Centred on the date tile: the card padding plus half the tile, minus half the 2 px line.
  connector: {
    height: 18,
    marginLeft: CARD_PADDING + TILE_WIDTH / 2 - 1,
    width: 2,
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  dash: {
    width: 2,
    height: 4,
    borderRadius: 1,
    backgroundColor: '#C9C0EE',
  },
});

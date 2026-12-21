import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { formatDay } from '@/doctor/components/medical-record/dates';
import { RecordStatusTag } from '@/doctor/components/medical-record/record-status-tag';
import { openRecordOf, type MyRecordItem, type MyRecordList } from '@/patient/api/my-records';
import { Routes } from '@/routes';
import { RecordListCard } from '@/shared/components/flat-records/record-list-card';
import { RecordTypeTag, recordTone } from '@/shared/components/flat-records/record-tags';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';

/** The short word in the card's square: the patient reads "Mạn" or "Cấp", not the codes. */
function typeWord(item: MyRecordItem): string {
  if (item.type === 'MAN') return 'Mạn';
  if (item.type === 'CAP') return 'Cấp';
  return 'HS';
}

/** "Khám gần nhất 14/12/2026 · BS. Nguyễn Văn An" */
function latestLine(item: MyRecordItem): string {
  const day = formatDay(item.latestExamDate);
  return [day ? `Khám gần nhất ${day}` : '', item.doctorName ? `BS. ${item.doctorName}` : ''].filter(Boolean).join(' · ');
}

/**
 * P11 with the backend (task 6.6): one flat card per record, as the doctor's list draws them, opening P12. With no open record
 * the patient can create one (task 7.17).
 */
export function MyRecordCards({ list }: { list: MyRecordList }) {
  const router = useRouter();
  const { items } = list;

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <MedicalRecordIllustration size={195} style={styles.picture} />
        <ThemedText accessibilityRole="header" style={styles.emptyTitle}>
          Bạn chưa có hồ sơ nào
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.emptyText}>
          Bắt đầu khai báo để bác sĩ có thông tin trước buổi khám.
        </ThemedText>
        <View style={styles.start}>
          <Button shape="pill" elevated label="Bắt đầu khai báo" onPress={() => router.push(Routes.patient.newRecord)} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {items.map((item) => {
        const tone = recordTone(item.type);
        const latest = latestLine(item);
        return (
          <RecordListCard
            key={item.id}
            patientName={item.title}
            initials={typeWord(item)}
            tone={tone}
            tags={
              <>
                <RecordTypeTag type={item.type} tone={tone} fontSize={13} />
                {latest ? (
                  <ThemedText themeColor="inkSecondary" style={styles.latest}>
                    {latest}
                  </ThemedText>
                ) : null}
              </>
            }
            status={<RecordStatusTag status={item.status} />}
            recordCode={`HS-${item.id}`}
            patientCode={item.examCount === 0 ? 'Chưa có phiên khám' : `${item.examCount} lần khám`}
            onPress={() => router.push(Routes.patient.myRecord(item.id))}
          />
        );
      })}
      {openRecordOf(list) ? null : (
        <Button shape="pill" variant="secondary" label="Khai báo đợt bệnh mới" onPress={() => router.push(Routes.patient.newRecord)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Room above each card for the folders that poke 30 px out of its top.
  list: {
    gap: 42,
    paddingTop: 30,
  },
  latest: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 18,
  },
  empty: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 48,
    paddingHorizontal: 8,
  },
  start: {
    alignSelf: 'stretch',
    marginTop: 12,
  },
  // Design: the picture is turned -8 degrees, as on the mock's empty state.
  picture: {
    transform: [{ rotate: '-8deg' }],
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  emptyText: {
    maxWidth: 300,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
    textAlign: 'center',
  },
});

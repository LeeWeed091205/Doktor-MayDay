import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getStimulationSession } from '@/nurse/api/records';
import { text, yesNo } from '@/nurse/logic/labels';
import { DetailField } from '@/admin/components/detail-field';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/**
 * The stimulation test of one visit (`GET .../stimulation-test-session`): the washout of antihistamine and corticosteroid, then
 * one card per test with its result and the NRS scores. The backend lets the nurse role write this (PUT and POST on the same
 * path) but this screen only reads for now.
 */
export default function NurseStimulationScreen() {
  const router = useRouter();
  const { id, record } = useLocalSearchParams<{ id: string; record: string }>();
  const session = useAdminResource(() => getStimulationSession(record, id));

  return (
    <AuthBackground>
      <AdminScreenHeader title="Test kích thích" subtitle={`Lần khám ${id}`} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView
          resource={session}
          isEmpty={(data) => data === null}
          emptyTitle="Chưa có test kích thích"
          errorTitle="Không tải được test kích thích">
          {(data) =>
            data ? (
              <>
                <View style={styles.card}>
                  <DetailField label="Đã ngừng kháng histamin" value={yesNo(data.antihistamine_discontinued)} />
                  <DetailField label="Số ngày ngừng kháng histamin" value={text(data.antihistamine_discontinuation_days)} />
                  <DetailField label="Đã ngừng corticoid" value={yesNo(data.corticosteroid_discontinued)} />
                  <DetailField label="Số ngày ngừng corticoid" value={text(data.corticosteroid_discontinuation_days)} />
                </View>
                <ThemedText themeColor="inkTertiary" style={styles.section}>
                  Kết quả ({data.results.length})
                </ThemedText>
                {data.results.map((result) => (
                  <View key={result.stimulation_test_result_id} style={styles.card}>
                    <DetailField label="Loại test" value={text(result.test_type_name ?? result.other_trigger_name)} />
                    <DetailField label="Kết quả" value={text(result.result)} />
                    <DetailField
                      label="Ngưỡng"
                      value={result.numeric_threshold !== null ? `${result.numeric_threshold} ${text(result.unit)}` : text(result.text_threshold)}
                    />
                    <DetailField label="Ngứa (NRS)" value={text(result.itch_nrs_score)} />
                    <DetailField label="Đau (NRS)" value={text(result.pain_nrs_score)} />
                    <DetailField label="Rát (NRS)" value={text(result.burning_nrs_score)} />
                  </View>
                ))}
              </>
            ) : null
          }
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, paddingTop: 6, paddingHorizontal: 24, paddingBottom: 16 },
  card: { paddingVertical: 4, paddingHorizontal: 14, borderRadius: 14, backgroundColor: Colors.placeholderFill },
  section: { marginTop: 8, fontSize: 13, lineHeight: 20, fontWeight: 600 },
});

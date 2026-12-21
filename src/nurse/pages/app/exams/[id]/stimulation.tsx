import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getStimulationTest } from '@/nurse/api/records';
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
  const test = useAdminResource(() => getStimulationTest(record, id));

  return (
    <AuthBackground>
      <AdminScreenHeader title="Test kích thích" subtitle={`Lần khám ${id}`} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView
          resource={test}
          isEmpty={(data) => data.session === null}
          emptyTitle="Chưa có test kích thích"
          errorTitle="Không tải được test kích thích">
          {({ session, results }) =>
            session ? (
              <>
                <View style={styles.card}>
                  <DetailField label="Đã ngừng kháng histamin" value={yesNo(session.antihistamine_discontinued)} />
                  <DetailField label="Số ngày ngừng kháng histamin" value={text(session.antihistamine_discontinuation_days)} />
                  <DetailField label="Đã ngừng corticoid" value={yesNo(session.corticosteroid_discontinued)} />
                  <DetailField label="Số ngày ngừng corticoid" value={text(session.corticosteroid_discontinuation_days)} />
                </View>
                <ThemedText themeColor="inkTertiary" style={styles.section}>
                  Kết quả ({results.length})
                </ThemedText>
                {results.map((result) => (
                  <View key={result.id} style={styles.card}>
                    <DetailField label="Loại test" value={result.title} />
                    <DetailField label="Kết quả" value={text(result.meta)} />
                    <DetailField label="Ngứa (NRS)" value={text(result.data.itch_nrs_score)} />
                    <DetailField label="Đau (NRS)" value={text(result.data.pain_nrs_score)} />
                    <DetailField label="Rát (NRS)" value={text(result.data.burning_nrs_score)} />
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

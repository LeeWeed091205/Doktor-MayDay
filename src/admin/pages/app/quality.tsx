import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { formatDelta, formatPercent } from '@/admin/logic/format';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getDataQuality } from '@/admin/api/overview';
import { BarRow } from '@/admin/components/bar-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { StatTile } from '@/admin/components/stat-tile';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { MicroscopeIllustration } from '@/shared/components/auth/illustrations/microscope';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

// ASSUMPTION [Inference]: the design colours the bar by how bad the rate is (1 % green, 6 % and 9 % purple, 12 % orange,
// 18 % red) but gives no thresholds. These cut-offs reproduce the five bars of AD-11.
function sectionColor(percent: number): string {
  if (percent < 5) {
    return Colors.chartGreen;
  }
  if (percent < 10) {
    return Colors.primary;
  }
  if (percent < 15) {
    return Colors.worklistPendingDot;
  }
  return Colors.error;
}

/** AD-11 "Chất lượng dữ liệu": missing and invalid rates, missing rate by form section, and the most missed fields. */
function AdminQualityScreen() {
  const router = useRouter();
  const resource = useAdminResource(getDataQuality);
  const quality = resource.state.kind === 'ready' ? resource.state.data : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Chất lượng dữ liệu"
        subtitle={quality?.rangeLabel}
        illustration={<MicroscopeIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* The data is a report and always has figures, so `isEmpty` is not given. `errorTitle` is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được dữ liệu">
          {(data) => (
            <>
              <View style={styles.tiles}>
                <StatTile
                  tone="green"
                  label="Thiếu trường"
                  value={formatPercent(data.missing.percent)}
                  caption={`${formatDelta(data.missing.delta)} so tuần trước`}
                />
                <StatTile
                  tone="amber"
                  label="Lỗi kiểm tra"
                  value={formatPercent(data.invalid.percent)}
                  caption={`${formatDelta(data.invalid.delta)} so tuần trước`}
                />
              </View>

              <View style={[styles.card, styles.cardWide]}>
                <ThemedText accessibilityRole="header" style={styles.cardTitle}>
                  Tỉ lệ thiếu theo phần
                </ThemedText>
                {data.bySection.map((line) => (
                  <BarRow key={line.label} label={line.label} percent={line.percent} color={sectionColor(line.percent)} />
                ))}
              </View>

              <View style={[styles.card, styles.cardNarrow]}>
                <ThemedText accessibilityRole="header" style={styles.cardTitle}>
                  Trường thiếu nhiều nhất
                </ThemedText>
                {data.topFields.map((line) => (
                  <BarRow key={line.label} label={line.label} percent={line.percent} color={Colors.error} monospace showBar={false} />
                ))}
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  tiles: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardWide: {
    gap: 14,
  },
  cardNarrow: {
    gap: 10,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});

export default mockOnlyScreen(AdminQualityScreen, 'Chất lượng dữ liệu');

import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { formatInt, formatPercent } from '@/admin/logic/format';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getCdssKpi } from '@/admin/api/overview';
import { BarRow } from '@/admin/components/bar-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { StatTile } from '@/admin/components/stat-tile';
import { AdminResourceView } from '@/admin/components/states';
import { AiAssistantIllustration } from '@/shared/components/attachments/illustrations/ai-assistant';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

// Colours of the three endotype segments, in the order of the data: Type I, Type IIb, Chưa phân (the grey of "undecided").
const ENDOTYPE_COLORS = [Colors.primary, Colors.accent, Colors.tagDefaultBorder];

/** Share of `part` in `total`, a whole number from 0 to 100. */
function share(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/** AD-13 "CDSS & nghiên cứu" (P2): alert rate, estimated false positives, CSU endotype split and the Edge-CV photo gate. */
function AdminCdssScreen() {
  const router = useRouter();
  const resource = useAdminResource(getCdssKpi);
  const kpi = resource.state.kind === 'ready' ? resource.state.data : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="CDSS & nghiên cứu"
        subtitle={kpi?.monthLabel}
        illustration={<AiAssistantIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* KPIs always have figures, so `isEmpty` is not given. `errorTitle` is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được dữ liệu">
          {(data) => (
            <>
              <View style={styles.tiles}>
                <StatTile
                  tone="primary"
                  label="Tỉ lệ cảnh báo"
                  value={formatPercent(data.alertRate.percent)}
                  caption={`trên ${formatInt(data.alertRate.records)} bệnh án`}
                />
                <StatTile
                  tone="amber"
                  label="Ước tính dương tính giả"
                  value={formatPercent(data.falsePositive.percent, 0)}
                  caption="cần BS đánh giá"
                />
              </View>

              <View style={styles.card}>
                <ThemedText accessibilityRole="header" style={styles.cardTitle}>
                  Phân nhóm endotype CSU
                </ThemedText>
                {/* The design draws one stacked bar with a legend, not three bars. The legend carries the numbers. */}
                <View style={styles.stack}>
                  {data.endotypes.map((type, index) => (
                    <View
                      key={type.label}
                      style={{ width: `${type.percent}%`, backgroundColor: ENDOTYPE_COLORS[index % ENDOTYPE_COLORS.length] }}
                    />
                  ))}
                </View>
                <View style={styles.legend}>
                  {data.endotypes.map((type, index) => (
                    <View key={type.label} style={styles.legendItem}>
                      <View style={[styles.swatch, { backgroundColor: ENDOTYPE_COLORS[index % ENDOTYPE_COLORS.length] }]} />
                      <ThemedText style={styles.legendText}>{`${type.label} · ${formatPercent(type.percent, 0)}`}</ThemedText>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.card}>
                <ThemedText accessibilityRole="header" style={styles.cardTitle}>
                  Ảnh qua Edge-CV Quality Gate
                </ThemedText>
                <BarRow
                  label="Đạt chất lượng"
                  percent={share(data.edgeCv.passed, data.edgeCv.total)}
                  valueLabel={`${formatInt(data.edgeCv.passed)} / ${formatInt(data.edgeCv.total)}`}
                  color={Colors.chartGreen}
                />
                <BarRow
                  label="Mờ / thiếu sáng"
                  percent={share(data.edgeCv.blurry, data.edgeCv.total)}
                  valueLabel={formatInt(data.edgeCv.blurry)}
                  color={Colors.worklistPendingDot}
                />
                <BarRow
                  label="Sai vùng chụp"
                  percent={share(data.edgeCv.wrongArea, data.edgeCv.total)}
                  valueLabel={formatInt(data.edgeCv.wrongArea)}
                  color={Colors.error}
                />
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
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
    gap: 12,
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  // Design: 14 px high bar, fully rounded, split by the three shares.
  stack: {
    flexDirection: 'row',
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});

export default mockOnlyScreen(AdminCdssScreen, 'CDSS & nghiên cứu');

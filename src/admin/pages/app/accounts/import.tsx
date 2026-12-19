import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import {
  buildErrorRowsCsv,
  importValidCsvRows,
  runCsvDryRun,
  SAMPLE_CSV_FILE_NAME,
  type CsvDryRunResult,
} from '@/admin/api/users';
import { AdminInfoNote } from '@/admin/components/doctor-form';
import { CsvErrorRow } from '@/admin/components/csv-error-row';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

function CountBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <View style={styles.countBlock}>
      <View style={styles.countHead}>
        <ThemedText style={styles.countLabel}>{label}</ThemedText>
        <ThemedText style={[styles.countValue, { color }]}>{`${count} dòng`}</ThemedText>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

/**
 * AD-29 "Nhập CSV lỗi một phần": the dry run of a CSV file (nothing is written), the lines that failed, and a button that imports
 * only the valid lines. The design draws only the screen after the dry run, and the app has no file picker (no
 * `expo-document-picker`), so the screen dry-runs the fixed sample file on open.
 * ASSUMPTION [Inference]: importing needs no reason (the SPEC does not ask for one); the event is still logged.
 * The design remark "Giới hạn số dòng mỗi file chờ chốt." is a note for the BA (open question), so it is not drawn.
 */
function AdminAccountImportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const load = useCallback(() => runCsvDryRun(SAMPLE_CSV_FILE_NAME), []);
  const resource = useAdminResource(load);
  const result = resource.state.kind === 'ready' ? resource.state.data : undefined;

  const [shareFailed, setShareFailed] = useState(false);
  const operation = useAdminOperation(() => importValidCsvRows(SAMPLE_CSV_FILE_NAME));
  const running = operation.phase === 'running';
  const imported = operation.phase === 'success';

  async function downloadErrors(data: CsvDryRunResult) {
    setShareFailed(false);
    try {
      // ASSUMPTION [Unverified]: shared as text because no library writes a file; behaviour on Android is not checked.
      await Share.share({ message: buildErrorRowsCsv(data), title: 'dong-loi.csv' });
    } catch {
      setShareFailed(true);
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Nhập danh sách bác sĩ"
        subtitle={result ? `${result.fileName} · ${result.totalRows} dòng` : undefined}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: AD-29 draws no load error; the title is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không chạy thử được file">
          {(data) => (
            <>
              <View style={styles.card}>
                <View style={styles.cardHead}>
                  <AntIcon name="FileExcelOutlined" size={28} color={Colors.success} />
                  <View style={styles.cardHeadText}>
                    <ThemedText style={styles.cardTitle}>Chạy thử xong</ThemedText>
                    <ThemedText themeColor="textSecondary" style={styles.cardSub}>
                      Chưa ghi dữ liệu nào
                    </ThemedText>
                  </View>
                </View>
                <CountBar label="Hợp lệ" count={data.validRows} total={data.totalRows} color={Colors.chartGreen} />
                <CountBar label="Lỗi" count={data.errors.length} total={data.totalRows} color={Colors.error} />
              </View>

              <View>
                <ThemedText themeColor="inkTertiary" style={styles.sectionTitle}>
                  DÒNG LỖI
                </ThemedText>
                {data.errors.map((error) => (
                  <CsvErrorRow key={error.line} line={error.line} message={error.message} />
                ))}
              </View>

              <AdminInfoNote
                text={`Chỉ nhập ${data.validRows} dòng hợp lệ. ${data.errors.length} dòng lỗi tải về để sửa, không huỷ toàn bộ.`}
              />

              {operation.phase !== 'idle' ? (
                <OperationStatus operation={operation} detail={`Nhập ${data.validRows} dòng hợp lệ`} />
              ) : null}
              {/* Needs designer sign-off: AD-29 draws no share error; this sentence is the agent's wording. */}
              {shareFailed ? (
                <ThemedText themeColor="error" accessibilityLiveRegion="polite" style={styles.shareError}>
                  Không chia sẻ được
                </ThemedText>
              ) : null}
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {result ? (
        <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
          <Button
            label={`Nhập ${result.validRows} dòng hợp lệ`}
            shape="pill"
            loading={running}
            disabled={imported}
            onPress={() => {
              void operation.run();
            }}
          />
          <Button
            label="Tải dòng lỗi"
            shape="pill"
            variant="secondary"
            disabled={running}
            onPress={() => {
              void downloadErrors(result);
            }}
          />
        </View>
      ) : null}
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
  // Design: radius 16, white, 1 px border, padding 14, gap 12.
  card: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardHeadText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  cardSub: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  countBlock: {
    gap: 6,
  },
  countHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  countLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  countValue: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  // Design: bar 8 px high, radius 4, grey track.
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.fillTertiary,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  shareError: {
    fontSize: 13,
    lineHeight: 20,
  },
  // Design: padding 12 24 8, transparent with no line (the design's colour mode; only its mono mode draws white and a line), gap 8 between the two buttons.
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminAccountImportScreen, 'Nhập danh sách bác sĩ');

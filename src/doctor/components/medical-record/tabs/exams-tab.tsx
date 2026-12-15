import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import {
  getExamDetail,
  listExams,
  listPrescriptions,
  type ExamDetail,
  type ExamSummary,
  type PrescriptionInfo,
} from '@/doctor/api/exams';
import { recordCode, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { formatDay } from '@/doctor/components/medical-record/dates';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { TabEmpty } from '@/doctor/components/medical-record/tab-empty';
import { AccordionCard } from '@/doctor/components/records/accordion-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type ExamsTabProps = {
  record: MedicalRecordDetail;
};

type ListState =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown }
  | { kind: 'ready'; exams: ExamSummary[]; prescriptions: PrescriptionInfo[] };

type DetailState = { kind: 'loading' } | { kind: 'error'; error: unknown } | { kind: 'ready'; detail: ExamDetail };

function Fact({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <View style={styles.fact}>
      <ThemedText themeColor="inkTertiary" style={styles.factLabel}>
        {label}
      </ThemedText>
      <ThemedText style={styles.factValue}>{value}</ThemedText>
    </View>
  );
}

function Vital({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.vital}>
      <ThemedText themeColor="primary" style={styles.vitalValue}>
        {value}
      </ThemedText>
      <ThemedText themeColor="inkSecondary" style={styles.vitalLabel}>
        {label}
      </ThemedText>
    </View>
  );
}

/** One exam, read only: what the doctor wrote, the vital signs, the lab results and how many lesions were noted. */
function ExamBody({ state, onRetry }: { state: DetailState | undefined; onRetry: () => void }) {
  if (!state || state.kind === 'loading') {
    return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải phiên khám" />;
  }
  if (state.kind === 'error') return <LoadError title="Không tải được phiên khám" error={state.error} onRetry={onRetry} />;

  const { detail } = state;
  const vitals = detail.vitals;
  const fever =
    detail.hasFever === null ? '' : detail.hasFever ? `Có${detail.feverTemperature === null ? '' : `, ${detail.feverTemperature}°C`}` : 'Không';

  return (
    <View style={styles.body}>
      {detail.summary ? <ThemedText style={styles.summary}>{detail.summary}</ThemedText> : null}
      <View style={styles.facts}>
        <Fact label="Bác sĩ" value={detail.doctor} />
        <Fact label="Phòng khám" value={detail.clinic} />
        <Fact label="Sốt" value={fever} />
        <Fact label="Hẹn tái khám" value={formatDay(detail.followUpDate)} />
        <Fact label="Kế hoạch lần sau" value={detail.nextVisitPlan} />
        <Fact label="Dặn dò" value={detail.instructions} />
      </View>

      {vitals ? (
        <View style={styles.block}>
          <ThemedText accessibilityRole="header" style={styles.blockTitle}>
            Dấu hiệu sinh tồn
          </ThemedText>
          <View style={styles.vitals}>
            {vitals.temperature !== null ? <Vital label="Nhiệt độ" value={`${vitals.temperature}°C`} /> : null}
            {vitals.heartRate !== null ? <Vital label="Mạch" value={`${vitals.heartRate}`} /> : null}
            {vitals.bloodPressure ? <Vital label="Huyết áp" value={vitals.bloodPressure} /> : null}
            {vitals.respiratoryRate !== null ? <Vital label="Nhịp thở" value={`${vitals.respiratoryRate}`} /> : null}
            {vitals.oxygenSaturation !== null ? <Vital label="SpO2" value={`${vitals.oxygenSaturation}%`} /> : null}
          </View>
        </View>
      ) : null}

      {detail.labs.length > 0 ? (
        <View style={styles.block}>
          <ThemedText accessibilityRole="header" style={styles.blockTitle}>
            Cận lâm sàng
          </ThemedText>
          {detail.labs.map((line) => (
            <View key={line.label} style={styles.labRow}>
              <ThemedText themeColor="inkSecondary" style={styles.labLabel}>
                {line.label}
              </ThemedText>
              <ThemedText style={styles.labValue}>{line.value}</ThemedText>
            </View>
          ))}
        </View>
      ) : null}

      {detail.lesionCount > 0 ? (
        <ThemedText themeColor="inkSecondary" style={styles.factLabel}>
          {detail.lesionCount} tổn thương được ghi nhận ở lần khám này.
        </ThemedText>
      ) : null}
    </View>
  );
}

function PrescriptionCard({ prescription }: { prescription: PrescriptionInfo }) {
  return (
    <View style={styles.rx}>
      <View style={styles.rxHead}>
        <ThemedText style={styles.rxDate}>Đơn ngày {formatDay(prescription.date)}</ThemedText>
        {prescription.status ? (
          <View style={styles.rxStatus}>
            <ThemedText themeColor="primary" style={styles.rxStatusText}>
              {prescription.status}
            </ThemedText>
          </View>
        ) : null}
      </View>
      {prescription.items.map((item, index) => (
        <View key={`${item.name}-${index}`} style={styles.rxItem}>
          <ThemedText style={styles.rxName}>{item.name}</ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.factLabel}>
            {[item.dosage, item.duration].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
      ))}
      {prescription.notes ? (
        <ThemedText themeColor="inkSecondary" style={styles.factLabel}>
          {prescription.notes}
        </ThemedText>
      ) : null}
      {prescription.stopNote ? (
        <ThemedText themeColor="inkSecondary" style={styles.factLabel}>
          Ngừng thuốc: {prescription.stopNote}
        </ThemedText>
      ) : null}
    </View>
  );
}

/**
 * D3 "Phiên khám": the exams of the record, each a card that opens in place with what was recorded at that visit (D6), and
 * the record's prescriptions (D6g). Read only: the backend cannot create an exam or a prescription yet.
 */
export function ExamsTab({ record }: ExamsTabProps) {
  const [state, setState] = useState<ListState>({ kind: 'loading' });
  const [open, setOpen] = useState<string>();
  const [details, setDetails] = useState<Record<string, DetailState>>({});

  useEffect(() => {
    let active = true;
    Promise.all([listExams(record.id), listPrescriptions(record.id).catch(() => [])])
      .then(([exams, prescriptions]) => active && setState({ kind: 'ready', exams, prescriptions }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [record.id]);

  function loadDetail(examId: string) {
    setDetails((prev) => ({ ...prev, [examId]: { kind: 'loading' } }));
    getExamDetail(examId)
      .then((detail) => setDetails((prev) => ({ ...prev, [examId]: { kind: 'ready', detail } })))
      .catch((error: unknown) => setDetails((prev) => ({ ...prev, [examId]: { kind: 'error', error } })));
  }

  function toggle(examId: string) {
    setOpen((prev) => (prev === examId ? undefined : examId));
    if (!details[examId]) loadDetail(examId);
  }

  if (state.kind === 'loading') {
    return <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải phiên khám" />;
  }
  if (state.kind === 'error') {
    return <LoadError title="Không tải được phiên khám" error={state.error} />;
  }
  if (state.exams.length === 0 && state.prescriptions.length === 0) {
    return (
      <TabEmpty
        icon="CalendarOutlined"
        title="Chưa có phiên khám"
        text={`Hồ sơ ${recordCode(record.id)} chưa có lần khám nào.`}
      />
    );
  }

  return (
    <View style={styles.tab}>
      <ThemedText themeColor="inkSecondary" style={styles.factLabel}>
        {state.exams.length} lần khám của hồ sơ {recordCode(record.id)}. Bấm vào một lần để xem chi tiết.
      </ThemedText>
      <View style={styles.cards}>
        {state.exams.map((exam) => (
          <AccordionCard
            key={exam.id}
            title={`Lần khám ${exam.visitNumber ?? ''}`.trim()}
            meta={formatDay(exam.date)}
            icon="CalendarOutlined"
            tone="cyan"
            expanded={open === exam.id}
            onToggle={() => toggle(exam.id)}>
            <ExamBody state={details[exam.id]} onRetry={() => loadDetail(exam.id)} />
          </AccordionCard>
        ))}
      </View>

      {state.prescriptions.length > 0 ? (
        <View style={styles.cards}>
          <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
            Đơn thuốc
          </ThemedText>
          {state.prescriptions.map((prescription) => (
            <PrescriptionCard key={prescription.id} prescription={prescription} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 16,
  },
  cards: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 700,
  },
  body: {
    gap: 14,
  },
  summary: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  facts: {
    gap: 10,
  },
  fact: {
    gap: 2,
  },
  factLabel: {
    fontSize: 13,
    lineHeight: 20,
  },
  factValue: {
    fontSize: 15,
    lineHeight: 22,
  },
  block: {
    gap: 8,
  },
  blockTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  vitals: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  vital: {
    minWidth: 92,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  vitalValue: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  vitalLabel: {
    fontSize: 12,
    lineHeight: 18,
  },
  labRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  labLabel: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
  },
  labValue: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 600,
    textAlign: 'right',
  },
  rx: {
    gap: 8,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  rxHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rxDate: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  rxStatus: {
    paddingVertical: 2,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: Colors.primarySoft,
  },
  rxStatusText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  rxItem: {
    gap: 2,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Colors.tagNewBg,
  },
  rxName: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AAS_DAY_MAX, AAS_WEEK_MAX, getAas7Week, type Aas7Week } from '@/doctor/api/aas7';
import { getRedAlertScreenings, type RedAlertScreening } from '@/doctor/api/home-progress';
import { isRecordClosed, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { UasDays } from '@/doctor/components/medical-record/uas7-days';
import { FileViewer, type ViewerFile } from '@/doctor/components/medical-record/file-viewer';
import { getPatient, type Patient } from '@/doctor/api/patients';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { LesionGrid } from '@/doctor/components/patients/lesion-grid';
import { UasChart } from '@/doctor/components/patients/uas-chart';
import { AccordionCard } from '@/doctor/components/records/accordion-card';
import { formatDate, formatDateTime } from '@/doctor/components/worklist/format';
import { ThemedText } from '@/shared/components/themed-text';
import { StatusBadge } from '@/shared/components/ui/status-badge';
import { Colors } from '@/shared/constants/theme';

type HomeTabProps = {
  record: MedicalRecordDetail;
};

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; patient: Patient }
  | { kind: 'error'; error: unknown };

type Part = 'uas7' | 'aas7' | 'lesions' | 'redAlert';

type Aas7State = { kind: 'loading' } | { kind: 'ready'; week?: Aas7Week } | { kind: 'error'; error: unknown };

/** "18/12" for a 'YYYY-MM-DD' day. */
function shortDay(date: string): string {
  const [, month, day] = date.split('-');
  return `${day}/${month}`;
}

/** The last 7 days of the activity diary (AAS7), read only: a score of 0 to 12 a day and the week total of 0 to 84. */
function Aas7Panel({ week }: { week: Aas7Week }) {
  return (
    <View style={styles.panel}>
      <View style={styles.rowHead}>
        <ThemedText accessibilityRole="header" style={styles.panelTitle}>
          7 ngày gần nhất
        </ThemedText>
        <ThemedText themeColor="primary" style={styles.rowScore}>
          AAS7 {week.total}/{AAS_WEEK_MAX}
        </ThemedText>
      </View>
      <ThemedText themeColor="inkSecondary" style={styles.rowMeta}>
        Bệnh nhân đã ghi {week.logged}/7 ngày; ngày chưa ghi tính 0 điểm.
      </ThemedText>
      {week.days.map((day) => (
        <View key={day.date} style={styles.row}>
          <View style={styles.rowHead}>
            <ThemedText style={styles.rowTitle}>{shortDay(day.date)}</ThemedText>
            <ThemedText themeColor={day.score === undefined ? 'inkTertiary' : 'primary'} style={styles.rowScore}>
              {day.score === undefined ? 'Chưa ghi' : `${day.score}/${AAS_DAY_MAX}`}
            </ThemedText>
          </View>
          {day.score !== undefined ? (
            <ThemedText themeColor="inkSecondary" style={styles.rowMeta}>
              {[
                day.discomfort !== undefined ? `Khó chịu ${day.discomfort}` : undefined,
                day.activityLimitation !== undefined ? `Hạn chế hoạt động ${day.activityLimitation}` : undefined,
                day.appearanceImpact !== undefined ? `Ảnh hưởng ngoại hình ${day.appearanceImpact}` : undefined,
                day.overallSeverity !== undefined ? `Mức độ chung ${day.overallSeverity}` : undefined,
                day.swelling ? 'Có đợt phù' : undefined,
              ]
                .filter(Boolean)
                .join(' · ')}
            </ThemedText>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** Scores and lesions of the patient, read only; shown when a card is opened (BS-24 and BS-25 used to be screens of their own). */
function UasPanel({ patient, readOnly }: { patient: Patient; readOnly: boolean }) {
  // Scores the doctor corrected, by score id: the week totals and the chart are worked out again from them.
  const [corrected, setCorrected] = useState<Record<string, { iss: number; hss: number }>>({});
  const [openWeek, setOpenWeek] = useState<string>();
  const baseRows = patient.uasRows ?? [];
  const rows = baseRows.map((row) => {
    const days = (row.days ?? []).map((day) => ({ ...day, ...corrected[day.id] }));
    const touched = days.some((day) => corrected[day.id]);
    if (!touched) {
      return { ...row, days };
    }
    // A day is `iss + hss`, so the week sums follow the days; days the patient did not score count 0, as before.
    const iss = days.reduce((total, day) => total + day.iss, 0);
    const hss = days.reduce((total, day) => total + day.hss, 0);
    return { ...row, days, iss, hss, uas: iss + hss };
  });
  // The chart lists the weeks oldest first, the rows newest first.
  const weeks = (patient.uasWeeks ?? []).map((week, index) => ({ ...week, score: rows[rows.length - 1 - index]?.uas ?? week.score }));
  if (weeks.length === 0) {
    return (
      <ThemedText themeColor="inkSecondary" style={styles.empty}>
        Chưa có điểm UAS7 nào.
      </ThemedText>
    );
  }
  return (
    <View style={styles.panel}>
      <UasChart weeks={weeks} />
      <ThemedText accessibilityRole="header" style={styles.panelTitle}>
        Chi tiết theo tuần
      </ThemedText>
      {rows.map((row) => (
        <View key={row.weekEnd} style={styles.row}>
          <View style={styles.rowHead}>
            <ThemedText style={styles.rowTitle}>
              {row.weekStart ? `${formatDate(row.weekStart)} – ${formatDate(row.weekEnd)}` : `Tuần đến ${formatDate(row.weekEnd)}`}
            </ThemedText>
            <ThemedText themeColor="primary" style={styles.rowScore}>
              UAS7 {row.uas}
            </ThemedText>
          </View>
          {row.status ? (
            <View style={[styles.cycleStatus, row.status === 'Hoàn thành' ? styles.cycleDone : styles.cycleRunning]}>
              <ThemedText
                style={[styles.cycleStatusText, row.status === 'Hoàn thành' ? styles.cycleDoneText : styles.cycleRunningText]}>
                {row.status}
              </ThemedText>
            </View>
          ) : null}
          <ThemedText themeColor="inkSecondary" style={styles.rowMeta}>
            ISS7 (ngứa) {row.iss} · HSS7 (sẩn phù) {row.hss}
          </ThemedText>
          <ThemedText themeColor="inkTertiary" style={styles.rowMeta}>
            Ghi chú: {row.note}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: openWeek === row.weekEnd }}
            onPress={() => setOpenWeek((prev) => (prev === row.weekEnd ? undefined : row.weekEnd))}
            hitSlop={8}>
            <ThemedText themeColor="primary" style={styles.rowToggle}>
              {openWeek === row.weekEnd ? 'Ẩn từng ngày' : readOnly ? 'Xem từng ngày' : 'Xem và sửa từng ngày'}
            </ThemedText>
          </Pressable>
          {openWeek === row.weekEnd ? (
            <UasDays
              days={row.days}
              readOnly={readOnly}
              onSaved={(id, scores) => setCorrected((prev) => ({ ...prev, [id]: scores }))}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}

function LesionPanel({ patient }: { patient: Patient }) {
  const [siteIndex, setSiteIndex] = useState(0);
  const [viewing, setViewing] = useState<ViewerFile>();
  const sites = patient.lesionSites ?? [];
  const site = sites[Math.min(siteIndex, Math.max(sites.length - 1, 0))];
  const episode = patient.lesionEpisode;

  if (!episode || !site) {
    return (
      <ThemedText themeColor="inkSecondary" style={styles.empty}>
        Chưa có đợt tổn thương nào.
      </ThemedText>
    );
  }
  return (
    <View style={styles.panel}>
      <View style={styles.episode}>
        <ThemedText themeColor="onPrimary" style={styles.episodeKicker}>
          Đợt hiện tại
        </ThemedText>
        <ThemedText themeColor="onPrimary" style={styles.episodeTitle}>
          Đợt {formatDate(episode.startedAt)} – nay
        </ThemedText>
        <ThemedText themeColor="onPrimary" style={styles.episodeMeta}>
          {episode.photoCount} ảnh mốc
          {episode.peakScore !== undefined ? ` · Điểm cao nhất ${episode.peakScore}/10` : ''}
        </ThemedText>
      </View>

      <ThemedText accessibilityRole="header" style={styles.panelTitle}>
        Vị trí
      </ThemedText>
      <View style={styles.sites}>
        {sites.map((candidate, index) => {
          const selected = candidate === site;
          return (
            <Pressable
              key={`${candidate.name}-${index}`}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setSiteIndex(index)}
              style={[styles.site, selected ? styles.siteSelected : styles.siteIdle]}>
              <ThemedText themeColor={selected ? 'onPrimary' : 'primary'} style={styles.siteLabel}>
                {candidate.name}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      <ThemedText accessibilityRole="header" style={styles.panelTitle}>
        Mốc tiến triển · {site.name}
      </ThemedText>
      <LesionGrid
        milestones={site.milestones}
        onOpen={(milestone) =>
          milestone.imageUrl
            ? setViewing({
                name: milestone.label,
                description: `${site.name} · ${milestone.label}`,
                purpose: milestone.score === undefined ? '' : `Điểm ${milestone.score}/10`,
                url: milestone.imageUrl,
                createdAt: milestone.date,
              })
            : undefined
        }
      />
      <FileViewer file={viewing} onClose={() => setViewing(undefined)} />
    </View>
  );
}

type ScreeningState =
  | { kind: 'loading' }
  | { kind: 'ready'; screenings: RedAlertScreening[] }
  | { kind: 'error'; error: unknown };

/** The anaphylaxis screenings the patient answered on the app (red alert), newest first. It loads when its card opens. */
function RedAlertPanel({ patientId }: { patientId: string }) {
  const [state, setState] = useState<ScreeningState>({ kind: 'loading' });

  const load = useCallback(() => {
    let active = true;
    getRedAlertScreenings(patientId)
      .then((screenings) => active && setState({ kind: 'ready', screenings }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [patientId]);

  useEffect(() => load(), [load]);

  if (state.kind === 'loading') {
    return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải sàng lọc phản vệ" />;
  }
  if (state.kind === 'error') {
    return (
      <LoadError
        title="Không tải được sàng lọc phản vệ"
        error={state.error}
        onRetry={() => {
          setState({ kind: 'loading' });
          load();
        }}
      />
    );
  }
  if (state.screenings.length === 0) {
    return (
      <ThemedText themeColor="inkSecondary" style={styles.empty}>
        Bệnh nhân chưa làm sàng lọc phản vệ trên app.
      </ThemedText>
    );
  }
  return (
    <View style={styles.panel}>
      {state.screenings.map((screening) => (
        <View key={screening.id} style={styles.row}>
          <View style={styles.rowHead}>
            <ThemedText style={styles.rowTitle}>{formatDateTime(screening.at) || 'Không rõ thời điểm'}</ThemedText>
            <StatusBadge
              label={screening.anaphylaxisRisk ? 'Nguy cơ phản vệ' : 'Không có dấu hiệu'}
              tone={screening.anaphylaxisRisk ? 'error' : 'success'}
            />
          </View>
          {screening.signs.length > 0 ? (
            <ThemedText themeColor="inkSecondary" style={styles.rowMeta}>
              Dấu hiệu: {screening.signs.join(', ')}
            </ThemedText>
          ) : null}
          {screening.calledEmergency ? (
            <ThemedText themeColor="error" style={styles.rowMeta}>
              Bệnh nhân đã bấm gọi cấp cứu.
            </ThemedText>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function Body({ state, onRetry, children }: { state: LoadState; onRetry: () => void; children: (patient: Patient) => ReactNode }) {
  if (state.kind === 'ready') return <>{children(state.patient)}</>;
  if (state.kind === 'error') return <LoadError title="Không tải được dữ liệu" error={state.error} onRetry={onRetry} />;
  return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải diễn biến tại nhà" />;
}

/**
 * D3 "Diễn biến tại nhà": what the patient records at home, in two cards that open in place: the UAS7 diary (chart and
 * weeks) and the skin lesions (episode, sites, milestones). The patient's data loads once, when the first card opens.
 */
export function HomeTab({ record }: HomeTabProps) {
  const [open, setOpen] = useState<Part>();
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  // Loaded when the tab opens, not when its card does: a patient with no AAS7 entry gets no card at all.
  const [aas7, setAas7] = useState<Aas7State>({ kind: 'loading' });

  const loadAas7 = useCallback(() => {
    let active = true;
    getAas7Week(record.patientId)
      .then((week) => active && setAas7({ kind: 'ready', week }))
      .catch((error: unknown) => active && setAas7({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [record.patientId]);

  useEffect(() => loadAas7(), [loadAas7]);

  function load() {
    setState({ kind: 'loading' });
    getPatient(record.patientId)
      .then((patient) => setState({ kind: 'ready', patient }))
      .catch((error: unknown) => setState({ kind: 'error', error }));
  }

  function toggle(part: Part) {
    setOpen((prev) => (prev === part ? undefined : part));
    // The screenings load by themselves when their card opens; the UAS7 and lesion data of the patient load here, once.
    // The AAS7 week loads on its own when the tab opens.
    if (part !== 'redAlert' && part !== 'aas7' && state.kind === 'idle') load();
  }

  const patient = state.kind === 'ready' ? state.patient : undefined;
  const weekCount = patient?.uasWeeks?.length;
  const photoCount = patient?.lesionEpisode?.photoCount;

  return (
    <View style={styles.tab}>
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        Bệnh nhân tự ghi ở nhà: điểm UAS7 hằng ngày và các đợt tổn thương da.
      </ThemedText>
      <View style={styles.cards}>
        <AccordionCard
          title="Nhật ký UAS7"
          meta={weekCount === undefined ? undefined : `${weekCount} tuần`}
          icon="LineChartOutlined"
          tone="primary"
          expanded={open === 'uas7'}
          onToggle={() => toggle('uas7')}>
          <Body state={state} onRetry={load}>
            {(loaded) => <UasPanel patient={loaded} readOnly={isRecordClosed(record.status)} />}
          </Body>
        </AccordionCard>
        {aas7.kind === 'ready' && aas7.week ? (
          <AccordionCard
            title="Nhật ký AAS7"
            meta={`${aas7.week.total}/${AAS_WEEK_MAX}`}
            icon="LineChartOutlined"
            tone="purple"
            expanded={open === 'aas7'}
            onToggle={() => toggle('aas7')}>
            <Aas7Panel week={aas7.week} />
          </AccordionCard>
        ) : null}
        {aas7.kind === 'error' ? (
          <LoadError
            title="Không tải được nhật ký AAS7"
            error={aas7.error}
            onRetry={() => {
              setAas7({ kind: 'loading' });
              loadAas7();
            }}
          />
        ) : null}
        <AccordionCard
          title="Tổn thương da"
          meta={photoCount === undefined ? undefined : `${photoCount} ảnh`}
          icon="PictureOutlined"
          tone="warning"
          expanded={open === 'lesions'}
          onToggle={() => toggle('lesions')}>
          <Body state={state} onRetry={load}>
            {(loaded) => <LesionPanel patient={loaded} />}
          </Body>
        </AccordionCard>
        <AccordionCard
          title="Sàng lọc phản vệ"
          icon="WarningOutlined"
          tone="purple"
          expanded={open === 'redAlert'}
          onToggle={() => toggle('redAlert')}>
          <RedAlertPanel patientId={record.patientId} />
        </AccordionCard>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 12,
  },
  cards: {
    gap: 12,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  panel: {
    gap: 12,
  },
  panelTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  empty: {
    fontSize: 14,
    lineHeight: 21,
  },
  row: {
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  rowToggle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  rowHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowTitle: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  // The state of the cycle: green once it is finished, the app's purple while it is running (or cancelled).
  cycleStatus: {
    alignSelf: 'flex-start',
    paddingVertical: 1,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  cycleDone: {
    backgroundColor: Colors.successSoft,
  },
  cycleRunning: {
    backgroundColor: Colors.background,
  },
  cycleStatusText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  cycleDoneText: {
    color: Colors.success,
  },
  cycleRunningText: {
    color: Colors.primary,
  },
  rowScore: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  rowMeta: {
    fontSize: 13,
    lineHeight: 20,
  },
  episode: {
    gap: 6,
    padding: 16,
    borderRadius: 16,
    backgroundColor: Colors.primary,
  },
  episodeKicker: {
    fontSize: 13,
    lineHeight: 20,
    opacity: 0.9,
  },
  episodeTitle: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 700,
  },
  episodeMeta: {
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.95,
  },
  sites: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  site: {
    height: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  siteSelected: {
    backgroundColor: Colors.primary,
  },
  siteIdle: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  siteLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});

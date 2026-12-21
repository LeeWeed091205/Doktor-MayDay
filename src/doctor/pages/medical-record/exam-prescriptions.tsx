import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { listMedicines, type CatalogOption } from '@/doctor/api/catalogs';
import {
  createPrescription,
  getStopInstructions,
  listPrescriptions,
  PRESCRIPTION_STATUSES,
  saveStopInstructions,
  STOP_PURPOSES,
  updatePrescription,
  type Prescription,
  type PrescriptionInput,
  type PrescriptionStatus,
  type StopInstruction,
} from '@/doctor/api/exam-orders';
import { formatDay, parseDayInput } from '@/doctor/components/medical-record/dates';
import { PartHint } from '@/doctor/components/medical-record/part-card';
import { ExamPartFrame } from '@/doctor/components/medical-record/exam-part-frame';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { FieldRow } from '@/doctor/components/records/field-row';
import { ApiError } from '@/shared/api/client';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { TextField } from '@/shared/components/ui/text-field';
import { Colors } from '@/shared/constants/theme';

const CUSTOM = 'custom';

function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function statusLabel(status: string): string {
  return PRESCRIPTION_STATUSES.find((option) => option.value === status)?.label ?? status;
}

type ItemDraft = PrescriptionInput['items'][number];

const EMPTY_ITEM: ItemDraft = { medicineId: '', customName: '', dosage: '', duration: '' };

function toInput(prescription?: Prescription): PrescriptionInput {
  return {
    status: (PRESCRIPTION_STATUSES.find((option) => option.value === prescription?.status)?.value ?? 'DANG_DIEU_TRI') as PrescriptionStatus,
    notes: prescription?.notes ?? '',
    stopNextTime: prescription?.stopNextTime ?? false,
    stopSummary: prescription?.stopSummary ?? '',
    items: prescription?.items.length ? prescription.items.map(({ medicineId, customName, dosage, duration }) => ({ medicineId, customName, dosage, duration })) : [{ ...EMPTY_ITEM }],
  };
}

function check(input: PrescriptionInput): string | undefined {
  if (input.items.length === 0) return 'Đơn cần ít nhất một thuốc.';
  const missing = input.items.findIndex((item) => !item.medicineId && item.customName.trim() === '');
  if (missing >= 0) return `Thuốc thứ ${missing + 1}: chọn thuốc hoặc nhập tên.`;
  const noUsage = input.items.findIndex((item) => item.dosage.trim() === '' || item.duration.trim() === '');
  if (noUsage >= 0) return `Thuốc thứ ${noUsage + 1}: nhập liều dùng và thời gian dùng.`;
  if (input.stopNextTime && input.stopSummary.trim() === '') return 'Ghi các thuốc cần ngừng trước lần tái khám.';
  return undefined;
}

type PrescriptionFormProps = {
  prescription?: Prescription;
  medicines: CatalogOption[];
  onSave: (input: PrescriptionInput) => Promise<void>;
  onCancel: () => void;
};

/** A prescription: its medicines (from the catalogue or named by hand), status, notes and "ngừng thuốc lần sau". */
function PrescriptionForm({ prescription, medicines, onSave, onCancel }: PrescriptionFormProps) {
  const [input, setInput] = useState<PrescriptionInput>(() => toInput(prescription));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const medicineOptions = [...medicines.map((medicine) => ({ value: medicine.id, label: medicine.name })), { value: CUSTOM, label: 'Thuốc khác (nhập tên)' }];

  function setItem(index: number, change: Partial<ItemDraft>) {
    setInput((prev) => ({ ...prev, items: prev.items.map((item, at) => (at === index ? { ...item, ...change } : item)) }));
    setError(undefined);
  }

  async function save() {
    const problem = check(input);
    setError(problem);
    if (problem || saving) return;
    setSaving(true);
    try {
      await onSave(input);
    } catch (saveError) {
      setError(errorText(saveError, 'Không lưu được đơn. Thử lại.'));
      setSaving(false);
    }
  }

  return (
    <View style={styles.form}>
      {input.items.map((item, index) => (
        <View key={index} style={styles.item}>
          <View style={styles.itemHead}>
            <ThemedText style={styles.itemTitle}>Thuốc {index + 1}</ThemedText>
            {input.items.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Bỏ thuốc ${index + 1}`}
                hitSlop={12}
                onPress={() => setInput((prev) => ({ ...prev, items: prev.items.filter((_, at) => at !== index) }))}>
                <AntIcon name="DeleteOutlined" size={18} color={Colors.error} />
              </Pressable>
            ) : null}
          </View>
          {medicines.length > 0 ? (
            <ChoiceGroup
              accessibilityLabel={`Thuốc ${index + 1}`}
              options={medicineOptions}
              value={item.medicineId || CUSTOM}
              onChange={(value) => setItem(index, { medicineId: value === CUSTOM ? '' : value })}
              layout="list"
            />
          ) : null}
          {!item.medicineId ? (
            <TextField label="Tên thuốc" value={item.customName} onChangeText={(value) => setItem(index, { customName: value })} />
          ) : null}
          <TextField
            label="Liều dùng"
            placeholder="Ví dụ: 1 viên x 2 lần/ngày"
            value={item.dosage}
            onChangeText={(value) => setItem(index, { dosage: value })}
          />
          <TextField
            label="Thời gian dùng"
            placeholder="Ví dụ: 14 ngày"
            value={item.duration}
            onChangeText={(value) => setItem(index, { duration: value })}
          />
        </View>
      ))}
      <Button
        label="Thêm thuốc"
        shape="pill"
        variant="secondary"
        onPress={() => setInput((prev) => ({ ...prev, items: [...prev.items, { ...EMPTY_ITEM }] }))}
      />
      <FieldRow label="Trạng thái đơn">
        <ChoiceGroup
          accessibilityLabel="Trạng thái đơn"
          options={PRESCRIPTION_STATUSES}
          value={input.status}
          onChange={(value) => setInput((prev) => ({ ...prev, status: value }))}
          layout="list"
        />
      </FieldRow>
      <TextField label="Ghi chú điều trị" value={input.notes} onChangeText={(value) => setInput((prev) => ({ ...prev, notes: value }))} multiline />
      <Checkbox
        label="Cần ngừng thuốc trước lần tái khám"
        checked={input.stopNextTime}
        onChange={(value) => setInput((prev) => ({ ...prev, stopNextTime: value }))}
      />
      {input.stopNextTime ? (
        <TextField
          label="Thuốc cần ngừng"
          value={input.stopSummary}
          onChangeText={(value) => setInput((prev) => ({ ...prev, stopSummary: value }))}
          multiline
        />
      ) : null}
      {error ? (
        <ThemedText themeColor="error" accessibilityLiveRegion="polite" style={styles.note}>
          {error}
        </ThemedText>
      ) : null}
      <Button label={prescription ? 'Lưu đơn' : 'Kê đơn'} shape="pill" loading={saving} disabled={saving} onPress={save} />
      <Button label="Huỷ" shape="pill" variant="secondary" disabled={saving} onPress={onCancel} />
    </View>
  );
}

type StopDraft = Omit<StopInstruction, 'fromDate'> & { fromDate: string };

const EMPTY_STOP: StopDraft = { medication: '', fromDate: '', days: '', purpose: '', otherPurpose: '' };

/** "Chỉ dẫn ngừng thuốc" of one prescription: which medicine to stop, from when, how long and why. Saved as a whole. */
function StopInstructions({ prescriptionId }: { prescriptionId: string }) {
  const [rows, setRows] = useState<StopDraft[] | undefined>();
  const [loadError, setLoadError] = useState<unknown>();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string }>();

  const load = useCallback(() => {
    let active = true;
    getStopInstructions(prescriptionId)
      .then((list) => active && setRows(list.map((row) => ({ ...row, fromDate: formatDay(row.fromDate || null) }))))
      .catch((error: unknown) => active && setLoadError(error));
    return () => {
      active = false;
    };
  }, [prescriptionId]);

  useEffect(() => load(), [load]);

  if (loadError) {
    return (
      <LoadError
        title="Không tải được chỉ dẫn ngừng thuốc"
        error={loadError}
        onRetry={() => {
          setLoadError(undefined);
          load();
        }}
      />
    );
  }
  if (!rows) return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải chỉ dẫn ngừng thuốc" />;

  function setRow(index: number, change: Partial<StopDraft>) {
    setRows((prev) => prev?.map((row, at) => (at === index ? { ...row, ...change } : row)));
    setMessage(undefined);
  }

  async function save() {
    if (!rows || saving) return;
    const parsed: StopInstruction[] = [];
    for (const [index, row] of rows.entries()) {
      const label = `Chỉ dẫn ${index + 1}`;
      if (row.medication.trim() === '') return setMessage({ tone: 'error', text: `${label}: nhập thuốc cần ngừng.` });
      const fromDate = row.fromDate.trim() === '' ? '' : parseDayInput(row.fromDate);
      if (fromDate === null) return setMessage({ tone: 'error', text: `${label}: ngày theo dạng 25/12/2026.` });
      if (row.days.trim() !== '' && !/^\d+$/.test(row.days.trim())) {
        return setMessage({ tone: 'error', text: `${label}: số ngày ngừng là số nguyên từ 0.` });
      }
      if (row.purpose === 'Khac' && row.otherPurpose.trim() === '') {
        return setMessage({ tone: 'error', text: `${label}: ghi rõ mục đích khác.` });
      }
      parsed.push({ ...row, fromDate });
    }
    setSaving(true);
    try {
      await saveStopInstructions(prescriptionId, parsed);
      setMessage({ tone: 'success', text: 'Đã lưu chỉ dẫn ngừng thuốc.' });
    } catch (error) {
      setMessage({ tone: 'error', text: errorText(error, 'Không lưu được. Thử lại.') });
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.form}>
      <ThemedText accessibilityRole="header" style={styles.itemTitle}>
        Chỉ dẫn ngừng thuốc
      </ThemedText>
      {rows.length === 0 ? (
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Chưa có chỉ dẫn ngừng thuốc.
        </ThemedText>
      ) : null}
      {rows.map((row, index) => (
        <View key={index} style={styles.item}>
          <View style={styles.itemHead}>
            <ThemedText style={styles.itemTitle}>Chỉ dẫn {index + 1}</ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Bỏ chỉ dẫn ${index + 1}`}
              hitSlop={12}
              onPress={() => setRows((prev) => prev?.filter((_, at) => at !== index))}>
              <AntIcon name="DeleteOutlined" size={18} color={Colors.error} />
            </Pressable>
          </View>
          <TextField label="Thuốc cần ngừng" value={row.medication} onChangeText={(value) => setRow(index, { medication: value })} />
          <TextField label="Ngừng từ ngày" placeholder="25/12/2026" value={row.fromDate} onChangeText={(value) => setRow(index, { fromDate: value })} />
          <TextField label="Số ngày ngừng" keyboardType="number-pad" value={row.days} onChangeText={(value) => setRow(index, { days: value })} />
          <FieldRow label="Mục đích">
            <ChoiceGroup
              accessibilityLabel={`Mục đích chỉ dẫn ${index + 1}`}
              options={STOP_PURPOSES}
              value={row.purpose || undefined}
              onChange={(value) => setRow(index, { purpose: value === row.purpose ? '' : value })}
              layout="list"
            />
          </FieldRow>
          {row.purpose === 'Khac' ? (
            <TextField label="Ghi rõ mục đích" value={row.otherPurpose} onChangeText={(value) => setRow(index, { otherPurpose: value })} />
          ) : null}
        </View>
      ))}
      <Button label="Thêm chỉ dẫn" shape="pill" variant="secondary" onPress={() => setRows((prev) => [...(prev ?? []), { ...EMPTY_STOP }])} />
      {message ? (
        <ThemedText themeColor={message.tone === 'error' ? 'error' : 'success'} accessibilityLiveRegion="polite" style={styles.note}>
          {message.text}
        </ThemedText>
      ) : null}
      <Button label="Lưu chỉ dẫn ngừng thuốc" shape="pill" loading={saving} disabled={saving} onPress={save} />
    </View>
  );
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown }
  | { kind: 'ready'; prescriptions: Prescription[]; medicines: CatalogOption[] };

type Editing = { kind: 'new' } | { kind: 'edit'; id: string } | undefined;

function PrescriptionsPart({ recordId, examId }: { recordId: string; examId: string }) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [editing, setEditing] = useState<Editing>();
  const [openId, setOpenId] = useState<string>();

  const load = useCallback(() => {
    let active = true;
    // The catalogue only fills the picker: without it a medicine is named by hand.
    Promise.all([listPrescriptions(recordId), listMedicines().catch(() => [])])
      .then(([prescriptions, medicines]) => active && setState({ kind: 'ready', prescriptions, medicines }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [recordId]);

  useEffect(() => load(), [load]);

  if (state.kind === 'loading') return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải đơn thuốc" />;
  if (state.kind === 'error') {
    return (
      <LoadError
        title="Không tải được đơn thuốc"
        error={state.error}
        onRetry={() => {
          setState({ kind: 'loading' });
          load();
        }}
      />
    );
  }

  return (
    <>
      <PartHint>Danh sách gồm đơn của mọi phiên khám trong hồ sơ. Đơn kê mới thuộc phiên khám này.</PartHint>
      {state.prescriptions.length === 0 && editing?.kind !== 'new' ? (
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Hồ sơ chưa có đơn thuốc.
        </ThemedText>
      ) : null}
      {state.prescriptions.map((prescription) => {
        const open = openId === prescription.id;
        const editingThis = editing?.kind === 'edit' && editing.id === prescription.id;
        const title = [
          formatDay(prescription.date) || 'Đơn thuốc',
          statusLabel(prescription.status),
          prescription.examId === examId ? 'Phiên này' : '',
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <View key={prescription.id} style={styles.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => {
                setOpenId(open ? undefined : prescription.id);
                setEditing(undefined);
              }}
              style={styles.cardHead}>
              <View style={styles.cardText}>
                <ThemedText style={styles.cardTitle}>{title}</ThemedText>
                <ThemedText themeColor="inkSecondary" style={styles.cardMeta}>
                  {prescription.items.map((item) => item.medicineName || 'Thuốc').join(', ') || 'Không có thuốc'}
                </ThemedText>
              </View>
              <AntIcon name={open ? 'UpOutlined' : 'DownOutlined'} size={16} color={Colors.primary} />
            </Pressable>
            {open && editingThis ? (
              <PrescriptionForm
                prescription={prescription}
                medicines={state.medicines}
                onCancel={() => setEditing(undefined)}
                onSave={async (input) => {
                  await updatePrescription(prescription.id, input);
                  setEditing(undefined);
                  load();
                }}
              />
            ) : null}
            {open && !editingThis ? (
              <View style={styles.form}>
                {prescription.items.map((item, index) => (
                  <ThemedText key={index} style={styles.note}>
                    {index + 1}. {item.medicineName || 'Thuốc'}
                    {item.dosage ? ` · ${item.dosage}` : ''}
                    {item.duration ? ` · ${item.duration}` : ''}
                  </ThemedText>
                ))}
                {prescription.notes ? (
                  <ThemedText themeColor="inkSecondary" style={styles.note}>
                    Ghi chú: {prescription.notes}
                  </ThemedText>
                ) : null}
                {prescription.stopNextTime ? (
                  <ThemedText themeColor="inkSecondary" style={styles.note}>
                    Ngừng trước tái khám: {prescription.stopSummary}
                  </ThemedText>
                ) : null}
                <Button label="Sửa đơn" shape="pill" variant="secondary" onPress={() => setEditing({ kind: 'edit', id: prescription.id })} />
                <StopInstructions prescriptionId={prescription.id} />
              </View>
            ) : null}
          </View>
        );
      })}
      {editing?.kind === 'new' ? (
        <View style={styles.card}>
          <ThemedText accessibilityRole="header" style={styles.cardTitle}>
            Đơn mới
          </ThemedText>
          <PrescriptionForm
            medicines={state.medicines}
            onCancel={() => setEditing(undefined)}
            onSave={async (input) => {
              const id = await createPrescription(recordId, examId, input);
              setEditing(undefined);
              setOpenId(id);
              load();
            }}
          />
        </View>
      ) : (
        <Button label="Kê đơn mới" shape="pill" onPress={() => setEditing({ kind: 'new' })} />
      )}
    </>
  );
}

/** D6g "Đơn thuốc" (task 3.7): the prescriptions of the record, a new one, and the stop instructions of each. */
export default function ExamPrescriptionsScreen() {
  return <ExamPartFrame title="Đơn thuốc">{(exam, { recordId }) => <PrescriptionsPart recordId={recordId} examId={exam.id} />}</ExamPartFrame>;
}

const styles = StyleSheet.create({
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  form: {
    gap: 12,
  },
  item: {
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  itemHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  card: {
    gap: 12,
    padding: 14,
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
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  cardText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  cardMeta: {
    fontSize: 13,
    lineHeight: 20,
  },
});

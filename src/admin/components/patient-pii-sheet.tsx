import { useRef } from 'react';
import { StyleSheet } from 'react-native';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { revealPatientPii, type PatientListItem } from '@/admin/api/users';
import { DetailCard, DetailField } from '@/admin/components/detail-field';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminReasonSheet, AdminSheetFrame } from '@/admin/components/reason-sheet';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';

// Needs designer sign-off: SPEC AD-25 draws no PII detail screen and no sheet for it. The sheet below follows AD-24 (reason
// first), and the wording ("Mở chi tiết PII", the title, the field labels) is the agent's. The SPEC sentence in `message` is
// the one AD-25 prints under its list.

type PatientPiiSheetProps = {
  /** The patient whose PII is being opened; `null` keeps the sheet closed. */
  patient: PatientListItem | null;
  onClose: () => void;
  /** Shown once the PII is open (backend only): closes the sheet and edits this patient's record. */
  onEdit?: (patientUuid: string) => void;
};

/**
 * Opening the PII of a patient: the admin gives a reason (required), the access is logged (`revealPatientPii`), then the name,
 * phone and HIS code show until the sheet is closed. The PII lives only in the operation state, which `reset` clears on close.
 */
export function PatientPiiSheet({ patient, onClose, onEdit }: PatientPiiSheetProps) {
  // The reason typed in the sheet and the patient it is for, read by the operation when it runs (and when it is retried).
  const reasonRef = useRef('');
  const uuidRef = useRef('');
  const operation = useAdminOperation(() => revealPatientPii(uuidRef.current, reasonRef.current));

  const pii = operation.phase === 'success' ? operation.result : undefined;
  // The mock id is a shortened uuid ("7f3a…c21"); the backend one already reads "BN-12", so it gets no second "BN".
  const shortUuid = patient?.shortUuid ?? '';
  const label = shortUuid.startsWith('BN-') ? shortUuid : `BN ${shortUuid}`;

  function close() {
    operation.reset();
    onClose();
  }

  function edit() {
    if (!patient || !onEdit) {
      return;
    }
    operation.reset();
    onEdit(patient.patientUuid);
  }

  function confirm(reason: string) {
    if (!patient) {
      return;
    }
    reasonRef.current = reason;
    uuidRef.current = patient.patientUuid;
    void operation.run();
  }

  if (pii) {
    return (
      <AdminSheetFrame visible onRequestClose={close}>
        <ThemedText accessibilityRole="header" style={styles.title}>
          {`PII của ${label}`}
        </ThemedText>
        <DetailCard>
          <DetailField label="Họ tên" value={pii.fullName} />
          <DetailField label="Số điện thoại" value={pii.phone} />
          <DetailField label="Mã HIS" value={pii.hisCode} />
        </DetailCard>
        {onEdit ? <Button label="Sửa hồ sơ bệnh nhân" shape="pill" onPress={edit} /> : null}
        <Button label="Đóng" shape="pill" variant="secondary" onPress={close} />
      </AdminSheetFrame>
    );
  }

  return (
    <AdminReasonSheet
      visible={patient !== null}
      title={`Mở PII của ${label}`}
      message="Mở chi tiết PII cần lý do và được ghi vào nhật ký truy cập PII."
      extra={<OperationStatus operation={operation} detail={`Mở PII của ${label}`} />}
      confirmLabel="Mở chi tiết PII"
      busy={operation.phase === 'running'}
      onConfirm={confirm}
      onCancel={close}
    />
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
});

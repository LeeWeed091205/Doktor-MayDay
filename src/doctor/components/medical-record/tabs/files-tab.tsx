import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { listFiles, type RecordFile } from '@/doctor/api/exams';
import { isRecordClosed, recordCode, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { AddFileSheet } from '@/doctor/components/medical-record/add-file-sheet';
import { formatMoment } from '@/doctor/components/medical-record/dates';
import { FileViewer } from '@/doctor/components/medical-record/file-viewer';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { TabEmpty } from '@/doctor/components/medical-record/tab-empty';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type FilesTabProps = {
  record: MedicalRecordDetail;
};

type LoadState = { kind: 'loading' } | { kind: 'error'; error: unknown } | { kind: 'ready'; files: RecordFile[] };

/**
 * D3 "Tệp" (D8): the files attached to the record, and "Thêm ảnh" to attach one (the backend lets a doctor attach to any
 * record). The list shows the files, not the picture itself: the backend hands out a short-lived storage link.
 */
export function FilesTab({ record }: FilesTabProps) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [adding, setAdding] = useState(false);
  // Counts the uploads, so the list reloads after each one.
  const [version, setVersion] = useState(0);
  const [viewing, setViewing] = useState<RecordFile>();
  const closed = isRecordClosed(record.status);

  /** Shows a picture. The storage link in the list is short-lived, so the list is read again for a fresh one. */
  function openFile(file: RecordFile) {
    setViewing(file);
    listFiles(record.id)
      .then((fresh) => {
        const found = fresh.find((candidate) => candidate.id === file.id);
        if (found) setViewing((prev) => (prev?.id === file.id ? found : prev));
      })
      .catch(() => undefined);
  }

  useEffect(() => {
    let active = true;
    listFiles(record.id)
      .then((files) => active && setState({ kind: 'ready', files }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [record.id, version]);

  const addButton = closed ? null : (
    <View style={styles.add}>
      <Button label="Thêm ảnh" shape="pill" onPress={() => setAdding(true)} />
    </View>
  );
  const sheet = (
    <AddFileSheet
      visible={adding}
      recordId={record.id}
      onClose={() => setAdding(false)}
      onUploaded={() => setVersion((count) => count + 1)}
    />
  );

  if (state.kind === 'loading') {
    return <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải tệp" />;
  }
  if (state.kind === 'error') return <LoadError title="Không tải được tệp" error={state.error} />;
  if (state.files.length === 0) {
    return (
      <View style={styles.tab}>
        <TabEmpty
          icon="PictureOutlined"
          title="Chưa có tệp"
          text={`Hồ sơ ${recordCode(record.id)} chưa có ảnh hay tài liệu nào.`}
        />
        {addButton}
        {sheet}
      </View>
    );
  }

  return (
    <View style={styles.tab}>
      <View style={styles.head}>
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          {state.files.length} tệp đính kèm của hồ sơ {recordCode(record.id)}.
        </ThemedText>
        {addButton}
      </View>
      {state.files.map((file) => (
        <Pressable
          key={file.id}
          accessibilityRole={file.isImage ? 'button' : undefined}
          accessibilityLabel={file.isImage ? `Xem ảnh ${file.description || file.name}` : undefined}
          disabled={!file.isImage}
          onPress={() => openFile(file)}
          style={styles.card}>
          <View style={[styles.tile, file.isImage ? styles.tileImage : styles.tileFile]}>
            <AntIcon
              name={file.isImage ? 'PictureOutlined' : 'FileTextOutlined'}
              size={20}
              color={file.isImage ? Colors.tagNewText : Colors.primary}
            />
          </View>
          <View style={styles.text}>
            <ThemedText numberOfLines={1} style={styles.name}>
              {file.description || file.name}
            </ThemedText>
            <ThemedText numberOfLines={1} themeColor="inkSecondary" style={styles.meta}>
              {[file.name, file.format, file.sizeLabel].filter(Boolean).join(' · ')}
            </ThemedText>
            <View style={styles.footer}>
              {file.purpose ? (
                <View style={styles.pill}>
                  <ThemedText themeColor="primary" style={styles.pillText}>
                    {file.purpose}
                  </ThemedText>
                </View>
              ) : null}
              <ThemedText themeColor="inkTertiary" style={styles.meta}>
                {formatMoment(file.createdAt)}
              </ThemedText>
            </View>
          </View>
          {file.isImage ? <AntIcon name="RightOutlined" size={14} color={Colors.inkTertiary} /> : null}
        </Pressable>
      ))}
      {sheet}
      <FileViewer file={viewing} onClose={() => setViewing(undefined)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 12,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  add: {
    minWidth: 120,
  },
  note: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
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
  tile: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  tileImage: {
    backgroundColor: Colors.tagNewBg,
  },
  tileFile: {
    backgroundColor: Colors.primarySoft,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  meta: {
    fontSize: 12,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  pill: {
    paddingVertical: 1,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: Colors.primarySoft,
  },
  pillText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
});

import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { RecordFile } from '@/doctor/api/record-files';
import { formatMoment } from '@/doctor/components/medical-record/dates';
import { RP } from '@/shared/components/flat-records/record-palette';
import { StatusTag, TagIcon, type StatusTagTone, type TagIconName } from '@/shared/components/flat-records/status-tag';
import { reachableMedia } from '@/shared/api/media-url';
import { ThemedText } from '@/shared/components/themed-text';

/** 1.2 MB, 340 KB. */
function sizeText(bytes: number | null): string {
  if (bytes == null) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

/** The look of the purpose tag: a lesion is orange, a lab result and a prescription purple, anything else grey. */
function purposeLook(purpose: string): { tone: StatusTagTone; icon: TagIconName } {
  const text = purpose.toLowerCase();
  if (text.includes('tổn thương')) return { tone: 'orange', icon: 'camera' };
  if (text.includes('xét nghiệm')) return { tone: 'purple', icon: 'flask' };
  if (text.includes('đơn thuốc')) return { tone: 'purple', icon: 'pill' };
  return { tone: 'grey', icon: 'doc' };
}

type PhotoItemProps = {
  file: RecordFile;
  /** `index` makes the icons of the tags float out of step. */
  index: number;
  onOpen: () => void;
  /** Shown when the doctor may change the record: the "⋮" button. */
  onMenu?: () => void;
};

/** One attached photo: a 64 px thumbnail, the purpose tag, the description on one line, "dd/MM/yyyy · size" and "⋮". */
export function PhotoItem({ file, index, onOpen, onMenu }: PhotoItemProps) {
  const [failed, setFailed] = useState(false);
  const title = file.description || file.purpose || file.name;
  const date = formatMoment(file.createdAt || null).split(' ')[0] ?? '';
  const meta = [date, sizeText(file.size)].filter(Boolean).join(' · ');
  const look = file.purpose ? purposeLook(file.purpose) : undefined;
  const canOpen = file.isImage && Boolean(file.url);

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole={canOpen ? 'button' : undefined}
        accessibilityLabel={`Xem ${title}`}
        disabled={!canOpen}
        onPress={onOpen}
        style={styles.thumb}>
        {canOpen && !failed ? (
          <Image
            source={reachableMedia(file.url)}
            style={styles.image}
            contentFit="cover"
            accessibilityIgnoresInvertColors
            onError={() => setFailed(true)}
          />
        ) : (
          <TagIcon name={file.isImage ? 'image' : 'doc'} color={RP.purple} size={26} />
        )}
      </Pressable>
      <Pressable accessibilityRole={canOpen ? 'button' : undefined} disabled={!canOpen} onPress={onOpen} style={styles.text}>
        {look && file.description ? <StatusTag label={file.purpose} tone={look.tone} icon={look.icon} fontSize={12} phase={index} /> : null}
        <ThemedText numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
        {meta ? <ThemedText style={styles.meta}>{meta}</ThemedText> : null}
      </Pressable>
      {onMenu ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Tùy chọn ảnh ${title}`} onPress={onMenu} style={styles.menu}>
          <TagIcon name="more" color={RP.purple} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEEAF6',
    backgroundColor: '#FFFFFF',
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: RP.purpleSoft,
  },
  image: {
    width: 64,
    height: 64,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  title: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
    color: RP.ink,
  },
  meta: {
    fontSize: 12,
    lineHeight: 18,
    color: '#6A6785',
  },
  menu: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: RP.chipBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
});

import { Image } from 'expo-image';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { removeVisitPhotos, type LesionType, type Visit } from '@/patient/api/record';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { PhotoPlaceholder } from '@/patient/components/photo-placeholder';
import { ChoicePill } from '@/patient/components/record/date-chips';
import { DeleteConfirm } from '@/patient/components/record/delete-confirm';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const COLUMNS = 3;

const LESION_TYPES: { value: LesionType; label: string }[] = [
  { value: 'papule', label: 'Sẩn phù' },
  { value: 'angio', label: 'Phù mạch' },
  { value: 'other', label: 'Khác' },
];

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }
  return rows;
}

type PhotoLibraryProps = {
  visits: Visit[];
  /** The lesion type chosen for the visit of today. */
  lesionType: LesionType | undefined;
  onLesionType: (type: LesionType) => void;
  onAddPhoto: () => void;
};

/** BN-B10: the visits as a timeline, each with a row of small photos; the visit of today picks a lesion type and adds photos. */
export function PhotoLibrary({ visits, lesionType, onLesionType, onAddPhoto }: PhotoLibraryProps) {
  // Photos deleted here are hidden at once; the `visits` list comes from the screen and is loaded again when it opens.
  const [removed, setRemoved] = useState<string[]>([]);
  // The visit whose photos the patient is deleting; the two-step confirm (BN-74) is open while it is set.
  const [deleting, setDeleting] = useState<Visit | null>(null);
  const shown = visits.map((visit) => ({ ...visit, photos: visit.photos.filter((photo) => !removed.includes(photo.id)) }));

  async function handleConfirmed() {
    const visit = deleting;
    setDeleting(null);
    if (!visit) {
      return;
    }
    try {
      await removeVisitPhotos(visit.id);
      setRemoved((current) => [...current, ...visit.photos.map((photo) => photo.id)]);
    } catch {
      Alert.alert('Không xoá được ảnh', 'Thử lại sau.');
    }
  }

  return (
    <View>
      <DeleteConfirm
        visible={deleting !== null}
        count={deleting?.photos.length ?? 0}
        visitName={(deleting?.title.split(' · ')[0] ?? '').toLowerCase()}
        onConfirm={handleConfirmed}
        onCancel={() => setDeleting(null)}
      />
      {shown.map((visit) => (
        <View key={visit.id} style={styles.visit}>
          <View style={styles.rail}>
            <View style={[styles.dot, visit.today && styles.dotToday]} />
            <View style={styles.line} />
          </View>
          <View style={styles.body}>
            <View style={styles.titleRow}>
              <ThemedText themeColor={visit.today ? 'primary' : 'text'} style={styles.title}>
                {visit.title}
              </ThemedText>
              {/* ASSUMPTION: BN-B10 draws no delete button; BN-74 only draws the dialog, so the entry is this small icon per visit. */}
              {visit.photos.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Xoá ảnh của ${visit.title.split(' · ')[0].toLowerCase()}`}
                  onPress={() => setDeleting(visit)}
                  style={styles.delete}>
                  <AntIcon name="DeleteOutlined" size={16} color={Colors.error} />
                </Pressable>
              ) : null}
            </View>
            <ThemedText themeColor="textSecondary" style={styles.summary}>
              {visit.today
                ? (LESION_TYPES.find((item) => item.value === lesionType)?.label ?? 'Chưa chọn loại tổn thương')
                : visit.summary}
            </ThemedText>
            {visit.photos.length > 0 ? (
              <View style={styles.photos}>
                {chunk(visit.photos, COLUMNS).map((row) => (
                  <View key={row[0].id} style={styles.photoRow}>
                    {row.map((photo) => (
                      <View key={photo.id} style={styles.photo}>
                        {photo.uri ? (
                          <Image source={{ uri: photo.uri }} contentFit="cover" style={styles.photoImage} />
                        ) : (
                          <PhotoPlaceholder height={72} radius={10} label="ảnh" />
                        )}
                      </View>
                    ))}
                    {/* Keeps the tiles of the last row at the width of the others. */}
                    {Array.from({ length: COLUMNS - row.length }, (_, index) => (
                      <View key={`gap-${index}`} style={styles.photo} />
                    ))}
                  </View>
                ))}
              </View>
            ) : null}
            {visit.today ? (
              <>
                <View accessibilityRole="radiogroup" accessibilityLabel="Loại tổn thương" style={styles.types}>
                  {LESION_TYPES.map((item) => (
                    <ChoicePill
                      key={item.value}
                      label={item.label}
                      selected={lesionType === item.value}
                      onPress={() => onLesionType(item.value)}
                    />
                  ))}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Thêm ảnh cho lần khám này" onPress={onAddPhoto} style={styles.add}>
                  <AntIcon name="CameraOutlined" size={16} color={Colors.primary} />
                  <ThemedText themeColor="primary" style={styles.addText}>
                    Thêm ảnh cho lần khám này
                  </ThemedText>
                </Pressable>
              </>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  visit: {
    flexDirection: 'row',
    gap: 12,
  },
  rail: {
    width: 14,
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    marginTop: 4,
    borderRadius: 6,
    backgroundColor: Colors.primaryBorder,
  },
  dotToday: {
    backgroundColor: Colors.primary,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.borderSecondary,
  },
  body: {
    flex: 1,
    gap: 8,
    paddingBottom: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  // 44 px touch target; the negative margin keeps the row at the height of the title.
  delete: {
    width: 44,
    height: 44,
    marginVertical: -11,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Design: 13 px, pulled 6 px up under the title.
  summary: {
    marginTop: -6,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  photos: {
    gap: 8,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  photo: {
    flex: 1,
  },
  photoImage: {
    height: 72,
    borderRadius: 10,
    backgroundColor: Colors.placeholderFill,
  },
  types: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  add: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.primaryBorder,
  },
  addText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});

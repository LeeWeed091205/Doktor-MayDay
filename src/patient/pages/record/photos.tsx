import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addVisitPhoto, listVisitPhotos, type LesionType, type Visit } from '@/patient/api/record';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { IntakeHeader } from '@/patient/components/intake-header';
import { PhotoLibrary } from '@/patient/components/record/photo-library';
import { SourceTag } from '@/patient/components/record/question-view';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { useRecordDraft } from '@/patient/logic/record/record-draft';

// The lesion type chosen for the visit of today is kept with the other answers of the record (B.10 has no other question).
const LESION_TYPE_ID = 'B10.lesionType';
const SECTION = 'B10';

function isLesionType(value: unknown): value is LesionType {
  return value === 'papule' || value === 'angio' || value === 'other';
}

/**
 * BN-B10 "B.10 Ảnh theo lần khám": the photos of each visit, and the photos of today with their lesion type. "Gửi cho bác sĩ" ends
 * Nhánh B at the "Đã gửi" screen. ASSUMPTION: the photos are not uploaded; the design says the storage is shared with the photo
 * matching of Bước 3 and waits for the BA.
 */
export default function RecordPhotosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { branch, answers, setAnswer, markDone } = useRecordDraft();
  const [visits, setVisits] = useState<Visit[]>();
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    listVisitPhotos()
      .then((list) => {
        if (active) {
          setVisits(list);
        }
      })
      .catch(() => {
        if (active) {
          setLoadFailed(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const stored = answers[LESION_TYPE_ID];
  const lesionType = isLesionType(stored) ? stored : undefined;
  const today = visits?.find((visit) => visit.today);

  async function addPhoto(uri: string) {
    if (!today) {
      return;
    }
    try {
      const photo = await addVisitPhoto(today.id, uri, lesionType);
      setVisits((current) =>
        current?.map((visit) => (visit.id === today.id ? { ...visit, photos: [...visit.photos, photo] } : visit)),
      );
    } catch {
      Alert.alert('Không thêm được ảnh', 'Thử lại sau.');
    }
  }

  // Same way as `intake/photos.tsx`: the camera needs permission, the library opens the system gallery.
  async function pick(source: 'camera' | 'library') {
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Chưa có quyền dùng camera', 'Cho phép camera trong Cài đặt của điện thoại để chụp ảnh.');
          return;
        }
      }
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (!result.canceled) {
        await addPhoto(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Không mở được ảnh', 'Thử lại sau.');
    }
  }

  // ASSUMPTION: the design has one "Thêm ảnh cho lần khám này" button; the choice of camera or library is asked in a dialog.
  function chooseSource() {
    Alert.alert('Thêm ảnh cho lần khám này', undefined, [
      { text: 'Chụp bằng camera', onPress: () => void pick('camera') },
      { text: 'Chọn từ thư viện', onPress: () => void pick('library') },
      { text: 'Huỷ', style: 'cancel' },
    ]);
  }

  function send() {
    markDone(SECTION);
    router.push({ pathname: '/record/done', params: { branch } });
  }

  return (
    <AuthBackground>
      <IntakeHeader step="B.10 THƯ VIỆN ẢNH" progress={1} saved />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <View style={styles.tags}>
            <SourceTag label="MỚI" />
          </View>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Ảnh tổn thương qua từng lần khám
          </ThemedText>
        </View>
        {visits ? (
          <PhotoLibrary
            visits={visits}
            lesionType={lesionType}
            onLesionType={(type) => setAnswer(LESION_TYPE_ID, type)}
            onAddPhoto={chooseSource}
          />
        ) : loadFailed ? (
          // ASSUMPTION: the design has no failed load; this line is ours.
          <ThemedText themeColor="error" style={styles.failed}>
            Chưa tải được thư viện ảnh.
          </ThemedText>
        ) : (
          <ActivityIndicator color={Colors.primary} />
        )}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" elevated label="Gửi cho bác sĩ" onPress={send} />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  head: {
    gap: 6,
  },
  tags: {
    flexDirection: 'row',
    gap: 6,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  failed: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import {
  formatDate,
  isNoChronicRecord,
  lesionErrorMessage,
  listEpisodes,
  type LesionEpisode,
} from '@/patient/api/lesions';
import { headerStyles, ScreenHeader } from '@/patient/components/lesions/screen-header';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { NO_CHRONIC_RECORD_MESSAGE } from '@/patient/api/home';

/** P6: the patient's lesion episodes, newest first. */
export default function LesionListScreen() {
  const router = useRouter();
  const [episodes, setEpisodes] = useState<LesionEpisode[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [noRecord, setNoRecord] = useState(false);

  const load = useCallback((pull = false) => {
    setFailed(null);
    setNoRecord(false);
    if (pull) setRefreshing(true);
    else setLoading(true);
    listEpisodes()
      .then(setEpisodes)
      .catch((error: unknown) => {
        if (isNoChronicRecord(error)) setNoRecord(true);
        else setFailed(lesionErrorMessage(error, 'Không tải được danh sách. Kiểm tra kết nối mạng rồi thử lại.'));
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  // Read on focus, so an episode saved or deleted on the next screens shows on return.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <AuthBackground>
      <ScreenHeader
        title="Tổn thương da"
        right={
          noRecord ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Thêm đợt tổn thương"
              onPress={() => router.push('/lesions/edit')}
              style={headerStyles.iconButton}>
              <AntIcon name="PlusOutlined" size={22} color={Colors.primary} />
            </Pressable>
          )
        }
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}>
        {loading && !episodes ? <ActivityIndicator color={Colors.primary} style={styles.spinner} /> : null}
        {noRecord ? (
          <View style={styles.state}>
            <ThemedText style={styles.stateTitle}>Bạn chưa có hồ sơ mày đay mạn</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.small}>
              {NO_CHRONIC_RECORD_MESSAGE}
            </ThemedText>
          </View>
        ) : null}
        {failed ? (
          <View style={styles.state}>
            <ThemedText style={styles.stateTitle}>{failed}</ThemedText>
            <Button shape="pill" variant="secondary" label="Thử lại" onPress={() => load()} />
          </View>
        ) : null}
        {!loading && !failed && !noRecord && episodes?.length === 0 ? (
          <View style={styles.state}>
            <ThemedText style={styles.stateTitle}>Chưa có đợt tổn thương nào</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.small}>
              Ghi lại đợt bùng phát để theo dõi vị trí và ảnh.
            </ThemedText>
            <Button shape="pill" label="Thêm đợt tổn thương" onPress={() => router.push('/lesions/edit')} />
          </View>
        ) : null}
        {!noRecord && !failed
          ? episodes?.map((episode) => (
              <Pressable
                key={episode.id}
                accessibilityRole="button"
                accessibilityLabel={`${episode.name}, ${formatDate(episode.onsetAt)}`}
                onPress={() => router.push({ pathname: '/lesions/[id]', params: { id: episode.id } })}
                style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
                <View style={styles.cardText}>
                  <ThemedText style={styles.cardTitle}>{episode.name}</ThemedText>
                  {episode.onsetAt ? (
                    <ThemedText themeColor="primary" style={styles.small}>
                      {formatDate(episode.onsetAt)}
                    </ThemedText>
                  ) : null}
                  {episode.details ? (
                    <ThemedText themeColor="textSecondary" numberOfLines={2} style={styles.small}>
                      {episode.details}
                    </ThemedText>
                  ) : null}
                </View>
                <AntIcon name="RightOutlined" size={14} color={Colors.inkTertiary} />
              </Pressable>
            ))
          : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  spinner: {
    padding: 24,
  },
  state: {
    gap: 10,
    padding: 16,
  },
  stateTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  pressed: {
    opacity: 0.85,
  },
  cardText: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getTemplateDetail } from '@/admin/api/templates';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { StatusTag } from '@/admin/components/user-row';
import { VersionRow } from '@/admin/components/version-row';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';
import { Colors, Radius } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/**
 * AD-31 "Chi tiết template": the version in use with its record count, the structure A/B/C/D and the version history.
 * Nothing here deletes a template or a version; only the draft row opens something (the draft screen of plan 05).
 */
export default function AdminTemplateDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getTemplateDetail(id), [id]);
  const resource = useAdminResource(load);
  const detail = resource.state.kind === 'ready' ? resource.state.data : undefined;

  function openDraft() {
    router.push(Routes.admin.templateDraft(id));
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title={detail?.name ?? 'Template'}
        subtitle={detail?.sizeLabel}
        illustration={detail ? <MedicalRecordIllustration size={66} /> : undefined}
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: AD-31 draws no empty or error state; "Không tải được template" is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="Không có template" errorTitle="Không tải được template">
          {(data) => (
            <>
              {data.current ? (
                <View style={styles.hero}>
                  {/* Design: an orange disc of 160 px, 44 px out of the top right corner, clipped by the card. */}
                  <View pointerEvents="none" style={styles.disc}>
                    <View style={styles.discShape} />
                  </View>
                  <View style={styles.heroText}>
                    <View style={styles.tagRow}>
                      <StatusTag label={`${data.current.version} · ${data.current.statusLabel}`} tone="success" />
                    </View>
                    <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.usage}>
                      {data.current.usageLabel}
                    </ThemedText>
                    {data.current.publishedLabel !== '' ? (
                      <ThemedText themeColor="onPrimary" style={styles.published}>
                        {data.current.publishedLabel}
                      </ThemedText>
                    ) : null}
                  </View>
                </View>
              ) : null}

              {data.structure.length > 0 ? (
                <View style={styles.structure}>
                  <ThemedText style={styles.structureTitle}>Cấu trúc</ThemedText>
                  {data.structure.map((part) => (
                    <View
                      key={part.code}
                      accessible
                      accessibilityLabel={`${part.code} · ${part.name}, ${part.variables} biến`}
                      style={styles.structureRow}>
                      <ThemedText style={styles.structureName}>{`${part.code} · ${part.name}`}</ThemedText>
                      <ThemedText themeColor="textSecondary" style={styles.structureCount}>
                        {`${part.variables} biến`}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              ) : null}

              <View>
                <ThemedText themeColor="inkTertiary" style={styles.sectionLabel}>
                  LỊCH SỬ VERSION
                </ThemedText>
                {/* ASSUMPTION [Inference]: the design draws "›" on every row but no target; only the draft row has one (the
                    version compare is plan 05), so the other rows are plain. Needs designer sign-off. */}
                {data.versions.map((version) => (
                  <VersionRow key={version.version} item={version} onPress={version.isDraft ? openDraft : undefined} />
                ))}
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {detail ? (
        <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
          {detail.draftVersion !== null ? (
            <Button label={`Mở bản nháp ${detail.draftVersion}`} shape="pill" onPress={openDraft} />
          ) : null}
          <Button
            label="Xem như bệnh nhân / bác sĩ"
            variant="secondary"
            shape="pill"
            disabled={detail.preview === null}
            onPress={() => {
              if (detail.preview) {
                router.push(Routes.admin.templatePreview(detail.preview.templateId, detail.preview.version));
              }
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
  // Design: radius 24, purple, padding 18.
  hero: {
    padding: 18,
    borderRadius: 24,
    backgroundColor: Colors.primary,
  },
  disc: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    overflow: 'hidden',
  },
  discShape: {
    position: 'absolute',
    right: -44,
    top: -44,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Colors.accent,
    opacity: 0.9,
  },
  heroText: {
    gap: 6,
  },
  tagRow: {
    flexDirection: 'row',
    gap: 6,
  },
  usage: {
    maxWidth: 230,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  published: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
    opacity: 0.9,
  },
  // Design: white, radius 16, 1 px light border, padding 14, gap 10.
  structure: {
    gap: 10,
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  structureTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  structureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  structureName: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  structureCount: {
    fontSize: 14,
    lineHeight: 20,
  },
  // Design: 12/600, letter spacing 0.8.
  sectionLabel: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  // Design: padding 12 24 8, transparent with no line (the design's colour mode; only its mono mode draws white and a line), gap 8 between the two buttons.
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

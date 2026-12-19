import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { useEntityEditor } from '@/admin/logic/use-entity-editor';
import { getTemplateDetail } from '@/admin/api/templates';
import {
  deleteLiveTemplate,
  getLiveTemplate,
  kindLabel,
  saveLiveTemplate,
  setLiveTemplateActive,
  TEMPLATE_ACTIVE_LABEL,
  TEMPLATE_FORM_FIELDS,
  TEMPLATE_INACTIVE_LABEL,
  templateFormValues,
  type LiveTemplateDetail,
} from '@/admin/api/backend/templates';
import {
  deleteQuestion,
  deleteSection,
  isEditableQuestion,
  QUESTION_FORM_FIELDS,
  questionFormValues,
  saveQuestion,
  saveSection,
  SECTION_FORM_FIELDS,
  sectionFormValues,
} from '@/admin/api/backend/template-editor';
import { EntityEditorSheets } from '@/admin/components/entity-form-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { StatusTag } from '@/admin/components/user-row';
import { VersionRow } from '@/admin/components/version-row';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { showAlert } from '@/shared/components/ui/dialog';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';
import { Colors, Radius } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/**
 * AD-31 "Chi tiết template": the version in use with its record count, the structure A/B/C/D and the version history.
 * Nothing here deletes a template or a version; only the draft row opens something (the draft screen of plan 05).
 * With the backend the screen is `LiveTemplateDetailScreen` (tasks 6.9, 6.10).
 */
export default function AdminTemplateDetailScreen() {
  return getApiBaseUrl() ? <LiveTemplateDetailScreen /> : <MockTemplateDetailScreen />;
}

function MockTemplateDetailScreen() {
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

// --- With the backend (tasks 6.9, 6.10) ------------------------------------------------------------------------------------------

/** "12 câu hỏi · 3 phần", or what is missing. */
function sizeLabel(detail: LiveTemplateDetail): string {
  if (detail.sections.length === 0) {
    return 'Chưa có phần nào';
  }
  return `${detail.questionCount} câu hỏi · ${detail.sections.length} phần`;
}

/**
 * AD-31 with the backend: status and size of the template, its sections with their question counts, and the actions the
 * backend has: edit the details or delete (pencil in the header), switch "Đang dùng" / "Ngừng dùng", and preview. The backend
 * keeps no version history, so the history list of the mock is not drawn. Sections and questions are edited here too
 * (task 6.11): tap a section or a question to edit or delete it, or use "Thêm câu hỏi" and "Thêm phần".
 */
function LiveTemplateDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const resource = useAdminResource(() => getLiveTemplate(id));
  const { reload } = resource;
  const detail = resource.state.kind === 'ready' ? resource.state.data : undefined;
  const [switching, setSwitching] = useState(false);
  const firstFocus = useRef(true);

  // Back from the preview, or from the section editor of task 6.11.
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  const editor = useEntityEditor({
    empty: () => (detail ? templateFormValues(detail) : {}),
    save: async (values, editingId) => {
      await saveLiveTemplate(values, editingId);
    },
    remove: deleteLiveTemplate,
    onDone: (action) => (action === 'deleted' ? router.back() : reload()),
  });

  const sectionEditor = useEntityEditor({
    empty: () => sectionFormValues(),
    save: async (values, sectionId) => {
      if (detail) await saveSection(detail, values, sectionId);
    },
    remove: deleteSection,
    onDone: () => reload(),
  });

  const questionEditor = useEntityEditor({
    empty: () => questionFormValues(''),
    save: async (values, questionId) => {
      if (detail) await saveQuestion(detail, values, questionId);
    },
    remove: deleteQuestion,
    onDone: () => reload(),
  });

  function confirmSwitch(target: LiveTemplateDetail) {
    const nextActive = !target.active;
    showAlert(
      nextActive ? 'Dùng lại template này?' : 'Ngừng dùng template này?',
      nextActive
        ? 'Bác sĩ sẽ chọn được template này khi tạo hồ sơ mới.'
        : 'Bác sĩ không chọn được template này cho hồ sơ mới nữa. Hồ sơ đã tạo từ template vẫn giữ nguyên.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: nextActive ? TEMPLATE_ACTIVE_LABEL : TEMPLATE_INACTIVE_LABEL,
          onPress: () => {
            setSwitching(true);
            setLiveTemplateActive(target.id, nextActive)
              .then(reload)
              .catch((error: unknown) =>
                showAlert('Không đổi được trạng thái', error instanceof Error ? error.message : 'Thử lại sau.'),
              )
              .finally(() => setSwitching(false));
          },
        },
      ],
    );
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title={detail?.name ?? 'Template'}
        subtitle={detail ? `${detail.id} · ${detail.versionLabel}` : undefined}
        illustration={detail ? <MedicalRecordIllustration size={66} /> : undefined}
        action={
          detail
            ? { icon: 'EditOutlined', label: 'Sửa template', onPress: () => editor.openEdit(detail.id, templateFormValues(detail)) }
            : undefined
        }
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={resource} emptyTitle="Không có template" errorTitle="Không tải được template">
          {(data) => (
            <>
              <View style={styles.hero}>
                <View pointerEvents="none" style={styles.disc}>
                  <View style={styles.discShape} />
                </View>
                <View style={styles.heroText}>
                  <View style={styles.tagRow}>
                    <StatusTag
                      label={`${data.versionLabel} · ${data.active ? TEMPLATE_ACTIVE_LABEL : TEMPLATE_INACTIVE_LABEL}`}
                      tone={data.active ? 'success' : 'default'}
                    />
                    <StatusTag label={kindLabel(data.kind)} tone="default" />
                  </View>
                  <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.usage}>
                    {sizeLabel(data)}
                  </ThemedText>
                  {data.description !== '' ? (
                    <ThemedText themeColor="onPrimary" style={styles.published}>
                      {data.description}
                    </ThemedText>
                  ) : null}
                  {data.updatedLabel !== '' ? (
                    <ThemedText themeColor="onPrimary" style={styles.published}>
                      {`Sửa lần cuối ${data.updatedLabel}`}
                    </ThemedText>
                  ) : null}
                </View>
              </View>

              <View style={styles.structure}>
                <ThemedText style={styles.structureTitle}>Cấu trúc</ThemedText>
                {data.sections.length === 0 ? (
                  <ThemedText themeColor="textSecondary" style={styles.structureName}>
                    Template chưa có phần nào.
                  </ThemedText>
                ) : (
                  data.sections.map((section, index) => (
                    <View key={section.id} style={styles.liveSection}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Phần ${index + 1}, ${section.title}, ${section.questions.length} câu, ${section.filledByLabel}. Sửa phần này`}
                        onPress={() => sectionEditor.openEdit(section.id, sectionFormValues(section))}
                        style={({ pressed }) => [styles.sectionHead, pressed && styles.pressed]}>
                        <View style={styles.structureRow}>
                          <ThemedText style={styles.sectionName}>{`${index + 1}. ${section.title}`}</ThemedText>
                          <ThemedText themeColor="textSecondary" style={styles.structureCount}>
                            {`${section.questions.length} câu`}
                          </ThemedText>
                        </View>
                        <ThemedText themeColor="inkTertiary" style={styles.sectionMeta}>
                          {section.required ? `${section.filledByLabel} · bắt buộc` : section.filledByLabel}
                        </ThemedText>
                      </Pressable>
                      {section.questions.map((question, questionIndex) => {
                        const editable = isEditableQuestion(question);
                        return (
                          <Pressable
                            key={question.id}
                            accessibilityRole={editable ? 'button' : 'text'}
                            accessibilityLabel={`Câu ${questionIndex + 1}, ${question.text}, ${question.typeLabel}${editable ? '. Sửa câu hỏi' : ''}`}
                            disabled={!editable}
                            onPress={() => questionEditor.openEdit(question.id, questionFormValues(section.id, question))}
                            style={({ pressed }) => [styles.questionRow, pressed && styles.pressed]}>
                            <ThemedText numberOfLines={2} style={styles.questionText}>
                              {`${questionIndex + 1}. ${question.text}`}
                            </ThemedText>
                            <ThemedText themeColor="inkTertiary" style={styles.sectionMeta}>
                              {[question.typeLabel, question.required ? 'bắt buộc' : '', question.options.length > 0 ? `${question.options.length} lựa chọn` : '']
                                .filter(Boolean)
                                .join(' · ')}
                            </ThemedText>
                          </Pressable>
                        );
                      })}
                      <View style={styles.addQuestion}>
                        <Button
                          label="Thêm câu hỏi"
                          variant="secondary"
                          shape="pill"
                          onPress={() => questionEditor.openCreate(questionFormValues(section.id))}
                        />
                      </View>
                    </View>
                  ))
                )}
                <Button label="Thêm phần" variant="secondary" shape="pill" onPress={() => sectionEditor.openCreate()} />
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {detail ? (
        <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
          <Button
            label="Xem như bệnh nhân / bác sĩ"
            shape="pill"
            disabled={detail.sections.length === 0}
            onPress={() => router.push(Routes.admin.templatePreview(detail.id, detail.versionLabel))}
          />
          <Button
            label={detail.active ? 'Ngừng dùng template' : 'Dùng lại template'}
            variant="secondary"
            shape="pill"
            loading={switching}
            onPress={() => confirmSwitch(detail)}
          />
        </View>
      ) : null}

      <EntityEditorSheets
        editor={sectionEditor}
        fields={SECTION_FORM_FIELDS}
        createTitle="Thêm phần"
        editTitle="Sửa phần"
        deleteTitle="Xoá phần này?"
        deleteMessage="Xoá cả các câu hỏi trong phần. Phần đã có câu trả lời trong hồ sơ thì máy chủ không cho xoá."
      />
      <EntityEditorSheets
        editor={questionEditor}
        fields={QUESTION_FORM_FIELDS}
        createTitle="Thêm câu hỏi"
        editTitle="Sửa câu hỏi"
        deleteTitle="Xoá câu hỏi này?"
        deleteMessage="Câu hỏi đã có câu trả lời trong hồ sơ thì máy chủ không cho xoá."
      />
      <EntityEditorSheets
        editor={editor}
        fields={TEMPLATE_FORM_FIELDS.edit}
        createTitle="Tạo template"
        editTitle="Sửa template"
        deleteTitle="Xoá template này?"
        deleteMessage="Template đã dùng để tạo hồ sơ bệnh án thì máy chủ không cho xoá; khi đó hãy chuyển sang Ngừng dùng."
      />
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
  liveSection: {
    gap: 6,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderSecondary,
  },
  sectionHead: {
    gap: 2,
  },
  sectionName: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  questionRow: {
    gap: 2,
    marginLeft: 12,
    paddingVertical: 4,
  },
  questionText: {
    fontSize: 14,
    lineHeight: 20,
  },
  addQuestion: {
    marginLeft: 12,
  },
  pressed: {
    opacity: 0.6,
  },
  sectionMeta: {
    fontSize: 12,
    lineHeight: 18,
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

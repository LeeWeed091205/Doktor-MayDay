import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { listRules } from '@/admin/api/rules';
import { AdminMenuRow } from '@/admin/components/admin-menu-row';
import { SafetyRulesIllustration } from '@/admin/components/illustrations/safety-rules';
import { RuleRow } from '@/admin/components/rule-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { SegmentedTabs } from '@/admin/components/segmented-tabs';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { Routes } from '@/routes';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type Section = 'template' | 'rules' | 'catalog';

const SECTION_OPTIONS: { value: Section; label: string }[] = [
  { value: 'template', label: 'Template' },
  { value: 'rules', label: 'Quy tắc' },
  { value: 'catalog', label: 'Danh mục' },
];

// ASSUMPTION [Inference]: the SPEC draws only the catalog `tinh_trang_benh` (AD-36), as on the template tab.
const FIRST_CATALOG_KEY = 'tinh_trang_benh';

/**
 * AD-40 "Bảng an toàn phản vệ": the four WAO / EAACI standards. Only TC4 has a detail (AD-41). The screen reloads when it
 * gets focus again, so the scope label shows a facility turned off on AD-41.
 */
function AdminRulesScreen() {
  const router = useRouter();
  const resource = useAdminResource(listRules);
  const firstFocus = useRef(true);
  const { reload } = resource;

  // The first focus is the mount, which already loads; later ones are a return from AD-41.
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  function choose(section: Section) {
    if (section === 'template') {
      // [Unverified] going back to a tab from a nested stack: only the emulator can confirm it.
      router.navigate(Routes.admin.templates);
    } else if (section === 'catalog') {
      router.push(Routes.admin.catalog(FIRST_CATALOG_KEY));
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Tiêu chuẩn phản vệ"
        subtitle="WAO / EAACI 2020 · 4 tiêu chuẩn"
        illustration={<SafetyRulesIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <SegmentedTabs options={SECTION_OPTIONS} value="rules" onChange={choose} />

        {/* Needs designer sign-off: AD-40 draws no empty or error state; both titles are the agent's wording. */}
        <AdminResourceView
          resource={resource}
          isEmpty={(data) => data.items.length === 0}
          emptyTitle="Chưa có quy tắc"
          errorTitle="Không tải được quy tắc">
          {(data) => (
            <View style={styles.list}>
              {data.items.map((rule) => (
                <RuleRow key={rule.id} rule={rule} onPress={rule.hasDetail ? () => router.push(Routes.admin.rule(rule.id)) : undefined} />
              ))}
            </View>
          )}
        </AdminResourceView>

        <View style={styles.info}>
          <AntIcon name="InfoCircleFilled" size={16} color={Colors.primary} />
          <ThemedText style={styles.infoText}>
            Nội dung 4 tiêu chuẩn lấy từ Data Dictionary v2.0 mục V.1. Câu chữ hiển thị cần bác sĩ duyệt.
          </ThemedText>
        </View>

        {/* ASSUMPTION: the design has no screen to add a rule, so the button is drawn and turned off. */}
        <Button label="Thêm quy tắc" variant="secondary" disabled />

        {/* ASSUMPTION [Inference]: AD-43 belongs to "Quy tắc ›" in the SPEC and has no other entry; the label is its title. */}
        <AdminMenuRow icon="ExperimentOutlined" label="Ngưỡng endotype CSU" onPress={() => router.push(Routes.admin.endotype())} />
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 12.
  content: {
    gap: 12,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  list: {
    gap: 12,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});

export default mockOnlyScreen(AdminRulesScreen, 'Tiêu chuẩn phản vệ');

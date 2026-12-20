import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatInt } from '@/admin/logic/format';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getOverview, type AdminHref } from '@/admin/api/overview';
import { AttentionRow } from '@/admin/components/attention-row';
import { StatTile } from '@/admin/components/stat-tile';
import { AdminEmptyState, AdminResourceView } from '@/admin/components/states';
import { AiAssistantIllustration } from '@/shared/components/attachments/illustrations/ai-assistant';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { getCurrentSession } from '@/shared/auth/session';
import { Colors, FontFamily } from '@/shared/constants/theme';

// ASSUMPTION: the name of the SPEC example, used when the session carries none (for instance a session made by hand).
const FALLBACK_ADMIN_NAME = 'Trần Thu Hà';

/** First letter of the first and of the last word: "Trần Thu Hà" -> "TH". */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '';
  }
  const first = words[0].charAt(0);
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : '';
  return `${first}${last}`.toUpperCase();
}

/**
 * AD-10 "Tổng quan": who is signed in, the system status on the purple card and the "Cần xử lý" list.
 * The tab bar is drawn by `(main)/_layout.tsx`, not here.
 */
export default function AdminOverviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(getOverview);
  const adminName = getCurrentSession()?.adminName ?? FALLBACK_ADMIN_NAME;

  const bellCount = resource.state.kind === 'ready' ? resource.state.data.bellCount : undefined;

  function open(target: AdminHref) {
    router.push(target);
  }

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        <View style={styles.who}>
          <View style={styles.avatar}>
            <ThemedText themeColor="primary" style={styles.avatarText}>
              {initialsOf(adminName)}
            </ThemedText>
          </View>
          <View style={styles.greeting}>
            <ThemedText themeColor="inkTertiary" style={styles.role}>
              Quản trị hệ thống
            </ThemedText>
            <ThemedText accessibilityRole="header" style={styles.name}>
              {adminName}
            </ThemedText>
          </View>
          {bellCount !== undefined ? (
            // ASSUMPTION: AD-10 draws no target for the bell; it opens AD-14 ("4 cảnh báo mở" matches its count of 4).
            // The label is agent copy.
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Cảnh báo bất thường, ${bellCount} đang mở`}
              onPress={() => open('/admin/anomalies')}
              style={styles.bell}>
              <AntIcon name="BellOutlined" size={24} color={Colors.text} />
              <View style={styles.badge}>
                <ThemedText themeColor="onPrimary" style={styles.badgeText}>
                  {bellCount}
                </ThemedText>
              </View>
            </Pressable>
          ) : null}
        </View>

        {/* `errorTitle` is the agent's wording. Only the "Cần xử lý" list has an empty state, so `isEmpty` is not given. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được tổng quan">
          {(overview) => (
            <>
              <View style={styles.hero}>
                <View pointerEvents="none" style={styles.heroDecor}>
                  <View style={styles.heroCircleCoral} />
                  <View style={styles.heroCircleFaint} />
                </View>
                {/* ASSUMPTION: the picture opens AD-13 (same picture as its header); the design draws no target. With the
                    backend AD-13 is not on the server (6.14), so the picture only decorates. */}
                {overview.live ? (
                  <View pointerEvents="none" style={styles.heroPicture}>
                    <AiAssistantIllustration size={150} />
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="CDSS & nghiên cứu"
                    onPress={() => open('/admin/cdss')}
                    style={styles.heroPicture}>
                    <AiAssistantIllustration size={150} />
                  </Pressable>
                )}
                <View style={styles.heroText}>
                  <ThemedText themeColor="onPrimary" style={styles.heroDate}>
                    {overview.dateLabel}
                  </ThemedText>
                  <ThemedText themeColor="onPrimary" accessibilityRole="header" style={styles.heroStatus}>
                    {overview.statusLine}
                  </ThemedText>
                </View>
                {/* Four tiles do not fit in one row on a phone: two rows of two. */}
                {(overview.stats.length > 3 ? [overview.stats.slice(0, 2), overview.stats.slice(2)] : [overview.stats]).map((row) => (
                  <View key={row.map((stat) => stat.label).join('|')} style={styles.heroStats}>
                    {row.map((stat) => (
                      <StatTile key={stat.label} tone="onPrimary" label={stat.label} value={formatInt(stat.value)} />
                    ))}
                  </View>
                ))}
              </View>

              {overview.live ? null : (
                <View style={styles.section}>
                  <View style={styles.sectionHead}>
                    <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
                      Cần xử lý
                    </ThemedText>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Xem tất cả"
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 0 }}
                      onPress={() => open('/admin/anomalies')}>
                      <ThemedText themeColor="primary" style={styles.sectionLink}>
                        Xem tất cả
                      </ThemedText>
                    </Pressable>
                  </View>
                  {overview.attention.length === 0 ? (
                    // `title` is the agent's wording (Needs designer sign-off): AD-10 draws no empty list.
                    <AdminEmptyState title="Không có mục cần xử lý" />
                  ) : (
                    overview.attention.map((item) => (
                      <AttentionRow
                        key={item.id}
                        item={item}
                        onPress={item.target ? () => open(item.target as AdminHref) : undefined}
                      />
                    ))
                  )}
                </View>
              )}
            </>
          )}
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  avatarText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  greeting: {
    flex: 1,
    minWidth: 0,
  },
  role: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  name: {
    fontFamily: FontFamily.heading,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
  },
  bell: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Design: red pill, 18 high, 2 px white border, 6 px in from the top right of the 44 px box.
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.error,
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: 600,
    fontVariant: ['tabular-nums'],
  },
  // Design: purple card, radius 24, padding 20 18 18, gap 14, 36 px below the greeting so the picture can stand above it.
  hero: {
    marginTop: 36,
    gap: 14,
    paddingTop: 20,
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    // Design: 0 14px 28px -12px rgba(75,75,163,.65). RN has no spread radius, so the radius is smaller.
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.65,
    shadowRadius: 14,
    elevation: 8,
  },
  heroDecor: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 24,
    overflow: 'hidden',
  },
  heroCircleCoral: {
    position: 'absolute',
    right: -50,
    top: -50,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: Colors.accent,
    opacity: 0.9,
  },
  // ASSUMPTION: the design uses white at 6 %; the nearest token is `heroDotFaint` (8 %).
  heroCircleFaint: {
    position: 'absolute',
    left: -40,
    bottom: -70,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Colors.heroDotFaint,
  },
  // Design: 150 px picture turned 10 degrees, 48 px above and 14 px past the card edge, with a purple shadow.
  heroPicture: {
    position: 'absolute',
    right: -14,
    top: -48,
    zIndex: 1,
    transform: [{ rotate: '10deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  heroText: {
    maxWidth: 200,
    gap: 4,
    zIndex: 2,
  },
  heroDate: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
    opacity: 0.9,
  },
  heroStatus: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 8,
    zIndex: 2,
  },
  section: {
    gap: 10,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 600,
  },
  sectionLink: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});

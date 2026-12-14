import { StyleSheet, View } from 'react-native';

import type { AdminProfile } from '@/admin/api/profile';
import { AdminIllustration } from '@/admin/components/illustrations/admin';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';

type AdminProfileCardProps = {
  profile: AdminProfile;
};

/** The top of AD-70: round picture, name, role line, and the card with user name, unit (read-only) and who granted the account. */
export function AdminProfileCard({ profile }: AdminProfileCardProps) {
  return (
    <>
      <View style={styles.who}>
        {/* Design: a 120 px disc with a 6 px ring (`0 0 0 6px #efeffa`) and a drop shadow; the clip sits on an inner view so the shadow is not cut. */}
        <View style={styles.ring}>
          <View style={styles.avatar}>
            <AdminIllustration size={120} />
          </View>
        </View>
        <ThemedText accessibilityRole="header" style={styles.name}>
          {profile.name}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.role}>
          {profile.roleLabel}
        </ThemedText>
      </View>

      {profile.username || profile.unit || profile.grantedBy ? (
        <View style={styles.card}>
          <InfoLine label="Tên đăng nhập" value={profile.username} />
          <InfoLine label="Khoa / phòng" value={profile.unit ? `${profile.unit} · chỉ đọc` : ''} />
          <InfoLine label="Cấp bởi" value={profile.grantedBy} />
        </View>
      ) : null}
    </>
  );
}

/** Not shown without a value (the backend has no such data). */
function InfoLine({ label, value }: { label: string; value?: string }) {
  if (!value) {
    return null;
  }
  // A long value (a hospital or branch name) would wrap in half of the row and leave a ragged right-aligned orphan:
  // it goes under its label instead, at the full width.
  const stacked = value.length > 24;
  return (
    <View style={stacked ? styles.lineStacked : styles.line}>
      <ThemedText themeColor="textSecondary" style={[styles.lineText, styles.lineLabel]}>
        {label}
      </ThemedText>
      <ThemedText style={[styles.lineText, styles.lineValue, stacked && styles.lineValueStacked]}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  who: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
  },
  ring: {
    width: 132,
    height: 132,
    borderRadius: 66,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
    // Design: 0 14px 24px -6px rgba(43,42,94,.45). RN has no spread radius, so the radius is smaller.
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 6,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
  },
  name: {
    fontFamily: FontFamily.heading,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  role: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  card: {
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: Colors.fillQuaternary,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  lineStacked: {
    gap: 2,
    paddingVertical: 4,
  },
  lineValueStacked: {
    textAlign: 'left',
  },
  lineText: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  lineLabel: {
    flexShrink: 0,
  },
  lineValue: {
    flexShrink: 1,
    fontWeight: 500,
    textAlign: 'right',
  },
});

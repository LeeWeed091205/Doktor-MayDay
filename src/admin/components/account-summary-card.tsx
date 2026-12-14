import { StyleSheet, View } from 'react-native';

import type { DoctorDetail } from '@/admin/api/users';
import { DetailCard, DetailField } from '@/admin/components/detail-field';
import { AccountStatusBadge, StatusTag } from '@/admin/components/user-row';
import { DoctorFemaleIllustration } from '@/shared/components/auth/illustrations/doctor-female';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';

/**
 * The top of AD-21: the purple card with the doctor's picture, name, user name · unit and two tags, then the grey card with the
 * six pairs (Vai trò, Chuyên khoa, Email, SĐT, Đăng nhập gần nhất, Tạo bởi). Renders two blocks; the screen's gap separates them.
 */
export function AccountSummaryCard({ detail }: { detail: DoctorDetail }) {
  return (
    <>
      <View style={styles.hero}>
        {/* Design: an orange disc of 160 px, 44 px out of the top right corner, clipped by the card. */}
        <View pointerEvents="none" style={styles.disc}>
          <View style={styles.discShape} />
        </View>
        <View pointerEvents="none" style={styles.picture}>
          <DoctorFemaleIllustration size={130} />
        </View>
        <View style={styles.text}>
          <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.name}>
            {detail.name}
          </ThemedText>
          <ThemedText themeColor="onPrimary" style={styles.line}>
            {`${detail.username} · ${detail.unit}`}
          </ThemedText>
          <View style={styles.tags}>
            <AccountStatusBadge status={detail.status} />
            {/* Needs designer sign-off: AD-21 draws only "2FA bật"; "2FA tắt" is the agent's wording for an account without 2FA.
                The backend has no 2FA, so the tag is hidden there. */}
            {detail.twoFactorEnabled === undefined ? null : (
              <StatusTag label={detail.twoFactorEnabled ? '2FA bật' : '2FA tắt'} tone={detail.twoFactorEnabled ? 'primary' : 'gold'} />
            )}
          </View>
        </View>
      </View>

      <DetailCard>
        {/* A line the backend does not have (undefined) is hidden. */}
        <DetailField label="Vai trò" value={detail.roleLabel} />
        {detail.specialty === undefined ? null : <DetailField label="Chuyên khoa" value={detail.specialty} />}
        {detail.email === undefined ? null : <DetailField label="Email" value={detail.email} />}
        <DetailField label="SĐT" value={detail.phoneMasked} />
        {detail.lastLogin === undefined ? null : <DetailField label="Đăng nhập gần nhất" value={detail.lastLogin} />}
        {detail.createdBy === undefined ? null : <DetailField label="Tạo bởi" value={detail.createdBy} />}
      </DetailCard>
    </>
  );
}

const styles = StyleSheet.create({
  // Design: radius 24, purple, padding 18, gap 6.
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
  // Design: 130 px at right 0, top 4, with two purple drop shadows.
  picture: {
    position: 'absolute',
    right: 0,
    top: 4,
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
  },
  text: {
    gap: 6,
  },
  name: {
    maxWidth: 220,
    fontFamily: FontFamily.heading,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  line: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
    opacity: 0.9,
  },
  tags: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
});

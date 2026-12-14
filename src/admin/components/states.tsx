import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import type { AdminResource } from '@/admin/logic/use-admin-resource';
import { ApiError } from '@/shared/api/client';
import { PendingAccountIllustration } from '@/admin/components/illustrations/pending-account';
import { PatientLoadFailedIllustration } from '@/patient/components/illustrations/patient-load-failed';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

// AD-71 draws the empty state above the load-failed state on one screen ("Trên: trạng thái trống. Dưới: lỗi tải có nút
// thử lại."): the note is a design remark, not text of the app. The two blocks share one layout, kept in `StateBlock`.

type StateBlockProps = {
  illustration: ReactNode;
  title: string;
  message?: string;
  children?: ReactNode;
};

/** Picture (150), title (18/600), grey text (14/21, at most 280 wide), optional action: the column both states of AD-71 use. */
function StateBlock({ illustration, title, message, children }: StateBlockProps) {
  return (
    <View style={styles.block}>
      <View style={styles.picture}>{illustration}</View>
      <ThemedText accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      {message ? (
        <ThemedText themeColor="textSecondary" style={styles.message}>
          {message}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

type AdminEmptyStateProps = {
  title: string;
  /** Screen specific, e.g. "Đăng ký mới của bác sĩ sẽ hiện ở đây." The screen passes it: this file holds no screen text. */
  message?: string;
  /** Replaces the default picture (`PendingAccountIllustration`). */
  illustration?: ReactNode;
};

/** AD-71 top: a list or a screen with nothing to show. */
export function AdminEmptyState({ title, message, illustration }: AdminEmptyStateProps) {
  return (
    <StateBlock illustration={illustration ?? <PendingAccountIllustration size={150} />} title={title} message={message} />
  );
}

type AdminLoadErrorProps = {
  title: string;
  message?: string;
  /** Attempts that already failed; shown in the default text as "Đã thử lại n lần." */
  attempts?: number;
  onRetry: () => void;
};

// ASSUMPTION: the SPEC text "Máy chủ không phản hồi. Đã thử lại 3 lần." is the default. When only one attempt ran (a 4xx
// answer is not retried) "Đã thử lại 1 lần" would be false, so that sentence is left out.
function defaultLoadErrorMessage(attempts?: number): string {
  if (attempts !== undefined && attempts > 1) {
    return `Máy chủ không phản hồi. Đã thử lại ${attempts} lần.`;
  }
  return 'Máy chủ không phản hồi.';
}

/** AD-71 bottom: the load failed after the automatic retries. "Thử lại" starts a new round. */
export function AdminLoadError({ title, message, attempts, onRetry }: AdminLoadErrorProps) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.fullWidth}>
      <StateBlock
        illustration={<PatientLoadFailedIllustration size={150} />}
        title={title}
        message={message ?? defaultLoadErrorMessage(attempts)}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thử lại"
          onPress={onRetry}
          style={({ pressed }) => [styles.retry, pressed && styles.retryPressed]}>
          <ThemedText themeColor="onPrimary" style={styles.retryLabel}>
            Thử lại
          </ThemedText>
        </Pressable>
      </StateBlock>
    </View>
  );
}

type AdminLoadingProps = {
  label?: string;
};

/** ASSUMPTION: the design has no loading screen for admin; a centred spinner stands in. `label` is read by screen readers only. */
export function AdminLoading({ label = 'Đang tải' }: AdminLoadingProps) {
  return (
    <View accessibilityLabel={label} accessibilityRole="progressbar" accessibilityState={{ busy: true }} style={styles.loading}>
      <ActivityIndicator color={Colors.primary} size="large" />
    </View>
  );
}

type AdminResourceViewProps<T> = {
  resource: AdminResource<T>;
  /** When it returns true for the loaded data, the empty state is shown instead of `children`. */
  isEmpty?: (data: T) => boolean;
  emptyTitle: string;
  emptyMessage?: string;
  errorTitle: string;
  children: (data: T) => ReactNode;
};

/** Wires a `useAdminResource` to the shared states: loading, load error with "Thử lại", empty, or the screen body. */
export function AdminResourceView<T>({
  resource,
  isEmpty,
  emptyTitle,
  emptyMessage,
  errorTitle,
  children,
}: AdminResourceViewProps<T>) {
  const { state, reload } = resource;

  if (state.kind === 'loading') {
    return <AdminLoading />;
  }

  if (state.kind === 'error') {
    // An answer of the backend carries a code and a sentence that says what went wrong (1009 no permission, 1005 with its
    // lookup code): show it. A network failure or a mock error keeps the default "Máy chủ không phản hồi" text.
    const message = state.error instanceof ApiError && state.error.code ? state.error.message : undefined;
    return <AdminLoadError title={errorTitle} message={message} attempts={state.attempts} onRetry={reload} />;
  }

  if (isEmpty?.(state.data)) {
    return <AdminEmptyState title={emptyTitle} message={emptyMessage} />;
  }

  return <>{children(state.data)}</>;
}

const styles = StyleSheet.create({
  fullWidth: {
    alignSelf: 'stretch',
  },
  block: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 8,
  },
  picture: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
    textAlign: 'center',
  },
  message: {
    maxWidth: 280,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
    textAlign: 'center',
  },
  // Design: a 44 px high pill with 24 px side padding, primary fill, white 15/600. The shared Button is 52 px high.
  retry: {
    minHeight: 44,
    paddingHorizontal: 24,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  retryPressed: {
    backgroundColor: Colors.primaryActive,
  },
  retryLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  loading: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 48,
  },
});

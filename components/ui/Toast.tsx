import { CircleAlert, CircleCheck, Info, X, type LucideIcon } from 'lucide-react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, FadeOut, FadeOutUp, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../../lib/i18n/i18n';
import { motion } from '../../lib/theme/motion';
import { useTheme } from '../../lib/theme/theme';
import { elevation, iconSize, radius, spacing, statusColors, textStyles, touchTarget } from '../../lib/theme/tokens';

export type ToastTone = 'info' | 'success' | 'error';

export type ToastOptions = {
  /** Already-localised message. */
  message: string;
  tone?: ToastTone;
};

type ToastEntry = Required<ToastOptions> & { id: number };

type ToastContextValue = {
  show: (options: ToastOptions) => void;
  hide: () => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_ICON: Record<ToastTone, LucideIcon> = {
  info: Info,
  success: CircleCheck,
  error: CircleAlert,
};

/**
 * Shows one short, non-blocking message at a time at the top of the screen.
 * Use for confirmations and recoverable errors; use an inline `error-state` for errors
 * that block the screen. Mounted once in `AppProviders`.
 */
export function ToastProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<ToastEntry | null>(null);
  const nextId = useRef(0);

  const hide = useCallback(() => setToast(null), []);
  const show = useCallback(({ message, tone = 'info' }: ToastOptions) => {
    nextId.current += 1;
    setToast({ id: nextId.current, message, tone });
    AccessibilityInfo.announceForAccessibility(message);
  }, []);

  // Auto-dismiss: a toast never stays up indefinitely.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, motion.toastVisible);
    return () => clearTimeout(timer);
  }, [toast, hide]);

  const value = useMemo(() => ({ show, hide }), [show, hide]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? <ToastView key={toast.id} toast={toast} onDismiss={hide} /> : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside <ToastProvider> (mounted in AppProviders).');
  }
  return context;
}

function ToastView({ toast, onDismiss }: { toast: ToastEntry; onDismiss: () => void }) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const tone = statusColors[toast.tone];
  const Icon = TONE_ICON[toast.tone];
  const fg = isDark ? tone.fgDark : tone.fg;

  const entering = reducedMotion
    ? FadeIn.duration(motion.reducedMotionFade)
    : FadeInUp.duration(motion.screenTransition);
  const exiting = reducedMotion
    ? FadeOut.duration(motion.reducedMotionFade)
    : FadeOutUp.duration(motion.screenTransition);

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + spacing.compact }]}>
      <Animated.View
        entering={entering}
        exiting={exiting}
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          elevation.overlay,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={[styles.iconWell, { backgroundColor: isDark ? tone.bgDark : tone.bg }]}>
          <Icon size={iconSize.md} color={fg} strokeWidth={2} />
        </View>
        <Text style={[textStyles.bodyStrong, styles.message, { color: colors.foreground }]}>{toast.message}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.dismissNotification')}
          onPress={onDismiss}
          hitSlop={spacing.compact}
          style={styles.dismiss}
        >
          <X size={iconSize.sm} color={colors.muted} strokeWidth={2} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.screenPaddingX,
    right: spacing.screenPaddingX,
    alignItems: 'center',
  },
  toast: {
    width: '100%',
    maxWidth: 560,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.small,
    paddingVertical: spacing.small,
    paddingLeft: spacing.small,
    paddingRight: spacing.micro,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconWell: {
    width: touchTarget - spacing.compact,
    height: touchTarget - spacing.compact,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { flex: 1 },
  dismiss: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

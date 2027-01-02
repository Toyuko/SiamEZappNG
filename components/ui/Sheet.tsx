import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../../lib/i18n/i18n';
import { motion } from '../../lib/theme/motion';
import { useTheme } from '../../lib/theme/theme';
import { elevation, iconSize, radius, scrim, sheetHandle, spacing, textStyles, touchTarget } from '../../lib/theme/tokens';

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Already-localised title; also used as the sheet's accessibility label. */
  title?: string;
  children: ReactNode;
};

/**
 * Bottom sheet for in-screen tasks (pickers, short forms, confirmations).
 * Opaque card surface, not glass: sheets hold body text and form fields (skill §6).
 * Closes on backdrop tap, the close button, and Android back.
 * Full-screen detail flows should use a router `formSheet` route instead.
 */
export function Sheet({ visible, onClose, title, children }: SheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const panelEntering = reducedMotion
    ? FadeIn.duration(motion.reducedMotionFade)
    : SlideInDown.duration(motion.screenTransition);
  const panelExiting = reducedMotion
    ? FadeOut.duration(motion.reducedMotionFade)
    : SlideOutDown.duration(motion.screenTransition);

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <Animated.View
          entering={FadeIn.duration(motion.reducedMotionFade)}
          exiting={FadeOut.duration(motion.reducedMotionFade)}
          style={[StyleSheet.absoluteFill, { backgroundColor: scrim }]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          />
        </Animated.View>
        <Animated.View
          entering={panelEntering}
          exiting={panelExiting}
          accessibilityViewIsModal
          accessibilityLabel={title}
          style={[
            styles.panel,
            elevation.overlay,
            {
              backgroundColor: colors.card,
              paddingBottom: insets.bottom + spacing.standard,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <View style={styles.header}>
            {title ? (
              <Text accessibilityRole="header" style={[textStyles.heading, styles.title, { color: colors.foreground }]}>
                {title}
              </Text>
            ) : (
              <View style={styles.title} />
            )}
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              style={styles.close}
            >
              <X size={iconSize.md} color={colors.muted} strokeWidth={2} />
            </Pressable>
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  panel: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.screenPaddingX,
    paddingTop: spacing.compact,
    maxHeight: '90%',
  },
  handle: {
    alignSelf: 'center',
    width: sheetHandle.width,
    height: sheetHandle.height,
    borderRadius: radius.full,
    marginBottom: spacing.compact,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.compact },
  title: { flex: 1 },
  close: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -spacing.compact,
  },
});

import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Calendar, FileText, Headset, type LucideIcon, ListChecks } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { radius, siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

function tap() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

export function QuickActionsRow() {
  const router = useRouter();
  const { colors } = useTheme();
  const isGuest = useAuthStore((state) => state.isGuest);
  const accessToken = useAuthStore((state) => state.accessToken);
  const isMember = Boolean(accessToken) && !isGuest;

  const actions: Array<{ key: string; label: string; Icon: LucideIcon; onPress: () => void }> = [
    {
      key: 'book',
      label: t('tabs.book'),
      Icon: Calendar,
      onPress: () => router.push('/(tabs)/book'),
    },
    {
      key: 'track',
      label: t('home.quick.track'),
      Icon: ListChecks,
      onPress: () => router.push(isMember ? '/(tabs)/cases' : '/(auth)/login'),
    },
    {
      key: 'documents',
      label: t('tabs.documents'),
      Icon: FileText,
      onPress: () => router.push(isMember ? '/(tabs)/documents' : '/(auth)/login'),
    },
    {
      key: 'support',
      label: t('home.quick.support'),
      Icon: Headset,
      onPress: () => router.push('/(tabs)/contact'),
    },
  ];

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'stretch',
        borderRadius: radius.lg,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
      }}
    >
      {actions.map(({ key, label, Icon, onPress }, index) => (
        <View
          key={key}
          style={{
            flex: 1,
            minWidth: 0,
            borderLeftWidth: index === 0 ? 0 : 1,
            borderLeftColor: colors.border,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => {
              tap();
              onPress();
            }}
            style={({ pressed }) => ({
              minHeight: 68,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingHorizontal: 4,
              paddingVertical: 10,
              backgroundColor: pressed ? siam.blue.tint : 'transparent',
            })}
          >
            <Icon size={18} color={siam.blue.DEFAULT} strokeWidth={1.75} />
            <Text
              numberOfLines={1}
              style={{
                width: '100%',
                fontSize: 11,
                lineHeight: 14,
                fontWeight: '600',
                color: colors.foreground,
                textAlign: 'center',
              }}
            >
              {label}
            </Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

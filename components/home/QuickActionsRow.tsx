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
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {actions.map(({ key, label, Icon, onPress }) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => {
            tap();
            onPress();
          }}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 76,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            paddingHorizontal: 4,
            paddingVertical: 10,
            borderRadius: radius.md,
            backgroundColor: pressed ? siam.blue.tint : colors.card,
          })}
        >
          <Icon size={20} color={siam.blue.DEFAULT} strokeWidth={2} />
          <Text
            numberOfLines={2}
            style={{ fontSize: 11, fontWeight: '600', textAlign: 'center', color: colors.foreground }}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

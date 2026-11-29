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

type QuickAction = {
  key: string;
  title: string;
  subtitle: string;
  Icon: LucideIcon;
  onPress: () => void;
};

function ActionTile({ title, subtitle, Icon, onPress }: Omit<QuickAction, 'key'>) {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={() => {
          tap();
          onPress();
        }}
        style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
      >
        <View
          style={{
            minHeight: 96,
            borderRadius: radius.lg,
            backgroundColor: siam.blue.tint,
            paddingHorizontal: 14,
            paddingVertical: 14,
            gap: 10,
          }}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.card,
            }}
          >
            <Icon size={18} color={siam.blue.DEFAULT} strokeWidth={1.9} />
          </View>
          <View style={{ gap: 2 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.foreground }} numberOfLines={1}>
              {title}
            </Text>
            <Text style={{ fontSize: 12, lineHeight: 16, color: colors.muted }} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

export function QuickActionsRow() {
  const router = useRouter();
  const { colors } = useTheme();
  const isGuest = useAuthStore((state) => state.isGuest);
  const accessToken = useAuthStore((state) => state.accessToken);
  const isMember = Boolean(accessToken) && !isGuest;

  const actions: QuickAction[] = [
    {
      key: 'book',
      title: t('home.quick.bookTitle'),
      subtitle: t('home.quick.bookHint'),
      Icon: Calendar,
      onPress: () => router.push('/(tabs)/book'),
    },
    {
      key: 'track',
      title: t('home.quick.trackTitle'),
      subtitle: t('home.quick.trackHint'),
      Icon: ListChecks,
      onPress: () => router.push(isMember ? '/(tabs)/cases' : '/(auth)/login'),
    },
    {
      key: 'documents',
      title: t('home.quick.documentsTitle'),
      subtitle: t('home.quick.documentsHint'),
      Icon: FileText,
      onPress: () => router.push(isMember ? '/(tabs)/documents' : '/(auth)/login'),
    },
    {
      key: 'support',
      title: t('home.quick.supportTitle'),
      subtitle: t('home.quick.supportHint'),
      Icon: Headset,
      onPress: () => router.push('/(tabs)/contact'),
    },
  ];

  const rows = [actions.slice(0, 2), actions.slice(2, 4)];

  return (
    <View style={{ gap: 10 }}>
      <Text style={{ fontSize: 17, fontWeight: '700', letterSpacing: -0.2, color: colors.foreground }}>
        {t('home.quick.title')}
      </Text>
      {rows.map((row) => (
        <View key={row.map((item) => item.key).join('-')} style={{ flexDirection: 'row', gap: 10 }}>
          {row.map(({ key, ...item }) => (
            <ActionTile key={key} {...item} />
          ))}
        </View>
      ))}
    </View>
  );
}

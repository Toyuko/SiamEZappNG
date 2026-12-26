import * as Haptics from 'expo-haptics';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { t } from '../../lib/i18n/i18n';
import { accentForeground, radius, siam, textStyles } from '../../lib/theme/tokens';

type HomeBookActionProps = {
  onPress: () => void;
};

export function HomeBookAction({ onPress }: HomeBookActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('home.bookService')}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
        onPress();
      }}
      style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}
    >
      <View
        style={{
          minHeight: 52,
          borderRadius: radius.lg,
          backgroundColor: siam.yellow.DEFAULT,
          paddingHorizontal: 16,
          paddingVertical: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ ...textStyles.bodyStrong, fontWeight: '700', letterSpacing: -0.2, color: accentForeground }}>
            {t('home.bookService')}
          </Text>
        </View>
        <ChevronRight size={20} color={accentForeground} strokeWidth={2.2} />
      </View>
    </Pressable>
  );
}

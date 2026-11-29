import { ScrollView, View } from 'react-native';

import { GuestHomeContent } from '../../components/home/GuestHomeContent';
import { MemberHomeContent } from '../../components/home/MemberHomeContent';
import { VOICE_FAB_SCROLL_EXTRA } from '../../components/voice/voice-fab-layout';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

export default function HomeScreen() {
  const { colors } = useTheme();
  const isGuest = useAuthStore((state) => state.isGuest);
  const accessToken = useAuthStore((state) => state.accessToken);
  const isMember = Boolean(accessToken) && !isGuest;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 36 + VOICE_FAB_SCROLL_EXTRA }}>
        {isMember ? <MemberHomeContent /> : <GuestHomeContent />}
      </ScrollView>
    </View>
  );
}

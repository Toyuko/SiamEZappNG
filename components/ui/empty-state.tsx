import { Text, View } from 'react-native';

import { useTheme } from '../../lib/theme/theme';

export function EmptyState({ label, description }: { label: string; description?: string }) {
  const { colors } = useTheme();

  return (
    <View style={{ alignItems: 'center', paddingHorizontal: 12, paddingVertical: 28, gap: 6 }}>
      <Text style={{ textAlign: 'center', fontSize: 16, fontWeight: '600', color: colors.foreground }}>{label}</Text>
      {description ? (
        <Text style={{ textAlign: 'center', fontSize: 14, lineHeight: 20, color: colors.muted }}>{description}</Text>
      ) : null}
    </View>
  );
}

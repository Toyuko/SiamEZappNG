import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Card } from './Card';
import { useTheme } from '../../lib/theme/theme';

type SettingsGroupProps = {
  title: string;
  children: ReactNode;
  /** Optional footnote under the group */
  footer?: string;
};

/** Card section with uppercase label — use with MenuRow children. */
export function SettingsGroup({ title, children, footer }: SettingsGroupProps) {
  const { colors } = useTheme();

  return (
    <Card>
      <Text
        className="mb-1 text-xs font-bold uppercase tracking-wide"
        style={{ color: colors.muted }}
      >
        {title}
      </Text>
      <View className="mt-1">{children}</View>
      {footer ? (
        <Text className="mt-3 text-xs leading-4" style={{ color: colors.muted }}>
          {footer}
        </Text>
      ) : null}
    </Card>
  );
}

export function SettingsDivider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border }} />;
}

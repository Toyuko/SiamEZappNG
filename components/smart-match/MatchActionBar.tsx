import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Heart, RotateCcw, Star, X, Zap } from 'lucide-react-native';

import { accentHues, shadows, siam } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type MatchActionBarProps = {
  onUndo: () => void;
  onPass: () => void;
  onSave: () => void;
  onLike: () => void;
  onSuper: () => void;
  disableUndo?: boolean;
  mode?: 'client' | 'corporate' | 'freelancer';
};

function CircleButton({
  color,
  size,
  onPress,
  label,
  children,
}: {
  color: string;
  size: number;
  onPress: () => void;
  label: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.card,
        borderWidth: 2,
        borderColor: color,
        opacity: pressed ? 0.8 : 1,
        ...shadows.cardMedium,
      })}
    >
      {children}
    </Pressable>
  );
}

export function MatchActionBar({ onUndo, onPass, onSave, onLike, onSuper, disableUndo, mode = 'client' }: MatchActionBarProps) {
  const { colors } = useTheme();
  const corporate = mode === 'corporate';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 8 }}>
      <CircleButton color={siam.yellow.DEFAULT} size={46} onPress={onUndo} label="Undo last swipe">
        <RotateCcw size={18} color={disableUndo ? colors.muted : siam.yellow.dark} />
      </CircleButton>
      <CircleButton color={accentHues.rose} size={56} onPress={onPass} label={corporate ? 'Reject' : 'Pass'}>
        <X size={26} color={accentHues.rose} strokeWidth={2.6} />
      </CircleButton>
      <CircleButton color={siam.blue.DEFAULT} size={46} onPress={onSave} label={corporate ? 'Pipeline' : 'Save profile'}>
        <Star size={18} color={siam.blue.DEFAULT} />
      </CircleButton>
      <CircleButton color={accentHues.green} size={56} onPress={onLike} label={corporate ? 'Shortlist' : 'Like'}>
        <Heart size={24} color={accentHues.green} fill={accentHues.green} />
      </CircleButton>
      <CircleButton color={accentHues.violet} size={46} onPress={onSuper} label={corporate ? 'Contact' : 'Priority match'}>
        <Zap size={18} color={accentHues.violet} fill={accentHues.violet} />
      </CircleButton>
    </View>
  );
}

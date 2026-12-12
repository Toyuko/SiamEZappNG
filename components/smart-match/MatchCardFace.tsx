import type { ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Briefcase, MapPin, Star } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AVAILABILITY_LABELS, CATEGORY_LABELS } from '../../features/matching/matching.constants';
import { formatRate } from '../../features/matching/matching.scoring';
import type { RankedMatch } from '../../features/matching/matching.types';
import { accentForeground, accentHues, radius, siam, surfaces } from '../../lib/theme/tokens';
import { AvatarPhoto } from './AvatarPhoto';

type MatchCardFaceProps = {
  item: RankedMatch;
  stamp?: 'like' | 'pass' | 'super' | null;
  onOpenProfile?: () => void;
};

export function MatchCardFace({ item, stamp, onOpenProfile }: MatchCardFaceProps) {
  const { freelancer, result } = item;

  return (
    <View
      style={{
        flex: 1,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: siam.blue.dark,
      }}
    >
      <View style={{ ...StyleSheet.absoluteFill }}>
        <AvatarPhoto uri={freelancer.profilePhoto} name={freelancer.name} width="100%" height="100%" borderRadius={0} />
      </View>
      <LinearGradient
        colors={['transparent', 'rgba(15,23,42,0.25)', 'rgba(12,24,72,0.92)']}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: '28%', padding: 16, justifyContent: 'flex-end' }}
      >
        <View
          style={{
            alignSelf: 'flex-start',
            backgroundColor: siam.yellow.DEFAULT,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            marginBottom: 10,
          }}
        >
          <Text style={{ color: accentForeground, fontWeight: '800', fontSize: 13 }}>
            {result.blocked ? 'MATCH BLOCKED' : `${result.score}% MATCH`}
          </Text>
        </View>
        <Pressable onPress={onOpenProfile} accessibilityRole="button" accessibilityLabel={`View ${freelancer.name} profile`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ color: surfaces.white, fontSize: 28, fontWeight: '800' }}>{freelancer.name}</Text>
            {freelancer.verified ? (
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: siam.blue.DEFAULT,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: surfaces.white, fontSize: 12, fontWeight: '800' }}>✓</Text>
              </View>
            ) : null}
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 16, marginTop: 2 }}>
            {CATEGORY_LABELS[freelancer.category]}
          </Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
          <Star size={16} color={siam.yellow.DEFAULT} fill={siam.yellow.DEFAULT} />
          <Text style={{ color: surfaces.white, fontWeight: '700' }}>{freelancer.rating.toFixed(1)}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.8)' }}>· {AVAILABILITY_LABELS[freelancer.availability]}</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Badge icon={<Text style={{ color: surfaces.white }}>฿</Text>} label={formatRate(freelancer)} />
          <Badge icon={<MapPin size={13} color={surfaces.white} />} label={freelancer.location} />
          <Badge icon={<Briefcase size={13} color={surfaces.white} />} label={`${freelancer.yearsExperience} yrs exp.`} />
        </View>
        <View style={{ marginTop: 12, gap: 4 }}>
          <Text style={{ color: siam.yellow.DEFAULT, fontWeight: '800', fontSize: 12 }}>AI MATCH REASONS</Text>
          {(result.blocked ? result.blockReasons : result.reasons).slice(0, 5).map((reason) => (
            <Text key={reason} style={{ color: surfaces.white, fontSize: 12 }}>
              {result.blocked ? '✕' : '✓'} {reason}
            </Text>
          ))}
          {result.conflicts.slice(0, 2).map((conflict) => (
            <Text key={conflict.field} style={{ color: siam.yellow.DEFAULT, fontSize: 12 }}>
              ⚠ {conflict.detail}
            </Text>
          ))}
        </View>
      </LinearGradient>

      {stamp === 'like' ? <Stamp label="LIKE" color={accentHues.green} align="right" /> : null}
      {stamp === 'pass' ? <Stamp label="PASS" color={accentHues.rose} align="left" /> : null}
      {stamp === 'super' ? <Stamp label="SUPER MATCH" color={accentHues.violet} align="center" /> : null}
    </View>
  );
}

function Badge({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.16)',
        borderRadius: radius.full,
        paddingHorizontal: 10,
        paddingVertical: 6,
      }}
    >
      {icon}
      <Text style={{ color: surfaces.white, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

function Stamp({ label, color, align }: { label: string; color: string; align: 'left' | 'right' | 'center' }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 28,
        left: align === 'left' || align === 'center' ? 20 : undefined,
        right: align === 'right' ? 20 : undefined,
        alignSelf: align === 'center' ? 'center' : undefined,
        borderWidth: 4,
        borderColor: color,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 6,
        transform: [{ rotate: align === 'left' ? '-18deg' : align === 'right' ? '18deg' : '0deg' }],
        backgroundColor: 'rgba(255,255,255,0.9)',
      }}
    >
      <Text style={{ color, fontWeight: '900', fontSize: 22, letterSpacing: 1 }}>{label}</Text>
    </View>
  );
}

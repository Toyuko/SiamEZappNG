import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { handoffChannel, type ConciergeTurn } from '../../features/concierge/concierge.logic';
import type { ConciergeDeepLink, ConciergeServiceRecommendation } from '../../features/concierge/concierge.types';
import { t } from '../../lib/i18n/i18n';
import { useTheme } from '../../lib/theme/theme';
import { iconSize, radius, spacing, surfaces, textStyles, touchTarget } from '../../lib/theme/tokens';
import { Icon } from '../ui/Icon';

export type ConciergeChatBubble = ConciergeTurn & {
  id: string;
  recommendations?: ConciergeServiceRecommendation[];
  deepLinks?: ConciergeDeepLink[];
  explanations?: string[];
  goalChangeLabel?: string | null;
  /** The customer asked to book: the first service card becomes the Book action. */
  showBook?: boolean;
};

type Props = {
  item: ConciergeChatBubble;
  onOpenLink: (href: string) => void;
  onOpenService: (slug: string) => void;
};

export const ConciergeBubble = memo(function ConciergeBubble({ item, onOpenLink, onOpenService }: Props) {
  const { colors } = useTheme();
  const isUser = item.role === 'user';

  return (
    <View
      style={{
        maxWidth: '92%',
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        gap: spacing.compact,
        padding: spacing.small,
        borderRadius: radius.lg,
        backgroundColor: isUser ? colors.primary : colors.card,
        borderWidth: isUser ? 0 : 1,
        borderColor: colors.border,
      }}
    >
      <Text style={{ ...textStyles.body, color: isUser ? surfaces.white : colors.foreground }}>{item.content}</Text>

      {item.goalChangeLabel ? (
        <Text style={{ ...textStyles.label, color: colors.link }}>{item.goalChangeLabel}</Text>
      ) : null}

      {item.explanations?.map((line) => (
        <Text key={line} style={{ ...textStyles.caption, color: colors.muted }}>
          {line}
        </Text>
      ))}

      {item.recommendations?.map((service, index) => (
        <ServiceCard
          key={service.slug}
          service={service}
          showBook={Boolean(item.showBook) && index === 0}
          onPress={() => onOpenService(service.slug)}
        />
      ))}

      {item.deepLinks?.length ? (
        <View className="flex-row flex-wrap" style={{ gap: spacing.compact }}>
          {item.deepLinks.map((link) => (
            <LinkButton key={`${link.kind}-${link.href}`} link={link} onPress={() => onOpenLink(link.href)} />
          ))}
        </View>
      ) : null}
    </View>
  );
});

type ServiceCardProps = { service: ConciergeServiceRecommendation; showBook: boolean; onPress: () => void };

function ServiceCard({ service, showBook, onPress }: ServiceCardProps) {
  const { colors } = useTheme();
  const action = t(showBook ? 'concierge.book' : 'concierge.openLink');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${action}: ${service.name}`}
      onPress={onPress}
      className="flex-row items-center"
      style={{
        minHeight: touchTarget,
        gap: spacing.compact,
        padding: spacing.small,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View style={{ flex: 1, gap: spacing.micro }}>
        <Text style={{ ...textStyles.label, color: colors.foreground }}>{service.name}</Text>
        {service.reason ? (
          <Text style={{ ...textStyles.caption, color: colors.muted }}>{service.reason}</Text>
        ) : null}
      </View>
      {showBook ? (
        <View
          style={{
            paddingHorizontal: spacing.standard,
            paddingVertical: spacing.compact,
            borderRadius: radius.full,
            backgroundColor: colors.primary,
          }}
        >
          <Text style={{ ...textStyles.label, color: surfaces.white }}>{action}</Text>
        </View>
      ) : (
        <Icon name="chevron-forward" size={iconSize.sm} color={colors.link} />
      )}
    </Pressable>
  );
}

/** WhatsApp / LINE handoffs are filled buttons; every other link is a quiet outlined chip. */
function LinkButton({ link, onPress }: { link: ConciergeDeepLink; onPress: () => void }) {
  const { colors } = useTheme();
  const channel = handoffChannel(link.href);
  const fg = channel ? surfaces.white : colors.link;
  return (
    <Pressable
      accessibilityRole={channel ? 'link' : 'button'}
      accessibilityLabel={link.label}
      accessibilityHint={channel ? t('concierge.handoffHint') : undefined}
      onPress={onPress}
      className="flex-row items-center"
      style={{
        minHeight: touchTarget,
        maxWidth: '100%',
        gap: spacing.compact,
        paddingHorizontal: spacing.standard,
        paddingVertical: spacing.compact,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: channel ? colors.primary : colors.border,
        backgroundColor: channel ? colors.primary : 'transparent',
      }}
    >
      {channel ? (
        <Icon
          name={channel === 'whatsapp' ? 'logo-whatsapp' : 'chatbubble-ellipses-outline'}
          size={iconSize.sm}
          color={fg}
        />
      ) : null}
      <Text style={{ ...textStyles.label, flexShrink: 1, color: fg }}>{link.label}</Text>
    </Pressable>
  );
}

import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';

import { ConciergeBubble, type ConciergeChatBubble } from '../components/concierge/ConciergeBubble';
import { ConciergeNoticeBanner } from '../components/concierge/ConciergeNoticeBanner';
import { PageHeader } from '../components/ui/PageHeader';
import { useToast } from '../components/ui/Toast';
import { useTabBarHeight } from '../components/voice/voice-fab-layout';
import { sendConciergeMessage, type ConciergeChatNotice } from '../features/concierge/concierge.api';
import {
  buildConciergeHistory,
  CONCIERGE_MAX_MESSAGE_CHARS,
  dedupeDeepLinks,
  extraExplanations,
  hasBookingIntent,
  isRemovedChatLink,
  noticeFromError,
  noticeFromReply,
  openDeepLink,
} from '../features/concierge/concierge.logic';
import { t } from '../lib/i18n/i18n';
import { useLanguageStore } from '../lib/i18n/useLanguageStore';
import { setLoginReturnPath } from '../lib/navigation/login-return';
import { useTheme } from '../lib/theme/theme';
import { radius, spacing, surfaces, textStyles, touchTarget } from '../lib/theme/tokens';
import { useAuthStore } from '../store/auth-store';

const SUGGESTED_KEYS = ['moveToThailand', 'findMotorcycle', 'registerVehicle', 'rentProperty'] as const;

export default function ConciergeScreen() {
  const router = useRouter();
  const toast = useToast();
  const tabBarHeight = useTabBarHeight();
  const { colors } = useTheme();
  const isGuest = useAuthStore((state) => state.isGuest || !state.accessToken);
  const language = useLanguageStore((s) => s.language);
  const locale = language === 'th' ? 'th' : 'en';
  const [messages, setMessages] = useState<ConciergeChatBubble[]>(() => [
    { id: 'welcome', role: 'assistant', origin: 'welcome', content: t('concierge.welcome') },
  ]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<ConciergeChatNotice | null>(null);
  const [primaryGoal, setPrimaryGoal] = useState<string | null>(null);
  const nextId = useRef(0);
  const canSend = !sending && draft.trim().length > 0;

  function append(bubble: Omit<ConciergeChatBubble, 'id'>) {
    nextId.current += 1;
    const id = `m-${nextId.current}`;
    setMessages((prev) => [...prev, { ...bubble, id }]);
  }

  const handleOpenLink = useCallback(
    (href: string) => {
      void openDeepLink(href, {
        isGuest,
        push: (path) => router.push(path as Href),
        login: (returnTo) => {
          setLoginReturnPath(returnTo);
          router.push('/(auth)/login');
        },
        openURL: (url) => Linking.openURL(url),
        onOpenFailed: (contact) => toast.show({ tone: 'error', message: t('concierge.linkFailed', { contact }) }),
        onUnknown: (path) => {
          if (__DEV__) console.warn('[concierge] unmapped link, opening services:', path);
        },
      });
    },
    [isGuest, router, toast],
  );

  const handleOpenService = useCallback((slug: string) => router.push(`/services/${slug}`), [router]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    const history = buildConciergeHistory(messages);
    setDraft('');
    setNotice(null);
    append({ role: 'user', content: trimmed });
    setSending(true);
    try {
      const reply = await sendConciergeMessage({ message: trimmed, locale, history });
      const goalKey = reply.journey?.primaryGoalKey;
      if (goalKey) {
        setPrimaryGoal(reply.journey?.activeGoals.find((g) => g.key === goalKey)?.label ?? goalKey);
      }
      setNotice(noticeFromReply(reply));
      append({
        role: 'assistant',
        content: reply.content,
        recommendations: reply.recommendations,
        deepLinks: dedupeDeepLinks(reply.deepLinks?.filter((link) => !isRemovedChatLink(link))),
        explanations: extraExplanations(reply),
        goalChangeLabel:
          reply.goalChange?.changed && reply.goalChange.toLabel
            ? t('concierge.goalUpdated', { goal: reply.goalChange.toLabel })
            : null,
        showBook: hasBookingIntent(trimmed),
      });
    } catch (error) {
      // Only the status is used: raw error text and message content stay out of the UI and logs.
      const errorNotice = noticeFromError(error);
      setNotice(errorNotice);
      append({
        role: 'assistant',
        origin: 'error',
        content: t(errorNotice === 'rate_limited' ? 'concierge.errors.rateLimited' : 'concierge.errors.failed'),
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? tabBarHeight : 0}
      >
        <View style={{ paddingHorizontal: spacing.screenPaddingX, paddingTop: spacing.standard }}>
          <PageHeader
            title={t('concierge.title')}
            subtitle={primaryGoal ? t('concierge.journeyFocus', { goal: primaryGoal }) : t('concierge.subtitle')}
          />
        </View>

        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={{ padding: spacing.screenPaddingX, gap: spacing.small, flexGrow: 1 }}
          renderItem={({ item }) => (
            <ConciergeBubble item={item} onOpenLink={handleOpenLink} onOpenService={handleOpenService} />
          )}
          ListFooterComponent={
            <View className="flex-row flex-wrap" style={{ gap: spacing.compact }}>
              {SUGGESTED_KEYS.map((key) => {
                const prompt = t(`concierge.suggested.${key}`);
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityLabel={prompt}
                    accessibilityState={{ disabled: sending }}
                    disabled={sending}
                    onPress={() => void send(prompt)}
                    style={{
                      minHeight: touchTarget,
                      justifyContent: 'center',
                      paddingHorizontal: spacing.standard,
                      paddingVertical: spacing.compact,
                      borderRadius: radius.full,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text style={{ ...textStyles.label, color: colors.muted }}>{prompt}</Text>
                  </Pressable>
                );
              })}
            </View>
          }
        />

        <ConciergeNoticeBanner notice={notice} />

        <View
          className="flex-row items-end"
          style={{
            gap: spacing.compact,
            padding: spacing.small,
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.card,
          }}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            // Matches the server's CONCIERGE_MAX_MESSAGE_CHARS, which rejects longer messages with a 400.
            maxLength={CONCIERGE_MAX_MESSAGE_CHARS}
            accessibilityLabel={t('concierge.placeholder')}
            placeholder={t('concierge.placeholder')}
            placeholderTextColor={colors.muted}
            multiline
            className="max-h-28 flex-1 border"
            style={{
              ...textStyles.body,
              minHeight: touchTarget,
              paddingHorizontal: spacing.small,
              paddingVertical: spacing.compact,
              borderRadius: radius.sm,
              borderColor: colors.border,
              color: colors.foreground,
              backgroundColor: colors.background,
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('concierge.send')}
            accessibilityState={{ disabled: !canSend, busy: sending }}
            onPress={() => void send(draft)}
            disabled={!canSend}
            className="items-center justify-center"
            style={{
              minHeight: touchTarget,
              minWidth: touchTarget,
              paddingHorizontal: spacing.standard,
              borderRadius: radius.sm,
              backgroundColor: colors.primary,
              opacity: canSend ? 1 : 0.6,
            }}
          >
            {sending ? (
              <ActivityIndicator color={surfaces.white} />
            ) : (
              <Text style={{ ...textStyles.label, color: surfaces.white }}>{t('concierge.sendShort')}</Text>
            )}
          </Pressable>
        </View>
        <View style={{ height: spacing.stackSm }} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

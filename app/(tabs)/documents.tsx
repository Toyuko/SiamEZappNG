import { memo, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Camera, ExternalLink, FileImage, FileText, FolderOpen, Upload } from 'lucide-react-native';

import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/empty-state';
import { ErrorState } from '../../components/ui/error-state';
import { PageHeader } from '../../components/ui/PageHeader';
import { SkeletonList } from '../../components/ui/Skeleton';
import { VOICE_FAB_SCROLL_EXTRA } from '../../components/voice/voice-fab-layout';
import { documentPreviewUrl, fetchDocumentPreviewUrl, type ClientDocument } from '../../features/documents';
import { useDocumentCapture } from '../../hooks/use-document-capture';
import { useDocuments } from '../../hooks/use-documents';
import { formatDisplayDate } from '../../lib/datetime/format';
import { t, type AppLanguage } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { elevation, iconSize, radius, siam, spacing, type StatusTone, textStyles } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

const ALL = '__all__';
const UNLINKED = '__unlinked__';

const STATUS_TONE: Record<NonNullable<ClientDocument['status']>, StatusTone> = {
  PENDING: 'pending',
  VERIFIED: 'success',
  REJECTED: 'error',
};

function isImage(doc: ClientDocument) {
  return /\.(jpe?g|png|gif|webp|heic)$/i.test(doc.name) || /^image\//i.test(doc.mimeType ?? '');
}

function humanType(doc: ClientDocument) {
  if (!doc.type) {
    return '';
  }
  if (doc.type.includes('/')) {
    return doc.type.split('/')[1]?.toUpperCase() ?? doc.type;
  }
  return doc.type.replace(/_/g, ' ');
}

const DocumentRow = memo(function DocumentRow({
  document,
  language,
  onOpen,
  onReplace,
}: {
  document: ClientDocument;
  language: AppLanguage;
  onOpen: (doc: ClientDocument) => void;
  onReplace: () => void;
}) {
  const { colors, isDark } = useTheme();
  const Icon = isImage(document) ? FileImage : FileText;
  const meta = [humanType(document), formatDisplayDate(document.uploadedAt, language), document.caseNumber]
    .filter(Boolean)
    .join(' · ');

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.xl,
        padding: spacing.cardPaddingCompact,
        gap: spacing.stackMd,
        ...(isDark ? null : elevation.raised),
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={document.name}
        accessibilityHint={t('documents.openHint')}
        onPress={() => onOpen(document)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.stackMd,
          opacity: pressed ? 0.8 : 1,
          minHeight: 44,
        })}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: radius.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isDark ? 'rgba(21,89,214,0.2)' : siam.blue.tint,
          }}
        >
          <Icon size={iconSize.md} color={colors.primary} strokeWidth={1.8} />
        </View>
        <View className="min-w-0 flex-1" style={{ gap: 2 }}>
          <Text numberOfLines={1} style={{ ...textStyles.bodyStrong, color: colors.foreground }}>
            {document.name}
          </Text>
          <Text numberOfLines={1} style={{ ...textStyles.caption, color: colors.muted }}>
            {meta}
          </Text>
        </View>
        {document.status ? (
          <Badge label={t(`documents.status.${document.status}`)} variant={STATUS_TONE[document.status]} compact />
        ) : (
          <ExternalLink size={iconSize.sm} color={colors.muted} />
        )}
      </Pressable>

      {document.status === 'REJECTED' ? (
        <View style={{ gap: spacing.stackSm }}>
          <Text style={{ ...textStyles.caption, color: colors.muted }}>{t('documents.rejectedHint')}</Text>
          <Button label={t('documents.uploadNewVersion')} variant="secondary" size="sm" onPress={onReplace} />
        </View>
      ) : null}
    </View>
  );
});

export default function DocumentsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const accessToken = useAuthStore((state) => state.accessToken);
  const { data, isLoading, isError, refetch, error, isRefetching } = useDocuments();
  const [filter, setFilter] = useState<string>(ALL);

  const canUpload = useCallback(() => {
    if (!accessToken) {
      Alert.alert(t('documents.signInRequired'), t('documents.signInRequiredHint'));
      return false;
    }
    return true;
  }, [accessToken]);

  const capture = useDocumentCapture({ canUpload, confirmOnSuccess: true });

  const documents = useMemo(
    () => [...(data ?? [])].sort((a, b) => (Date.parse(b.uploadedAt) || 0) - (Date.parse(a.uploadedAt) || 0)),
    [data],
  );

  /** Categories = the cases documents belong to (the API's only grouping). */
  const categories = useMemo(() => {
    const map = new Map<string, { id: string; label: string; count: number }>();
    for (const doc of documents) {
      const id = doc.caseId ?? UNLINKED;
      const label = doc.caseId ? doc.caseNumber ?? doc.caseTitle ?? t('documents.case') : t('documents.unlinked');
      const entry = map.get(id) ?? { id, label, count: 0 };
      entry.count += 1;
      map.set(id, entry);
    }
    return [{ id: ALL, label: t('documents.filter.all', { count: documents.length }), count: documents.length }, ...map.values()];
  }, [documents]);

  const visible = useMemo(() => {
    if (filter === ALL) {
      return documents;
    }
    return documents.filter((doc) => (doc.caseId ?? UNLINKED) === filter);
  }, [documents, filter]);

  const openDocument = useCallback(async (document: ClientDocument) => {
    const embedded = documentPreviewUrl(document);
    const url = embedded ?? (await fetchDocumentPreviewUrl(document.id));
    if (!url || !/^https:\/\//i.test(url)) {
      Alert.alert(t('documents.previewUnavailable'), t('documents.previewUnavailableHint'));
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('documents.previewUnavailable'), t('documents.previewUnavailableHint'));
    }
  }, []);

  const onReplace = useCallback(() => {
    void capture.pickFile();
  }, [capture]);

  const renderItem = useCallback(
    ({ item }: { item: ClientDocument }) => (
      <DocumentRow document={item} language={language} onOpen={(doc) => void openDocument(doc)} onReplace={onReplace} />
    ),
    [language, onReplace, openDocument],
  );

  if (isError && !data) {
    return (
      <ErrorState label={error instanceof Error ? error.message : t('documents.loadError')} onRetry={() => void refetch()} />
    );
  }

  const header = (
    <View style={{ gap: spacing.standard, marginBottom: spacing.stackSm }}>
      <PageHeader
        title={t('documents.title')}
        subtitle={t('documents.subtitle')}
        onBack={router.canGoBack() ? () => router.back() : undefined}
        backLabel={t('common.back')}
      />

      <View
        style={{
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: radius.xl,
          padding: spacing.cardPadding,
          gap: spacing.stackMd,
          ...(isDark ? null : elevation.raised),
        }}
      >
        <View className="flex-row items-center" style={{ gap: spacing.stackSm }}>
          <Upload size={iconSize.md} color={colors.primary} />
          <Text style={{ ...textStyles.heading, color: colors.foreground }}>{t('documents.addTitle')}</Text>
        </View>
        <Text style={{ ...textStyles.caption, color: colors.muted }}>{t('documents.acceptedTypes')}</Text>

        {capture.isUploading ? (
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={t('documents.uploading', { name: capture.uploadingName ?? '' })}
            className="flex-row items-center"
            style={{
              gap: spacing.stackMd,
              padding: spacing.stackMd,
              borderRadius: radius.md,
              backgroundColor: isDark ? 'rgba(21,89,214,0.18)' : siam.blue.tint,
            }}
          >
            <ActivityIndicator color={colors.primary} />
            <Text numberOfLines={1} style={{ ...textStyles.label, color: colors.foreground, flex: 1 }}>
              {t('documents.uploading', { name: capture.uploadingName ?? '' })}
            </Text>
          </View>
        ) : null}

        <View className="flex-row" style={{ gap: spacing.stackSm }}>
          <View className="flex-1">
            <Button
              label={t('documents.fromFiles')}
              size="md"
              icon={<FolderOpen size={iconSize.sm} color="#FFFFFF" />}
              onPress={() => void capture.pickFile()}
              disabled={capture.isUploading}
            />
          </View>
          <View className="flex-1">
            <Button
              label={t('documents.fromCamera')}
              variant="secondary"
              size="md"
              icon={<Camera size={iconSize.sm} color={colors.primary} />}
              onPress={() => void capture.takePhoto()}
              disabled={capture.isUploading}
            />
          </View>
        </View>
        <Text style={{ ...textStyles.caption, color: colors.muted }}>{t('documents.attachHint')}</Text>
      </View>

      {categories.length > 2 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityRole="tablist"
          contentContainerStyle={{ gap: spacing.stackSm }}
        >
          {categories.map((category) => {
            const selected = filter === category.id;
            return (
              <Pressable
                key={category.id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setFilter(category.id)}
                style={{
                  minHeight: 36,
                  justifyContent: 'center',
                  paddingHorizontal: 14,
                  borderRadius: radius.full,
                  borderWidth: 1,
                  borderColor: selected ? siam.blue.DEFAULT : colors.border,
                  backgroundColor: selected ? siam.blue.DEFAULT : colors.card,
                }}
              >
                <Text style={{ ...textStyles.label, color: selected ? '#FFFFFF' : colors.foreground }}>
                  {category.id === ALL ? category.label : `${category.label} (${category.count})`}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView className="flex-1" edges={['top', 'left', 'right']} style={{ backgroundColor: colors.background }}>
      <FlatList
        data={isLoading ? [] : visible}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isLoading ? (
            <SkeletonList count={3} lines={1} />
          ) : (
            <EmptyState icon={FileText} label={t('documents.empty')} description={t('documents.emptyHint')} />
          )
        }
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.primary} colors={[colors.primary]} />
        }
        contentContainerStyle={{
          padding: spacing.screenPaddingX,
          gap: spacing.stackMd,
          paddingBottom: 32 + VOICE_FAB_SCROLL_EXTRA,
        }}
        initialNumToRender={8}
        removeClippedSubviews
      />
    </SafeAreaView>
  );
}

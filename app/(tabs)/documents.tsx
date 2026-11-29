import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/empty-state';
import { ErrorState } from '../../components/ui/error-state';
import { LoadingState } from '../../components/ui/loading-state';
import {
  documentPreviewUrl,
  fetchDocumentPreviewUrl,
  type ClientDocument,
} from '../../features/documents';
import { isAllowedDocumentUpload } from '../../features/documents/document-upload-rules';
import { useDocuments } from '../../hooks/use-documents';
import { useUploadDocument } from '../../hooks/use-upload-document';
import { formatDisplayDate } from '../../lib/datetime/format';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { radius, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

export default function DocumentsScreen() {
  const { colors } = useTheme();
  const language = useLanguageStore((state) => state.language);
  const accessToken = useAuthStore((state) => state.accessToken);
  const { data, isLoading, isError, refetch, error } = useDocuments();
  const uploadMutation = useUploadDocument();

  const assertCanUpload = () => {
    if (!accessToken) {
      Alert.alert(t('documents.signInRequired'), t('documents.signInRequiredHint'));
      return false;
    }
    return true;
  };

  const pickFile = async () => {
    if (!assertCanUpload()) {
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({ multiple: false });
    if (!result.canceled) {
      const asset = result.assets[0];
      if (!asset?.uri) {
        return;
      }
      const allowed = isAllowedDocumentUpload({
        name: asset.name ?? 'document',
        mimeType: asset.mimeType ?? undefined,
        size: asset.size,
      });
      if (!allowed.ok) {
        Alert.alert(
          t('documents.uploadFailed'),
          allowed.reason === 'size' ? t('documents.fileTooLarge') : t('documents.unsupportedFile'),
        );
        return;
      }
      try {
        await uploadMutation.mutateAsync({
          uri: asset.uri,
          name: asset.name ?? 'document',
          mimeType: asset.mimeType ?? undefined,
        });
        Alert.alert(t('documents.uploaded'), t('documents.uploadDocSuccess'));
      } catch {
        Alert.alert(t('documents.uploadFailed'), t('documents.retryMessage'));
      }
    }
  };

  const capturePhoto = async () => {
    if (!assertCanUpload()) {
      return;
    }
    const permissions = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissions.granted) {
      Alert.alert(t('documents.permissionRequired'), t('documents.cameraAccessRequired'));
      return;
    }

    const result = await ImagePicker.launchCameraAsync();
    if (!result.canceled) {
      const asset = result.assets[0];
      if (!asset?.uri) {
        return;
      }
      const allowed = isAllowedDocumentUpload({
        name: 'camera-upload.jpg',
        mimeType: 'image/jpeg',
        size: asset.fileSize,
      });
      if (!allowed.ok) {
        Alert.alert(
          t('documents.uploadFailed'),
          allowed.reason === 'size' ? t('documents.fileTooLarge') : t('documents.unsupportedFile'),
        );
        return;
      }
      try {
        await uploadMutation.mutateAsync({
          uri: asset.uri,
          name: 'camera-upload.jpg',
          mimeType: 'image/jpeg',
        });
        Alert.alert(t('documents.uploaded'), t('documents.uploadPhotoSuccess'));
      } catch {
        Alert.alert(t('documents.uploadFailed'), t('documents.retryMessage'));
      }
    }
  };

  const openDocument = async (document: ClientDocument) => {
    const embedded = documentPreviewUrl(document);
    const url = embedded ?? (await fetchDocumentPreviewUrl(document.id));
    if (!url) {
      Alert.alert(t('documents.previewUnavailable'), t('documents.previewUnavailableHint'));
      return;
    }
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      Alert.alert(t('documents.previewUnavailable'), t('documents.previewUnavailableHint'));
      return;
    }
    await Linking.openURL(url);
  };

  if (isLoading) {
    return <LoadingState label={t('documents.loading')} />;
  }

  if (isError) {
    return <ErrorState label={error instanceof Error ? error.message : t('documents.loadError')} onRetry={() => void refetch()} />;
  }

  const statusColor = (status: string) => {
    if (status === 'VERIFIED') return colors.success;
    if (status === 'REJECTED') return colors.danger;
    if (status === 'PENDING') return colors.warning;
    return colors.muted;
  };

  const statusLabel = (status: string) => {
    if (status === 'PENDING' || status === 'VERIFIED' || status === 'REJECTED') {
      return t(`documents.statusLabel.${status}`);
    }
    return status;
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 32 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 28, fontWeight: '700', letterSpacing: -0.4, color: colors.foreground }}>
            {t('documents.title')}
          </Text>
          <Text style={{ fontSize: 14, lineHeight: 20, color: colors.muted }}>{t('documents.subtitle')}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button label={t('documents.uploadFiles')} size="md" onPress={pickFile} disabled={uploadMutation.isPending} />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label={t('documents.captureCamera')}
              variant="secondary"
              size="md"
              onPress={capturePhoto}
              disabled={uploadMutation.isPending}
            />
          </View>
        </View>

        {(data ?? []).length === 0 ? (
          <EmptyState label={t('documents.empty')} />
        ) : (
          <View style={{ gap: 8 }}>
            {data?.map((document) => (
              <View
                key={document.id}
                style={{
                  backgroundColor: colors.card,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: colors.border,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  gap: 6,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.foreground }}>{document.name}</Text>
                    <Text style={{ fontSize: 13, color: colors.muted }}>{document.type}</Text>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: statusColor(document.status) }}>
                    {statusLabel(document.status)}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: colors.muted }}>
                  {formatDisplayDate(document.uploadedAt, language)}
                </Text>
                <Button label={t('documents.open')} variant="secondary" size="md" onPress={() => void openDocument(document)} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

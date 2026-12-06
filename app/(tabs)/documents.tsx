import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { FileText } from 'lucide-react-native';

import { BrandHeader } from '../../components/ui/BrandHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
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
import { spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

function statusVariant(status: string): 'success' | 'pending' | 'error' | 'info' {
  if (status === 'VERIFIED') return 'success';
  if (status === 'REJECTED') return 'error';
  if (status === 'PENDING') return 'pending';
  return 'info';
}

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
    return (
      <ErrorState
        label={error instanceof Error ? error.message : t('documents.loadError')}
        onRetry={() => void refetch()}
      />
    );
  }

  const statusLabel = (status: string) => {
    if (status === 'PENDING' || status === 'VERIFIED' || status === 'REJECTED') {
      return t(`documents.statusLabel.${status}`);
    }
    return status;
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.screenPaddingX,
          gap: spacing.sectionGap,
          paddingBottom: 32,
        }}
      >
        <BrandHeader title={t('documents.title')} subtitle={t('documents.subtitle')} />

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button
              label={t('documents.uploadFiles')}
              size="md"
              gradient
              onPress={pickFile}
              disabled={uploadMutation.isPending}
            />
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
          <Card>
            <EmptyState
              label={t('documents.empty')}
              icon={<FileText size={24} color={colors.primary} strokeWidth={2} />}
            />
          </Card>
        ) : (
          <View style={{ gap: spacing.stackMd }}>
            {data?.map((document) => (
              <Card key={document.id} compact>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.foreground }}>
                      {document.name}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.muted }}>{document.type}</Text>
                  </View>
                  <Badge label={statusLabel(document.status)} variant={statusVariant(document.status)} />
                </View>
                <Text style={{ marginTop: 8, fontSize: 12, color: colors.muted }}>
                  {formatDisplayDate(document.uploadedAt, language)}
                </Text>
                <View style={{ marginTop: 12 }}>
                  <Button
                    label={t('documents.open')}
                    variant="secondary"
                    size="md"
                    onPress={() => void openDocument(document)}
                  />
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

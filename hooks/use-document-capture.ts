import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

import { isAllowedDocumentUpload } from '../features/documents/document-upload-rules';
import type { ClientDocument } from '../features/documents/documents.types';
import { t } from '../lib/i18n/i18n';
import { useUploadDocument } from './use-upload-document';

type CaptureOptions = {
  /** Called after a successful upload with the created document. */
  onUploaded?: (document: ClientDocument) => void;
  /** Return false to block (e.g. guest without an account). */
  canUpload?: () => boolean;
  /** i18n namespace for alert copy — `documents` or `book` share the same keys. */
  copyNamespace?: 'documents' | 'book';
  /** Show a success alert after upload. */
  confirmOnSuccess?: boolean;
  /** Attach uploads to this case. */
  caseId?: string;
};

/**
 * Shared pick → validate → upload flow for Files and Camera.
 * Exposes the in-flight file name so screens can render upload progress.
 */
export function useDocumentCapture({
  onUploaded,
  canUpload,
  copyNamespace = 'documents',
  confirmOnSuccess = false,
  caseId,
}: CaptureOptions = {}) {
  const uploadMutation = useUploadDocument();
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const ns = copyNamespace;

  const upload = useCallback(
    async (file: { uri: string; name: string; mimeType?: string; size?: number | null }) => {
      const allowed = isAllowedDocumentUpload(file);
      if (!allowed.ok) {
        Alert.alert(
          t(`${ns}.uploadFailed`),
          allowed.reason === 'size' ? t(`${ns}.fileTooLarge`) : t(`${ns}.unsupportedFile`),
        );
        return;
      }
      setUploadingName(file.name);
      setLastError(null);
      try {
        const created = await uploadMutation.mutateAsync({
          uri: file.uri,
          name: file.name,
          mimeType: file.mimeType,
          caseId,
        });
        onUploaded?.(created);
        if (confirmOnSuccess) {
          Alert.alert(t('documents.uploaded'), t('documents.uploadDocSuccess'));
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : t(`${ns}.retryMessage`);
        setLastError(message);
        Alert.alert(t(`${ns}.uploadFailed`), message);
      } finally {
        setUploadingName(null);
      }
    },
    [caseId, confirmOnSuccess, ns, onUploaded, uploadMutation],
  );

  const pickFile = useCallback(async () => {
    if (canUpload && !canUpload()) {
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({
      multiple: false,
      copyToCacheDirectory: true,
      type: ['application/pdf', 'image/*'],
    });
    if (result.canceled) {
      return;
    }
    const asset = result.assets[0];
    if (!asset?.uri) {
      return;
    }
    await upload({
      uri: asset.uri,
      name: asset.name ?? 'document',
      mimeType: asset.mimeType ?? undefined,
      size: asset.size,
    });
  }, [canUpload, upload]);

  const takePhoto = useCallback(async () => {
    if (canUpload && !canUpload()) {
      return;
    }
    const permissions = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissions.granted) {
      Alert.alert(t('documents.permissionRequired'), t('documents.cameraAccessRequired'));
      return;
    }
    // 0.7 keeps document text legible while cutting typical photos from ~4 MB to ~1 MB.
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (result.canceled) {
      return;
    }
    const asset = result.assets[0];
    if (!asset?.uri) {
      return;
    }
    await upload({
      uri: asset.uri,
      name: `photo-${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      size: asset.fileSize,
    });
  }, [canUpload, upload]);

  return {
    pickFile,
    takePhoto,
    isUploading: uploadingName !== null,
    uploadingName,
    lastError,
  };
}

import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { createListingEnquiry } from '../../features/seller/seller.api';
import type { MarketplaceListingType } from '../../features/marketplace/marketplace.types';
import { t } from '../../lib/i18n/i18n';
import { spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type ListingEnquiryFormProps = {
  listingType: MarketplaceListingType;
  listingId: string;
  defaultName?: string;
  defaultEmail?: string;
};

export function ListingEnquiryForm({
  listingType,
  listingId,
  defaultName = '',
  defaultEmail = '',
}: ListingEnquiryFormProps) {
  const { colors } = useTheme();
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  const enquiry = useMutation({
    mutationFn: createListingEnquiry,
    onSuccess: () => {
      setMessage('');
      Alert.alert(t('marketplace.enquirySentTitle'), t('marketplace.enquirySentBody'));
    },
    onError: (e) =>
      Alert.alert(
        t('marketplace.enquiryFailedTitle'),
        e instanceof Error ? e.message : t('common.tryAgain'),
      ),
  });

  return (
    <View style={{ gap: spacing.stackMd }}>
      <Text className="text-base font-semibold" style={{ color: colors.foreground }}>
        {t('marketplace.sendEnquiry')}
      </Text>
      <Input label={t('marketplace.enquiryName')} value={name} onChangeText={setName} />
      <Input
        label={t('marketplace.enquiryEmail')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Input
        label={t('marketplace.enquiryPhone')}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <Input
        label={t('marketplace.enquiryMessage')}
        value={message}
        onChangeText={setMessage}
        multiline
        numberOfLines={3}
      />
      <Button
        label={enquiry.isPending ? t('marketplace.sending') : t('marketplace.sendEnquiry')}
        gradient
        onPress={() => {
          if (!name.trim() || !email.trim() || !message.trim()) {
            Alert.alert(t('marketplace.missingFieldsTitle'), t('marketplace.missingFieldsBody'));
            return;
          }
          enquiry.mutate({
            listingType,
            listingId,
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || null,
            message: message.trim(),
          });
        }}
      />
    </View>
  );
}

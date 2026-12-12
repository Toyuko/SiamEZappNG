import { useEffect } from 'react';
import { Platform } from 'react-native';
import type { Notification, NotificationResponse } from 'expo-notifications';
import { useRouter } from 'expo-router';

import { getNotifications } from '../lib/notifications/load-notifications';
import {
  ensureNotificationChannels,
  getNotificationJobId,
  isTestNotification,
  registerPushTokenWithBackend,
} from '../services/notificationService';
import { playNotificationSound } from '../lib/audio/play-notification-sound';
import { handleFreelancerNotification } from '../lib/notifications/freelancer-notifications';
import { useAuthStore } from '../store/auth-store';

function navigateToJobChat(
  router: ReturnType<typeof useRouter>,
  jobId: string,
  role: 'client' | 'freelancer' | null,
) {
  const path =
    role === 'freelancer' ? `/freelancer/chat/${jobId}` : `/client/chat/${jobId}`;
  router.push(path);
}

export function usePushNotifications() {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);
  const isGuest = useAuthStore((state) => state.isGuest);
  const userRole = useAuthStore((state) => state.userRole);

  // Create the Android channels at launch, signed in or not, so every notification
  // (including local ones on emulators and dev builds) plays the EZ trumpet.
  useEffect(() => {
    ensureNotificationChannels().catch((error: unknown) => {
      if (typeof __DEV__ !== 'undefined' && __DEV__) {
        console.warn('[push] Failed to create notification channels', error);
      }
    });
  }, []);

  useEffect(() => {
    if (!accessToken || isGuest) {
      return;
    }

    const notifications = getNotifications();
    if (!notifications) {
      return;
    }

    void registerPushTokenWithBackend().catch(() => undefined);

    const onNotification = (notification: Notification) => {
      try {
        // Android already plays the channel sound via shouldPlaySound.
        if (Platform.OS !== 'android') {
          void playNotificationSound();
        }
        handleFreelancerNotification(notification);
      } catch {
        // ignore malformed foreground notifications
      }
    };

    const onResponse = (response: NotificationResponse) => {
      try {
        handleFreelancerNotification(response.notification);

        const raw = response.notification.request.content.data;
        const data =
          raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : undefined;
        if (isTestNotification(data)) {
          return; // the Profile test notification has nothing to open
        }
        const jobId = getNotificationJobId(data);
        if (jobId) {
          navigateToJobChat(
            router,
            jobId,
            userRole === 'freelancer'
              ? 'freelancer'
              : userRole === 'client'
                ? 'client'
                : null,
          );
        }
      } catch {
        // ignore malformed notification taps
      }
    };

    const receivedSubscription = notifications.addNotificationReceivedListener(onNotification);
    const responseSubscription =
      notifications.addNotificationResponseReceivedListener(onResponse);

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [accessToken, isGuest, router, userRole]);
}

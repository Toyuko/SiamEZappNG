import { beforeEach, describe, expect, it, vi } from 'vitest';

const platform = vi.hoisted(() => ({ OS: 'android' as 'android' | 'ios' | 'web' }));

const notificationsMock = vi.hoisted(() => ({
  setNotificationHandler: vi.fn(),
  setNotificationChannelAsync: vi.fn(),
  getPermissionsAsync: vi.fn(),
  requestPermissionsAsync: vi.fn(),
  scheduleNotificationAsync: vi.fn(),
  getExpoPushTokenAsync: vi.fn(),
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
}));

const apiPost = vi.hoisted(() => vi.fn());

vi.mock('react-native', () => ({ Platform: platform }));
vi.mock('expo-notifications', () => notificationsMock);
vi.mock('expo-device', () => ({ isDevice: true }));
vi.mock('expo-constants', () => ({
  default: { expoConfig: { extra: { eas: { projectId: 'test-project' } } }, easConfig: null },
}));
vi.mock('../../lib/api', () => ({ api: { post: apiPost, delete: vi.fn() } }));
vi.mock('../../lib/i18n/i18n', () => ({ t: (key: string) => key }));
// The real loader imports `expo` to detect Expo Go; tests run as a dev build.
vi.mock('../../lib/notifications/load-notifications', () => ({
  getNotifications: () => notificationsMock,
  isAndroidExpoGo: () => false,
}));

type Service = typeof import('../../services/notificationService');

/** Fresh module per test so the "channels created once" cache does not leak. */
async function loadService(): Promise<Service> {
  vi.resetModules();
  return import('../../services/notificationService');
}

describe('notificationService', () => {
  beforeEach(() => {
    platform.OS = 'android';
    notificationsMock.setNotificationChannelAsync.mockResolvedValue(null);
    notificationsMock.getPermissionsAsync.mockResolvedValue({ status: 'granted', canAskAgain: true });
    notificationsMock.requestPermissionsAsync.mockResolvedValue({ status: 'granted', canAskAgain: true });
    notificationsMock.scheduleNotificationAsync.mockResolvedValue('notif-1');
  });

  it('exports the elephant sound and channel id', async () => {
    const service = await loadService();
    expect(service.EZ_NOTIFICATION_SOUND).toBe('ez_trumpet.wav');
    expect(service.EZ_CHANNEL_ID).toBe('ez-alerts');
  });

  describe('ensureNotificationChannels', () => {
    it('creates the ez-alerts channel with the elephant sound and keeps the legacy channel', async () => {
      const service = await loadService();
      await service.ensureNotificationChannels();

      expect(notificationsMock.setNotificationChannelAsync).toHaveBeenCalledWith(
        'ez-alerts',
        expect.objectContaining({
          sound: 'ez_trumpet.wav',
          importance: notificationsMock.AndroidImportance.HIGH,
          enableVibrate: true,
          vibrationPattern: expect.any(Array),
          lightColor: expect.stringMatching(/^#[0-9A-Fa-f]{6}$/),
        }),
      );
      expect(notificationsMock.setNotificationChannelAsync).toHaveBeenCalledWith(
        'default',
        expect.objectContaining({ sound: 'ez_notification.wav' }),
      );
    });

    it('creates the channels only once per launch', async () => {
      const service = await loadService();
      await service.ensureNotificationChannels();
      await service.ensureNotificationChannels();
      expect(notificationsMock.setNotificationChannelAsync).toHaveBeenCalledTimes(2);
    });

    it('retries after a failure', async () => {
      const service = await loadService();
      notificationsMock.setNotificationChannelAsync.mockRejectedValueOnce(new Error('boom'));
      await expect(service.ensureNotificationChannels()).rejects.toThrow('boom');
      await service.ensureNotificationChannels();
      expect(notificationsMock.setNotificationChannelAsync).toHaveBeenCalledWith(
        'ez-alerts',
        expect.anything(),
      );
      expect(notificationsMock.setNotificationChannelAsync).toHaveBeenCalledTimes(3);
    });

    it('does nothing off Android', async () => {
      platform.OS = 'ios';
      const service = await loadService();
      await service.ensureNotificationChannels();
      expect(notificationsMock.setNotificationChannelAsync).not.toHaveBeenCalled();
    });
  });

  describe('sendTestNotification', () => {
    it('schedules a notification with the elephant sound on the ez-alerts channel', async () => {
      const service = await loadService();
      const id = await service.sendTestNotification();

      expect(id).toBe('notif-1');
      expect(notificationsMock.requestPermissionsAsync).not.toHaveBeenCalled();
      expect(notificationsMock.scheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'notifications.testTitle',
          body: 'notifications.testBody',
          sound: 'ez_trumpet.wav',
          data: { type: 'test' },
        },
        trigger: { type: 'timeInterval', seconds: 2, channelId: 'ez-alerts' },
      });
    });

    it('asks for permission first when it was not granted yet', async () => {
      notificationsMock.getPermissionsAsync.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
      const service = await loadService();

      const id = await service.sendTestNotification({ delaySeconds: 5 });

      expect(notificationsMock.requestPermissionsAsync).toHaveBeenCalledTimes(1);
      expect(id).toBe('notif-1');
      expect(notificationsMock.scheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          trigger: expect.objectContaining({ seconds: 5, channelId: 'ez-alerts' }),
        }),
      );
      // The channel must exist before Android 13 can show the permission prompt.
      expect(notificationsMock.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
        notificationsMock.requestPermissionsAsync.mock.invocationCallOrder[0],
      );
    });

    it('returns null and schedules nothing when permission is denied', async () => {
      notificationsMock.getPermissionsAsync.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
      notificationsMock.requestPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: false });
      const service = await loadService();

      await expect(service.sendTestNotification()).resolves.toBeNull();
      expect(notificationsMock.scheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it('does not ask again once the user has blocked notifications', async () => {
      notificationsMock.getPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: false });
      const service = await loadService();

      await expect(service.sendTestNotification()).resolves.toBeNull();
      expect(notificationsMock.requestPermissionsAsync).not.toHaveBeenCalled();
      expect(notificationsMock.scheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it('returns null and schedules nothing on web', async () => {
      platform.OS = 'web';
      const service = await loadService();

      await expect(service.sendTestNotification()).resolves.toBeNull();
      expect(notificationsMock.getPermissionsAsync).not.toHaveBeenCalled();
      expect(notificationsMock.scheduleNotificationAsync).not.toHaveBeenCalled();
    });
  });

  describe('registerPushTokenWithBackend', () => {
    it('reuses the permission check and posts the token', async () => {
      notificationsMock.getExpoPushTokenAsync.mockResolvedValue({ data: 'ExponentPushToken[x]' });
      apiPost.mockResolvedValue(undefined);
      const service = await loadService();

      await expect(service.registerPushTokenWithBackend()).resolves.toBe('ExponentPushToken[x]');
      expect(apiPost).toHaveBeenCalledWith('/api/users/push-token', { token: 'ExponentPushToken[x]' });
    });

    it('skips registration when permission is denied', async () => {
      notificationsMock.getPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: false });
      const service = await loadService();

      await expect(service.registerPushTokenWithBackend()).resolves.toBeNull();
      expect(notificationsMock.getExpoPushTokenAsync).not.toHaveBeenCalled();
      expect(apiPost).not.toHaveBeenCalled();
    });
  });

  describe('getNotificationJobId', () => {
    it('returns the job id when present', async () => {
      const { getNotificationJobId } = await loadService();
      expect(getNotificationJobId({ jobId: 'job-42' })).toBe('job-42');
    });

    it('returns null for missing, empty or non-string ids', async () => {
      const { getNotificationJobId } = await loadService();
      expect(getNotificationJobId(undefined)).toBeNull();
      expect(getNotificationJobId({ jobId: '' })).toBeNull();
      expect(getNotificationJobId({ jobId: 42 })).toBeNull();
    });

    it('never opens a job chat for the test notification', async () => {
      const { getNotificationJobId, isTestNotification } = await loadService();
      expect(isTestNotification({ type: 'test' })).toBe(true);
      expect(getNotificationJobId({ type: 'test', jobId: 'job-42' })).toBeNull();
    });
  });
});

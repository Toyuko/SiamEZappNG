/**
 * Notification sound and Android channel identifiers, shared by the notification service,
 * the in-app sound cue and the backend push contract (see README "Push notifications").
 *
 * Android fixes a channel's sound when the channel is first created, so changing the sound
 * means adding a new channel id. `default` (sound `ez_notification.wav`) stays for installs
 * that already created it; everything new goes to `ez-alerts`.
 */

/** Filename of the "EZ" elephant trumpet, bundled via the `expo-notifications` `sounds` config. */
export const EZ_NOTIFICATION_SOUND = 'ez_trumpet.wav';

/** Android channel that plays {@link EZ_NOTIFICATION_SOUND}. */
export const EZ_CHANNEL_ID = 'ez-alerts';

/** Older channel and cue, kept so existing installs keep a working sound. */
export const LEGACY_CHANNEL_ID = 'default';
export const LEGACY_NOTIFICATION_SOUND = 'ez_notification.wav';

/** `data.type` of the local test notification sent from the Profile screen. */
export const TEST_NOTIFICATION_TYPE = 'test';

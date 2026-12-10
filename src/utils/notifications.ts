export function getNotificationPermissionState():
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission === 'granted') {
    return true;
  }
  if (Notification.permission === 'denied') {
    return false;
  }
  try {
    const result = await Notification.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
}

export async function dispatchSilentNotification({
  title,
  body,
  tag = 'silent-lock-notif',
  ntfyTopic,
  webhookUrl,
}: {
  title: string;
  body: string;
  tag?: string;
  ntfyTopic?: string;
  webhookUrl?: string;
}): Promise<void> {
  // 1. PWA / Browser Silent Notification (appears silently on iOS / device Lock Screen)
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    const options: NotificationOptions & {renotify?: boolean} = {
      body,
      silent: true,
      tag,
      renotify: true,
      icon: './pwa-192x192.png',
    };
    try {
      const reg = await navigator.serviceWorker?.getRegistration?.();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
      } else {
        new Notification(title, options);
      }
    } catch {
      try {
        new Notification(title, options);
      } catch {
        // Ignore in restricted preview iframes
      }
    }
  }

  // 2. Optional ntfy.sh silent push (?p=2 sets priority=low for silent lock screen delivery)
  if (ntfyTopic && ntfyTopic.trim()) {
    const url = `https://ntfy.sh/${encodeURIComponent(ntfyTopic.trim())}?p=2`;
    try {
      fetch(url, {
        method: 'POST',
        headers: {
          Title: title,
        },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Silently ignore network errors
    }
  }

  // 3. Optional custom webhook URL
  if (webhookUrl && webhookUrl.trim()) {
    try {
      fetch(webhookUrl.trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
          Title: title,
          Priority: 'min',
        },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Silently ignore network errors
    }
  }
}

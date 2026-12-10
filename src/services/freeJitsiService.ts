export const JITSI_DOMAIN = 'meet.jit.si';

export const DEFAULT_ROOM_NAME = 'tmp-church-fellowship-0b59ece3da5a';

export const PERMANENT_ROOM_NAME = DEFAULT_ROOM_NAME;

export function getJitsiMeetingUrl(
  roomName: string = DEFAULT_ROOM_NAME,
  displayName?: string
): string {
  const room = encodeURIComponent(roomName);
  const url = `https://${JITSI_DOMAIN}/${room}`;

  if (displayName) {
    return `${url}#userInfo.displayName="${encodeURIComponent(displayName)}"`;
  }

  return url;
}

export const PERMANENT_MEETING_URL =
  getJitsiMeetingUrl(PERMANENT_ROOM_NAME);

export function loadJitsiScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector('script[src*="meet.jit.si/external_api.js"]')) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = `https://${JITSI_DOMAIN}/external_api.js`;
    script.async = true;

    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Failed to load Jitsi Meet API'));

    document.head.appendChild(script);
  });
}


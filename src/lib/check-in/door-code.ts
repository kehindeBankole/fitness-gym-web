const DOOR_CODE = /^v1\.[^.\s]+\.\d+\.[A-Za-z0-9_-]+$/;

export function extractDoorCode(text: string): string | null {
  const raw = text.trim();
  if (DOOR_CODE.test(raw)) return raw;
  try {
    const url = new URL(raw);
    if (!url.pathname.replace(/\/$/, '').endsWith('/app/check-in')) return null;
    const code = url.searchParams.get('code');
    return code && DOOR_CODE.test(code) ? code : null;
  } catch {
    return null;
  }
}

// Settings store for the VOT module on Apple TV. Replaces config.js of youtube-webos:
// same keys and defaults, kept in localStorage.
type Listener = (evt: { detail: { key: string; newValue: unknown; oldValue: unknown } }) => void;

const STORAGE_KEY = 'ytdub-vot-config';
const DEFAULTS: Record<string, unknown> = {
  enableVot: true,
  votFromLang: 'auto',
  votToLang: 'ru',
  votTranslationVolume: 0.9,
  votOriginalVolume: 0.15,
  votLivelyVoice: false,
  votAccountToken: '',
  votSubtitles: 'off'
};

let stored: Record<string, unknown> = {};
try {
  stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
} catch (e) {
  stored = {};
}
const listeners: Record<string, Listener[]> = {};

export function configRead(key: string): any {
  return key in stored ? stored[key] : DEFAULTS[key];
}

export function configWrite(key: string, value: unknown) {
  const oldValue = configRead(key);
  stored[key] = value;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch (e) {}
  (listeners[key] || []).forEach((fn) => fn({ detail: { key, newValue: value, oldValue } }));
}

export function configAddChangeListener(key: string, fn: Listener) {
  (listeners[key] = listeners[key] || []).push(fn);
}

export function configRemoveChangeListener(key: string, fn: Listener) {
  listeners[key] = (listeners[key] || []).filter((f) => f !== fn);
}

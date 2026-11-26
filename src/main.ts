// Entry point of the VOT module for YouTube on Apple TV (Cobalt).
// Loaded by the MuTube injector next to TizenTube.
import './abort-controller-polyfill';
import { initVot } from './vot';
import { showVotPanel } from './vot/ui';

declare const __LOG_URL__: string;

// Cobalt on tvOS writes the JS console nowhere, so debug builds send it out in batches
// (__LOG_URL__ ends with the query parameter that takes the text, e.g. ntfy ".../publish?message=")
const pending: string[] = [];
let flushTimer = 0;

function flushLog() {
  flushTimer = 0;
  if (!pending.length) return;
  const text = pending.splice(0, pending.length).join('\n');
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', __LOG_URL__ + encodeURIComponent(text.slice(0, 3500)), true);
    xhr.send();
  } catch (e) {}
}

function remoteLog(...args: unknown[]) {
  if (!__LOG_URL__) return;
  pending.push(args.map(String).join(' '));
  if (!flushTimer) flushTimer = window.setTimeout(flushLog, 3000);
}

if (__LOG_URL__) {
  (['log', 'warn', 'error'] as const).forEach((level) => {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      if (typeof args[0] === 'string' && args[0].indexOf('[VOT]') === 0) remoteLog(level, ...args);
    };
  });
  window.addEventListener('error', (evt) => remoteLog('error', evt.message, evt.filename, evt.lineno));
}

// The Siri Remote has no colour buttons: holding Play/Pause or the touch surface click opens the panel
const HOLD_KEYS = [179, 415, 13];
const HOLD_MS = 700;
let holdKey = 0;
let holdStart = 0;
let holdFired = false;
let loggedKeys = 0;

function isWatchPage() {
  return /[#/]watch/.test(location.href);
}

window.addEventListener(
  'keydown',
  (evt) => {
    if (loggedKeys < 40) {
      loggedKeys++;
      remoteLog('key', evt.keyCode, evt.key, evt.repeat ? 'repeat' : '');
    }
    if (HOLD_KEYS.indexOf(evt.keyCode) < 0 || !isWatchPage()) return;
    const now = Date.now();
    if (holdKey !== evt.keyCode) {
      holdKey = evt.keyCode;
      holdStart = now;
      holdFired = false;
      return;
    }
    if (holdFired) {
      evt.preventDefault();
      evt.stopImmediatePropagation();
    } else if (now - holdStart >= HOLD_MS) {
      holdFired = true;
      evt.preventDefault();
      evt.stopImmediatePropagation();
      remoteLog('panel', showVotPanel(true));
    }
  },
  true
);
window.addEventListener(
  'keyup',
  (evt) => {
    if (evt.keyCode !== holdKey) return;
    if (holdFired) {
      evt.preventDefault();
      evt.stopImmediatePropagation();
    }
    holdKey = 0;
    holdFired = false;
  },
  true
);

remoteLog('vot module loaded', navigator.userAgent);
initVot();

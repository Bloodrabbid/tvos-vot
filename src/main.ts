// Entry point of the VOT module for YouTube on Apple TV (Cobalt).
// Loaded by the MuTube injector next to TizenTube.
import './abort-controller-polyfill';
import { initVot } from './vot';
import { showVotPanel } from './vot/ui';
import { installPlayerButton } from './player-button';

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
  window.addEventListener('unhandledrejection', (evt: PromiseRejectionEvent) => remoteLog('unhandled', evt.reason));
}

// The Siri Remote has no colour buttons. Cobalt on tvOS sends one keydown for a held button
// (no auto-repeat), so a hold is a timer between keydown and keyup. Fallback: Up three times fast.
const HOLD_KEYS = [13, 179, 415];
const HOLD_MS = 800;
const TAP_KEY = 38;
const TAPS = 3;
const TAP_WINDOW_MS = 1200;
let holdKey = 0;
let holdTimer = 0;
let holdFired = false;
let taps: number[] = [];
let loggedKeys = 0;

function isWatchPage() {
  return /[#/]watch/.test(location.href);
}

function openPanel(how: string) {
  remoteLog('panel', how, showVotPanel(true));
}

function swallow(evt: KeyboardEvent) {
  evt.preventDefault();
  evt.stopImmediatePropagation();
}

window.addEventListener(
  'keydown',
  (evt) => {
    if (loggedKeys < 60) {
      loggedKeys++;
      remoteLog('key', evt.keyCode, evt.key, evt.repeat ? 'repeat' : '');
    }
    if (!isWatchPage()) return;
    if (holdFired && evt.keyCode === holdKey) return swallow(evt);
    if (HOLD_KEYS.indexOf(evt.keyCode) >= 0 && holdKey !== evt.keyCode) {
      holdKey = evt.keyCode;
      holdFired = false;
      clearTimeout(holdTimer);
      holdTimer = window.setTimeout(() => {
        holdFired = true;
        openPanel('hold ' + holdKey);
      }, HOLD_MS);
    }
    if (evt.keyCode === TAP_KEY) {
      const now = Date.now();
      taps = taps.filter((t) => now - t < TAP_WINDOW_MS);
      taps.push(now);
      if (taps.length >= TAPS) {
        taps = [];
        openPanel('taps');
      }
    }
  },
  true
);
window.addEventListener(
  'keyup',
  (evt) => {
    if (evt.keyCode !== holdKey) return;
    clearTimeout(holdTimer);
    if (holdFired) swallow(evt);
    holdKey = 0;
    holdFired = false;
  },
  true
);

remoteLog('vot module loaded', navigator.userAgent);
initVot();
installPlayerButton(() => openPanel('button'), remoteLog);

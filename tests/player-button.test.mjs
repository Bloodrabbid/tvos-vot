import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  VOT_BUTTON_TYPE,
  VOT_ACTION,
  withTranslateButton,
  isVotCommand,
  methodNamesNear
} from '../src/player-button-logic.ts';

const T = 'TRANSPORT_CONTROLS_BUTTON_TYPE_';
const types = (items) => items.map((i) => i.type);

test('puts the button right before the playback settings button', () => {
  const items = [{ type: T + 'COMMENTS' }, { type: T + 'PLAYBACK_SETTINGS' }];
  const out = withTranslateButton(items, 'Перевод');
  assert.deepEqual(types(out), [T + 'COMMENTS', VOT_BUTTON_TYPE, T + 'PLAYBACK_SETTINGS']);
  const renderer = out[1].button.buttonRenderer;
  assert.equal(renderer.text.runs[0].text, 'Перевод');
  assert.equal(renderer.command.customAction.action, VOT_ACTION);
});

test('adds the button only once', () => {
  const items = [{ type: T + 'PLAYBACK_SETTINGS' }];
  withTranslateButton(items, 'x');
  withTranslateButton(items, 'x');
  assert.equal(items.filter((i) => i.type === VOT_BUTTON_TYPE).length, 1);
});

test('leaves other arrays alone', () => {
  for (const value of [[], [1, 2], [{ type: T + 'LIKE' }], 'text', undefined, [{ title: 'a' }]]) {
    const before = JSON.stringify(value);
    assert.equal(withTranslateButton(value, 'x'), value);
    assert.equal(JSON.stringify(value), before);
  }
});

test('recognises the button command in both shapes', () => {
  assert.equal(isVotCommand({ customAction: { action: VOT_ACTION } }), true);
  assert.equal(isVotCommand({ signalAction: { customAction: { action: VOT_ACTION } } }), true);
  assert.equal(isVotCommand({ customAction: { action: 'TT_SPEED_SETTINGS_SHOW' } }), false);
  assert.equal(isVotCommand(null), false);
  assert.equal(isVotCommand({ watchEndpoint: {} }), false);
});

test('finds the assigned method whose body mentions the marker', () => {
  const src =
    'class A{constructor(){this.a=function(){return 1};' +
    'this.settings=function(){if(this.mode.kind==1)return[];return[{type:"TRANSPORT_CONTROLS_BUTTON_TYPE_PLAYBACK_SETTINGS"}]};' +
    'this.b=()=>2;this.eng=(function(){var c;return function(){return this.props.data.engagementActions}})()}}';
  assert.deepEqual(methodNamesNear(src, ['PLAYBACK_SETTINGS', 'engagementActions']), ['settings', 'eng']);
  assert.deepEqual(methodNamesNear(src, ['nothing']), []);
});

// "Translate" button in the player's own row (next to Comments and Settings).
// Same trick as TizenTube's customUI.js: YouTube TV keeps its classes in window._yttv;
// the class that builds the button row gets a wrapper that adds our button,
// and resolveCommand gets a wrapper that opens the VOT panel on its press.
import { isVotCommand, methodNamesNear, withTranslateButton } from './player-button-logic';

type Log = (...args: unknown[]) => void;

const ROW_MARKER = 'TRANSPORT_CONTROLS_BUTTON_TYPE_FEATURED_ACTION';
// TizenTube's own wrapper of the same class has these strings instead of the original's
const TT_ROW_MARKER = 'TRANSPORT_CONTROLS_BUTTON_TYPE_PIP';
const METHOD_MARKERS = ['TRANSPORT_CONTROLS_BUTTON_TYPE_', 'engagementActions'];
const LABEL = 'Перевод';

export function installPlayerButton(openPanel: () => void, log: Log) {
  const patchedProtos: object[] = [];
  let rowKey = '';
  let loggedRow = false;

  function patchInstance(inst: any, source: string) {
    const names = methodNamesNear(source, METHOD_MARKERS);
    Object.keys(inst).forEach((key) => {
      const fn = inst[key];
      if (typeof fn !== 'function' || names.indexOf(key) >= 0) return;
      const text = Function.prototype.toString.call(fn);
      if (METHOD_MARKERS.some((mk) => text.indexOf(mk) >= 0)) names.push(key);
    });
    const methods = names.filter((key) => typeof inst[key] === 'function');
    methods.forEach((key) => {
      const original = inst[key];
      inst[key] = function (this: unknown) {
        const result = original.apply(this, arguments);
        if (!loggedRow && Array.isArray(result) && result.some((i: any) => i && i.type === 'TRANSPORT_CONTROLS_BUTTON_TYPE_PLAYBACK_SETTINGS')) {
          loggedRow = true;
          log('[VOT] button row via', key, result.map((i: any) => i && i.type).join(','));
        }
        return withTranslateButton(result, LABEL);
      };
    });
    return methods;
  }

  function wrapRowClass(yttv: any, key: string) {
    const current = yttv[key];
    const proto = current.prototype;
    if (!proto || patchedProtos.indexOf(proto) >= 0) return;
    patchedProtos.push(proto);
    // TizenTube sets wrapper.prototype = original.prototype, so this is the real class either way
    const original = proto.constructor || current;
    const source = Function.prototype.toString.call(original);
    let loggedNames = false;

    function VotPlayerActions(this: any) {
      const target = new.target;
      let inst = this;
      if (target) inst = Reflect.construct(current, arguments, target);
      else current.apply(this, arguments);
      try {
        const names = patchInstance(inst, source);
        if (!loggedNames) {
          loggedNames = true;
          log('[VOT] player row patched, methods:', names.join(',') || 'none');
        }
      } catch (e) {
        log('[VOT] player row patch failed', e);
      }
      return inst;
    }
    VotPlayerActions.prototype = proto;
    // TizenTube finds the class by its source text; keep it findable so both patches stack
    VotPlayerActions.toString = () => source;
    yttv[key] = VotPlayerActions;
    rowKey = key;
    log('[VOT] player row class wrapped', key);
  }

  function wrapResolveCommand(yttv: any) {
    for (const key in yttv) {
      const holder = yttv[key] && yttv[key].instance;
      if (!holder || typeof holder.resolveCommand !== 'function') continue;
      if (holder.resolveCommand.__vot) return;
      const next = holder.resolveCommand;
      const resolve = function (this: unknown, cmd: unknown) {
        if (isVotCommand(cmd)) {
          openPanel();
          return true;
        }
        return next.apply(this, arguments);
      };
      (resolve as any).__vot = true;
      holder.resolveCommand = resolve;
      return;
    }
  }

  // TizenTube patches the same places every 250 ms until it succeeds, so keep checking:
  // our wrappers must sit on top of resolveCommand, and a reloaded class needs a new wrapper.
  function tick() {
    const yttv = (window as any)._yttv;
    if (yttv) {
      try {
        const known = rowKey && yttv[rowKey] && patchedProtos.indexOf(yttv[rowKey].prototype) >= 0;
        if (!known) for (const key of Object.keys(yttv)) {
          const value = yttv[key];
          if (typeof value !== 'function') continue;
          const text = Function.prototype.toString.call(value);
          if (text.indexOf(ROW_MARKER) >= 0 || text.indexOf(TT_ROW_MARKER) >= 0) wrapRowClass(yttv, key);
        }
        wrapResolveCommand(yttv);
      } catch (e) {
        log('[VOT] player button tick failed', e);
      }
    }
    setTimeout(tick, 1000);
  }
  tick();
}

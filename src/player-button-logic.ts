// Pure parts of the "Translate" button in the player's button row (no DOM, no YouTube objects).

export const VOT_BUTTON_TYPE = 'TRANSPORT_CONTROLS_BUTTON_TYPE_VOT_TRANSLATE';
export const VOT_ACTION = 'VOT_PANEL_SHOW';
const SETTINGS_TYPE = 'TRANSPORT_CONTROLS_BUTTON_TYPE_PLAYBACK_SETTINGS';

// Same shape as TizenTube's ButtonRenderer: the player draws it like its own buttons.
function translateButton(label: string) {
  return {
    type: VOT_BUTTON_TYPE,
    button: {
      buttonRenderer: {
        isDisabled: false,
        text: { runs: [{ text: label }] },
        icon: { iconType: 'TRANSLATE' },
        command: { customAction: { action: VOT_ACTION } },
        trackingParams: null
      }
    }
  };
}

// The player asks a method for its row of buttons. If the row has "Settings",
// the Translate button goes right before it. Any other value comes back untouched.
export function withTranslateButton<T>(items: T, label: string): T {
  if (!Array.isArray(items)) return items;
  const settings = items.findIndex((item) => item && item.type === SETTINGS_TYPE);
  if (settings < 0) return items;
  if (items.some((item) => item && item.type === VOT_BUTTON_TYPE)) return items;
  items.splice(settings, 0, translateButton(label));
  return items;
}

export function isVotCommand(cmd: any): boolean {
  if (!cmd) return false;
  const action = (cmd.customAction || (cmd.signalAction && cmd.signalAction.customAction) || {}).action;
  return action === VOT_ACTION;
}

// Names of "x.name = ..." assignments in a minified constructor whose right side
// mentions one of the markers. TizenTube does this with a full JS parser; a scan
// between neighbouring assignments is enough to pick candidates to wrap.
export function methodNamesNear(source: string, markers: string[]): string[] {
  const re = /[A-Za-z_$][\w$]*\.([\w$]+)\s*=(?![=>])/g;
  const found: { name: string; at: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) found.push({ name: m[1], at: m.index });
  const names: string[] = [];
  found.forEach((cur, i) => {
    const body = source.slice(cur.at, i + 1 < found.length ? found[i + 1].at : source.length);
    if (markers.some((mk) => body.indexOf(mk) >= 0) && names.indexOf(cur.name) < 0) names.push(cur.name);
  });
  return names;
}

import * as webjsx from '../../vendor/webjsx/index.js';
import { Icon } from '../components/shell.js';
import { ShortcutList } from '../components/interaction-primitives.js';
import { KEYBINDS } from '../modules/settings-app/index.js';

const h = webjsx.createElement;

export function ShortcutHelp({ onClose }) {
    return h('div', { key: 'shortcuts', class: 'ds-g3-scrim', role: 'presentation', onclick: (e) => { if (e.target === e.currentTarget) onClose(); } },
        h('div', { class: 'ds-g3-shortcuts', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Keyboard shortcuts', tabindex: '-1', ref: (el) => { if (el && !el.contains(document.activeElement)) setTimeout(() => el.focus(), 0); } },
            h('div', { class: 'ds-g3-shortcuts-head' },
                h('h2', {}, 'Keyboard shortcuts'),
                h('button', { type: 'button', class: 'ds-g3-shortcuts-x', 'aria-label': 'close', onclick: onClose }, Icon('x'))),
            ShortcutList({ shortcuts: KEYBINDS.map(([label, keys]) => ({ label, keys })) })));
}

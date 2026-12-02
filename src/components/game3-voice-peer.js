import * as webjsx from '../../vendor/webjsx/index.js';
import { Icon } from './shell.js';

const h = webjsx.createElement;
const BARS = { good: 3, fair: 2, poor: 1, unknown: 0 };

export function Game3LinkBars({ link, key } = {}) {
    if (!link) return null;
    return h('span', { key, class: 'ds-g3-link ds-g3-link-' + link.level, role: 'img', title: link.text, 'aria-label': link.text },
        [1, 2, 3].map((n) => h('i', { key: 'b' + n, class: n <= BARS[link.level] ? 'on' : '' })));
}

export function Game3PeerButton({ name = '', muted = false, open = false, onToggle, key } = {}) {
    const label = 'volume and mute for ' + name;
    return h('button', { key, type: 'button', class: 'ds-g3-peerbtn' + (muted ? ' off' : ''), title: muted ? name + ' is muted for you' : label, 'aria-label': label, 'aria-expanded': open ? 'true' : 'false',
        onclick: (e) => { e.preventDefault(); e.stopPropagation(); onToggle && onToggle(); }, onkeydown: (e) => e.stopPropagation() }, Icon(muted ? 'ref-micoff' : 'speaker', { size: 14 }));
}

export function Game3PeerControls({ name = '', volume = 1, muted = false, onVolume, onMute, key } = {}) {
    return h('div', { key, class: 'ds-g3-peerctl', role: 'group', 'aria-label': 'audio from ' + name, onclick: (e) => e.stopPropagation(), onkeydown: (e) => { if (e.key !== 'Escape') e.stopPropagation(); } },
        h('label', { class: 'ds-g3-peerctl-vol' }, h('span', {}, 'Volume ' + Math.round(volume * 100) + '%'),
            h('input', { type: 'range', min: '0', max: '3', step: '0.05', value: String(volume), 'aria-label': 'volume for ' + name, oninput: (e) => onVolume && onVolume(parseFloat(e.target.value)) })),
        h('label', { class: 'ds-g3-peerctl-mute' }, h('input', { type: 'checkbox', checked: muted, onchange: (e) => onMute && onMute(e.target.checked) }), h('span', {}, 'Mute for me')));
}

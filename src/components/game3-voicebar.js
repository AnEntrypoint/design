import * as webjsx from '../../vendor/webjsx/index.js';
import { Icon } from './shell.js';
import { Game3LinkBars } from './game3-voice-peer.js';

const h = webjsx.createElement;

export function Game3VoiceBar({ channelName = '', serverName = '', link = null, sharing = false, onScreen = null, onOpen, onLeave, key } = {}) {
    return h('div', { key, class: 'ds-g3-vbar' },
        h('div', { key: 'main', class: 'ds-g3-vbar-main', role: 'button', tabindex: '0', onclick: () => onOpen && onOpen() },
            h('div', { class: 'ds-g3-vbar-t' }, '📶 Voice Connected', Game3LinkBars({ key: 'link', link })),
            h('div', { class: 'ds-g3-vbar-s' }, channelName + ' / ' + serverName),
            link ? h('div', { key: 'linktext', class: 'ds-g3-vbar-s ds-g3-vbar-link' }, link.text) : null),
        !onScreen ? null : h('button', { key: 'screen', type: 'button', class: 'ds-g3-ibtn ds-g3-vbar-screen' + (sharing ? ' on' : ''), title: sharing ? 'Stop sharing your screen' : 'Share your screen', 'aria-label': sharing ? 'stop sharing your screen' : 'share your screen', 'aria-pressed': sharing ? 'true' : 'false', onclick: onScreen }, Icon('screen', { size: 22 })),
        h('div', { key: 'leave', class: 'ds-g3-ibtn', role: 'button', tabindex: '0', title: 'Disconnect', 'aria-label': 'disconnect from voice', onclick: () => onLeave && onLeave() }, Icon('ref-hangup', { size: 24 })));
}

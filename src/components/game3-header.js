import * as webjsx from '../../vendor/webjsx/index.js';
import { Icon } from './shell.js';
const h = webjsx.createElement;

export function GameHeader({ dm = false, bare = false, onBurger, channelName = '', channelIcon = 'ref-hash', topic = '', ageRestricted = false, memberListOpen = false, onMembers, pinsOpen = false, onPins, buttons = [], trailing = [], key } = {}) {
    return h('header', { key, class: 'ds-g3-header' },
        h('span', { key: 'bg', class: 'ds-g3-burger', role: 'button', tabindex: '0', 'aria-label': 'Open menu', onclick: onBurger }, '☰'),
        dm ? h('span', { key: 'g', class: 'ds-g3-header-glyph ds-g3-header-at', 'aria-hidden': 'true' }, '@') : h('span', { key: 'g', class: 'ds-g3-header-glyph', 'aria-hidden': 'true' }, Icon(channelIcon, { size: 24 })),
        h('h2', { key: 'n', class: 'ds-g3-header-name' }, channelName),
        ageRestricted ? h('span', { key: 'age', class: 'ds-g3-chbridge ds-g3-chage', title: 'Marked age-restricted', 'aria-label': 'age-restricted channel' }, '18+') : null,
        topic ? h('span', { key: 't', class: 'ds-g3-header-topic' }, topic) : null,
        dm || bare ? null : h('div', { key: 'a', class: 'ds-g3-header-actions' },
            ...buttons,
            onPins ? h('button', { key: 'p', type: 'button', class: 'ds-g3-ibtn' + (pinsOpen ? ' on' : ''), title: 'Pinned Messages', 'aria-label': 'Pinned Messages', 'aria-pressed': pinsOpen ? 'true' : 'false', onclick: onPins }, Icon('ref-pins', { size: 24 })) : null,
            onMembers ? h('button', { key: 'm', type: 'button', class: 'ds-g3-ibtn' + (memberListOpen ? ' on' : ''), title: 'Member List', 'aria-label': 'Member List', 'aria-pressed': memberListOpen ? 'true' : 'false', onclick: onMembers }, Icon('ref-members', { size: 24 })) : null,
            ...trailing
        )
    );
}

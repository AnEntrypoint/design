import * as webjsx from '../../../vendor/webjsx/index.js';

const h = webjsx.createElement;
const create = (entry, onCreate) => (entry.create ? h('button', { type: 'button', class: 'ds-g3-termentry-btn', 'data-terminal-create': '1', onclick: onCreate }, 'Create a server') : null);

export function TerminalRailEntry({ entry, onShare, onCreate }) {
    return h('div', { key: 'terminalentry', class: 'ds-g3-termentry', 'data-terminal-entry': entry.ok ? 'ready' : 'unavailable' },
        h('button', { type: 'button', class: 'ds-g3-shrow ds-g3-termentry-btn', disabled: entry.ok ? null : 'disabled', 'aria-describedby': entry.ok ? null : 'ds-g3-termentry-why', onclick: onShare }, 'Share a terminal'),
        entry.ok ? null : h('p', { id: 'ds-g3-termentry-why', class: 'ds-g3-termnote' }, entry.why + ' ' + entry.todo),
        entry.ok ? null : create(entry, onCreate));
}

export function TerminalSettings({ entry, onShare, onCreate }) {
    return [
        h('h2', { key: 'h' }, 'Terminal sharing'),
        h('p', { key: 'what', class: 'ds-g3-hint' }, 'Share a terminal on your computer into a channel. People you allow can watch it, and type only if you allow that too. A small program on your computer (sharesies) does the sharing; no server sees the screen.'),
        !entry ? h('p', { key: 'wait', class: 'ds-g3-hint', role: 'status' }, 'Still starting.') : h('div', { key: 'act', class: 'ds-g3-termentry', 'data-terminal-entry': entry.ok ? 'ready' : 'unavailable' },
            h('button', { type: 'button', class: 'ds-g3-evb ds-g3-evb-on', id: 'g3-term-share', disabled: entry.ok ? null : 'disabled', onclick: onShare }, entry.ok ? 'Share a terminal in #' + entry.channelName : 'Share a terminal'),
            h('p', { class: 'ds-g3-hint', id: 'g3-term-why' }, entry.ok ? 'You can also start from the channel list or a channel\u2019s menu.' : entry.why + ' ' + entry.todo),
            entry.ok ? null : create(entry, onCreate)),
    ];
}

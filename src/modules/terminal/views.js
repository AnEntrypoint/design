import * as webjsx from '../../../vendor/webjsx/index.js';

const h = webjsx.createElement;
const button = (label, onclick, { quiet = false, danger = false, name = null } = {}) =>
    h('button', { type: 'button', class: 'ds-g3-evb' + (quiet ? ' ds-g3-evb-ghost' : ' ds-g3-evb-on') + (danger ? ' ds-g3-termdanger' : ''), 'aria-label': name, onclick }, label);

export function TerminalBar({ share, onWatch, onAccess, onEnd, onAnswer }) {
    const who = share.mine ? 'You are' : share.sharer + ' is';
    const web = share.forward;
    const what = web ? 'web app of ' + share.sharer : 'terminal of ' + share.sharer;
    const open = web
        ? (share.mine || share.canGrant ? button('Who is there', onWatch, { quiet: true, name: 'Who is connected to the ' + what }) : null)
        : share.mine ? button('Who is watching', onWatch, { quiet: true, name: 'Who is watching your terminal' }) : share.access ? button('Watch', onWatch, { name: 'Watch the ' + what }) : null;
    const note = share.mine ? (web ? 'You can see here who is connected.' : 'You can see here who is watching.')
        : !share.access ? 'You have no access yet: the sharer or a named admin can give it.'
        : web ? 'You have access. The page that opens the app is not available yet.'
        : share.access === 'input' ? 'You may type.' : 'You may watch.';
    return h('div', { key: share.session, class: 'ds-g3-termbar', role: 'group', 'aria-label': 'shared ' + what, 'data-share': share.session },
        h('span', { class: 'ds-g3-termwho' }, who + (web ? ' sharing a web app: ' + share.label + ' (port ' + web.port + ')' : ' sharing a terminal: ' + share.label)),
        h('span', { class: 'ds-g3-termnote' }, note),
        h('span', { class: 'ds-g3-termacts' }, [
            open,
            share.canGrant ? button('Access', onAccess, { quiet: true, name: 'Who may ' + (web ? 'use' : 'watch') + ' the ' + what }) : null,
            share.canEnd ? button('End share', onEnd, { quiet: true, danger: true, name: 'End the share of ' + share.sharer }) : null,
        ].filter(Boolean)),
        ...(share.asks || []).map((ask) => h('div', { key: ask.id, class: 'ds-g3-termask', role: 'group', 'data-asker': ask.subject, 'aria-label': ask.name + ' asks to type' },
            h('span', { class: 'ds-g3-termwho' }, ask.name + ' (' + ask.identity + ') asks to type. You will also be asked at your terminal.'),
            h('span', { class: 'ds-g3-termacts' },
                button('Let them type', () => onAnswer(ask, 'allow'), { name: 'Let ' + ask.name + ' type' }),
                button('Ignore', () => onAnswer(ask, 'ignore'), { quiet: true, name: 'Ignore the request of ' + ask.name }),
                button('Mute requests', () => onAnswer(ask, 'mute'), { quiet: true, danger: true, name: 'Ignore all requests of ' + ask.name })))));
}

const STATES = { signing: 'Waiting for your signer', connecting: 'Connecting to the host', live: 'Live', ended: 'Closed' };

export function TerminalPanel({ viewer, onLeave, onRemove, onAsk, onReadOnly }) {
    const live = viewer.state === 'live';
    const web = viewer.forward;
    const role = web ? 'Connected to the host. The app itself does not open here yet.'
        : viewer.scope === 'input' ? (viewer.readOnly ? 'You may type, but you are read only for now.' : 'You can type.') : 'Read only: you can watch.';
    const closed = 'Closed: ' + viewer.reason + '.' + (web ? '' : ' Nothing you typed is waiting to be sent.');
    const waiting = web ? 'Asking the host who is there.' : 'This is another person\u2019s machine. Never type a password or a key here.';
    return h('div', { key: 'termpanel', class: 'ds-g3-shpanel ds-g3-termpanel' + (web ? ' ds-g3-termweb' : ''), role: 'dialog', 'aria-label': web ? 'shared web app' : 'remote terminal', 'data-state': viewer.state },
        h('div', { class: 'ds-g3-shhead' },
            h('b', null, web ? (viewer.mine ? 'Your web app' : 'Shared web app') : viewer.mine ? 'Your terminal' : 'Remote screen'),
            h('span', { class: 'ds-g3-termfrom' }, (viewer.mine ? '' : 'shared by ' + viewer.sharer + ' · ') + viewer.label + (web ? ' · port ' + web.port : '')),
            h('span', { class: 'ds-g3-shstate ' + viewer.state, role: 'status' }, STATES[viewer.state] || viewer.state),
            h('button', { type: 'button', class: 'ds-g3-evx', 'aria-label': (viewer.state === 'ended' ? 'close ' : 'leave ') + (web ? 'the list of who is there' : 'the remote screen'), onclick: onLeave }, '\u00d7')),
        h('div', { class: 'ds-g3-shwho', 'data-role': 'mine' }, viewer.state === 'ended' ? closed : live ? role + (viewer.left ? ' Access runs out in ' + viewer.left + ' unless renewed.' : '') : waiting),
        viewer.note && viewer.state !== 'ended' ? h('div', { class: 'ds-g3-shwarn', role: 'note' }, viewer.note) : null,
        viewer.danger && viewer.state !== 'ended' ? h('div', { class: 'ds-g3-shwarn ds-g3-shdanger', role: 'note' }, viewer.danger) : null,
        live ? h('div', { class: 'ds-g3-termwatch', 'aria-label': 'who is watching' }, [
            h('b', { key: 'wt' }, web ? 'Connected:' : 'Watching:'),
            ...viewer.watchers.map((w) => h('span', { key: w.pubkey, class: 'ds-g3-termviewer', 'data-viewer': w.pubkey },
                w.name + (w.scope === 'input' ? ' (can type)' : w.scope === 'full' ? ' (full use)' : ''),
                w.demotable ? h('button', { type: 'button', class: 'ds-g3-evb ds-g3-evb-ghost', 'aria-label': 'make ' + w.name + ' read only', onclick: () => onReadOnly(w.pubkey) }, 'Read only') : null,
                w.removable ? h('button', { type: 'button', class: 'ds-g3-evx', 'aria-label': 'remove ' + w.name, onclick: () => onRemove(w.pubkey) }, '\u00d7') : null)),
        ]) : null,
        live && viewer.mayAsk ? h('div', { class: 'ds-g3-termwatch' }, viewer.asked ? h('span', { role: 'status', class: 'ds-g3-termnote' }, 'Asked. The sharer decides, here and at their terminal.') : button('Ask to type', onAsk)) : null,
        web ? null : h('div', { key: 'term', class: 'ds-g3-term', 'data-terminal-view': viewer.session }),
        h('div', { class: 'ds-g3-shfoot' }, h('span', { class: 'ds-g3-termnote' }, web ? 'Whoever you let in reaches the app as if they were on the computer that shares it.' : 'Remote screen. Zellous never asks for a password or key inside it.')));
}

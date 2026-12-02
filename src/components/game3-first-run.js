import * as webjsx from '../../vendor/webjsx/index.js';
import { Game3Modal } from './game3-modal.js';
import { setupStep, saveDraftName } from './game3-usermenus.js';
import { micTestControl } from './voice/settings-modal.js';

const h = webjsx.createElement;
const TITLES = ['Name and picture', 'Find a server', 'Test your microphone'];
const SUGGESTIONS = 3;

const button = (key, label, onClick, cls = '', id = null) => h('button', { key, type: 'button', ...(id ? { id } : {}), class: 'ds-g3-evb ds-g3-fr-btn' + cls, onclick: onClick }, label);

const label = (text, k) => h('div', { key: k, class: 'ds-g3-pc-lbl' }, text);

const identityStep = (account, acts, onRender) => [
    h('p', { key: 'key', class: 'ds-g3-hint' }, 'zellous made you an identity: a key saved only in this browser. There is no password and no recovery, so back it up before you rely on it.'),
    label('Display name', 'ln'), h('div', { key: 'name' }, setupStep('name', account, acts, onRender)),
    label('Picture', 'lp'), h('div', { key: 'pic' }, setupStep('avatar', account, acts, onRender)),
    label('Back up your key', 'lb'), h('div', { key: 'back' }, setupStep('backup', account, acts, onRender)),
];

const serverStep = (listings, joinedName, acts) => {
    const offered = (listings || []).slice(0, SUGGESTIONS);
    return [
        h('p', { key: 'in', class: 'ds-g3-hint' }, 'You are already in ' + joinedName + '. Join another server, or browse them all later with the compass button.'),
        ...offered.map((l) => h('div', { key: 'sv' + l.id, class: 'ds-g3-fr-server' },
            h('div', { class: 'ds-g3-fr-about' }, h('b', {}, l.name), h('span', {}, l.description || l.category || '')),
            l.joined ? h('span', { class: 'ds-g3-fr-joined' }, 'Joined') : button('join', 'Join ' + l.name, () => acts.joinInvite && acts.joinInvite(l.id, l.name)))),
        offered.length ? null : h('p', { key: 'none', class: 'ds-g3-hint', role: 'status' }, 'No listed servers have answered yet.'),
    ];
};

export function Game3FirstRun({ step = 1, account, listings = [], homeName = 'Zellous Public', micTest = null, acts = {}, onRender } = {}) {
    if (!step || !account) return null;
    const at = Math.min(Math.max(step, 1), TITLES.length);
    const close = () => { if (at === 1) saveDraftName(account, acts); if (acts.firstRunClose) acts.firstRunClose(); };
    const go = (next) => {
        if (at === 1) saveDraftName(account, acts);
        if (at === TITLES.length && acts.micTestStart) acts.micTestStart(false);
        if (next === 2 && acts.discoverBrowse) acts.discoverBrowse();
        if (acts.firstRunStep) acts.firstRunStep(next);
    };
    const body = at === 1 ? identityStep(account, acts, onRender)
        : at === 2 ? serverStep(listings, homeName, acts)
        : [h('div', { key: 'mic', class: 'ds-g3-fr-mic' }, micTestControl(micTest, (on) => acts.micTestStart && acts.micTestStart(on), (on) => acts.micTestLoopback && acts.micTestLoopback(on)))];
    return h('div', { id: 'firstRun', class: 'ds-g3-scrim', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'welcome to zellous', onclick: (e) => { if (e.target === e.currentTarget) close(); } },
        Game3Modal({ title: TITLES[at - 1], onClose: close },
            h('div', { key: 'count', class: 'ds-g3-hint', role: 'status' }, 'Step ' + at + ' of ' + TITLES.length),
            ...body,
            h('div', { key: 'foot', class: 'ds-g3-btnrow ds-g3-gap' },
                at < TITLES.length ? button('next', 'Next', () => go(at + 1), ' ds-g3-evb-on') : button('done', 'Finish', close, ' ds-g3-evb-on'),
                at > 1 ? button('back', 'Back', () => go(at - 1), ' ds-g3-evb-ghost') : null,
                button('skip', 'Skip setup', close, ' ds-g3-evb-ghost', 'frSkip'))));
}

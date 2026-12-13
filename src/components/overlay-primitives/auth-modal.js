
import * as webjsx from '../../../vendor/webjsx/index.js';
import { Icon } from '../shell.js';
import { trapTab, FOCUSABLE_SEL } from './floating.js';
const h = webjsx.createElement;

export function AuthModal({ mode = 'extension', error = '', busy = false, open = false, isLoggedIn = false, switching = false, firstVisit = false, onModeChange, onConnectExtension, onGenerate, onImport, onClose } = {}) {
    if (!open) return null;
    const close = () => onClose && onClose();
    const isSwitching = !!(switching || isLoggedIn);
    const title = firstVisit ? 'Choose your key' : isSwitching ? 'Switch identity' : 'Sign in';
    const modes = firstVisit ? [
        { id: 'import', label: 'Import key' },
        { id: 'generate', label: 'Make a new key' },
        { id: 'extension', label: 'Extension' },
    ] : [
        { id: 'extension', label: 'Extension' },
        { id: 'generate', label: 'Generate' },
        { id: 'import', label: 'Import key' },
    ];
    let nsec = '';
    const body = () => {
        if (mode === 'generate') {
            return [
                h('p', { class: 'ov-auth-hint' }, firstVisit ? 'Make a new key. It is saved only in this browser: back it up after.' : isSwitching ? "Create a brand-new key. This replaces the one you're using now." : 'Create a fresh Nostr identity. Back up the key after.'),
                h('button', { type: 'button', class: 'ov-auth-primary', disabled: busy ? true : null,
                    onclick: () => onGenerate && onGenerate() }, busy ? 'Working…' : 'Generate new key'),
            ];
        }
        if (mode === 'import') {
            return [
                h('p', { class: 'ov-auth-hint' }, 'Paste your secret key: nsec1… or the 64 hex characters.' + (firstVisit ? ' Your servers and synced settings come back with it.' : '')),
                h('input', {
                    type: 'password', class: 'ov-auth-input', placeholder: 'nsec1… or 64-character hex',
                    'aria-label': 'secret key', disabled: busy ? true : null,
                    oninput: (e) => { nsec = e.target.value; },
                    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); onImport && onImport(nsec); } },
                }),
                h('button', { type: 'button', class: 'ov-auth-primary', disabled: busy ? true : null,
                    onclick: () => onImport && onImport(nsec) }, busy ? 'Working…' : 'Import'),
            ];
        }
        return [
            h('p', { class: 'ov-auth-hint' }, 'Use a browser extension (Alby, nos2x). It keeps your key, so nothing is stored here.'),
            h('button', { type: 'button', class: 'ov-auth-primary', disabled: busy ? true : null,
                onclick: () => onConnectExtension && onConnectExtension() }, busy ? 'Connecting…' : 'Connect extension'),
        ];
    };
    return h('div', {
        class: 'ov-auth-backdrop', role: 'presentation',
        ref: (el) => {
            if (!el || el._ovAuth) return; el._ovAuth = true;
            el.addEventListener('mousedown', (e) => {
                const panel = el.querySelector('.ov-auth-panel');
                if (panel && !panel.contains(e.target)) close();
            });
        },
    },
        h('div', {
            class: 'ov-auth-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1',
            onkeydown: (e) => {
                if (e.key === 'Escape') { e.preventDefault(); close(); return; }
                const root = e.currentTarget;
                if (root) trapTab(root, e, true);
            },
            ref: (el) => {
                if (el._ovAuthFocus) return;
                el._ovAuthFocus = true;
                setTimeout(() => {
                    const target = el.querySelector(FOCUSABLE_SEL);
                    if (target) target.focus();
                    else el.focus();
                }, 0);
            },
        },
            h('div', { class: 'ov-auth-head' },
                h('h2', { class: 'ov-auth-title' }, title),
                h('button', { type: 'button', class: 'ov-auth-x ov-stgs-close', 'aria-label': 'close', onclick: close }, Icon('x'))
            ),
            firstVisit ? h('p', { class: 'ov-auth-hint' }, 'zellous keeps no account: your key is your identity. Import the key you already use, or make a new one. Nothing is made until you choose.') : null,
            h('div', { class: 'ov-auth-tabs', role: 'tablist',
                onkeydown: (e) => {
                    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                    const panel = e.currentTarget.closest('.ov-auth-panel');
                    const tabs = panel ? [...panel.querySelectorAll('.ov-auth-tab')] : [];
                    if (!tabs.length) return;
                    const idx = tabs.indexOf(document.activeElement);
                    if (idx < 0) return;
                    e.preventDefault();
                    const next = e.key === 'ArrowRight' ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
                    tabs[next].focus();
                    onModeChange && onModeChange(modes[next].id);
                },
            },
                ...modes.map(m => h('button', {
                    type: 'button', role: 'tab', key: 'am-' + m.id,
                    id: 'ov-auth-tab-' + m.id,
                    class: 'ov-auth-tab' + (m.id === mode ? ' is-active' : ''),
                    'aria-selected': m.id === mode ? 'true' : 'false',
                    'aria-controls': 'ov-auth-panel',
                    onclick: () => onModeChange && onModeChange(m.id),
                }, m.label))
            ),
            h('div', { class: 'ov-auth-body', id: 'ov-auth-panel', role: 'tabpanel',
                'aria-labelledby': 'ov-auth-tab-' + mode }, ...body()),
            error ? h('div', { class: 'ov-auth-error', role: 'alert' }, String(error)) : null
        )
    );
}

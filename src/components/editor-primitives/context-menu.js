
import * as webjsx from '../../../vendor/webjsx/index.js';
const h = webjsx.createElement;

const read = (x) => (typeof x === 'function' ? x() : x);
const FOCUSABLE = '[data-ix]';

export function ContextMenu({ items = [], anchor = { x: 0, y: 0 }, title = '', trail = [], onTrail, onClose } = {}) {
    let rootEl = null;
    const close = () => { if (onClose) onClose(); };
    const open = trail.reduce((at, ix) => (at.list[ix] && at.list[ix].items ? { list: at.list[ix].items, title: at.list[ix].label } : at), { list: items, title });
    const nested = trail.length > 0;
    const drill = (ix) => { if (onTrail) onTrail([...trail, ix]); };
    const back = () => { if (onTrail) onTrail(trail.slice(0, -1)); };
    const select = (it, ix) => {
        if (it.disabled || it.separator) return;
        if (it.items) { drill(ix); return; }
        if (it.onSelect) it.onSelect();
        if (!it.keepOpen) close();
    };
    const onKey = (e) => {
        const all = rootEl ? [...rootEl.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled) : [];
        const active = document.activeElement;
        const idx = all.indexOf(active);
        const ranged = active && active.type === 'range';
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (nested) back(); else close(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); (all[(idx + 1) % all.length] || all[0])?.focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); (all[(idx - 1 + all.length) % all.length] || all[0])?.focus(); }
        else if (e.key === 'ArrowRight' && !ranged && active?.getAttribute('aria-haspopup')) { e.preventDefault(); active.click(); }
        else if (e.key === 'ArrowLeft' && !ranged && nested) { e.preventDefault(); back(); }
        else if (e.key === 'Home') { e.preventDefault(); all[0]?.focus(); }
        else if (e.key === 'End') { e.preventDefault(); all[all.length - 1]?.focus(); }
        else if (e.key === 'Tab') { e.preventDefault(); close(); }
    };
    const row = (it, i) => {
        if (it.separator) return h('div', { key: 'sep' + i, class: 'ds-ep-ctxmenu-sep', role: 'separator' });
        if (it.note) return h('div', { key: 'note' + i, class: 'ds-ep-ctxmenu-note', role: 'note' }, read(it.note));
        if (it.slider) {
            const value = read(it.value);
            const shown = (v) => (it.format ? it.format(v) : String(v));
            return h('label', { key: 'slide' + i, class: 'ds-ep-ctxmenu-slider' },
                h('span', { class: 'ds-ep-ctxmenu-label' }, it.label),
                h('input', { type: 'range', 'data-ix': String(i), 'aria-label': it.label, 'aria-valuetext': shown(value), min: String(it.min), max: String(it.max), step: String(it.step || 1), value: String(value), oninput: (e) => { const v = Number(e.target.value); e.target.setAttribute('aria-valuetext', shown(v)); e.target.nextElementSibling.textContent = shown(v); if (it.onInput) it.onInput(v); } }),
                h('span', { class: 'ds-ep-ctxmenu-value', 'aria-hidden': 'true' }, shown(value)));
        }
        const checkable = it.checked !== undefined;
        const checked = checkable && !!read(it.checked);
        return h('button', {
            key: 'item' + i, type: 'button', role: checkable ? 'menuitemcheckbox' : 'menuitem',
            'data-ix': String(i),
            'aria-checked': checkable ? String(checked) : null,
            'aria-haspopup': it.items ? 'menu' : null,
            class: 'ds-ep-ctxmenu-item' + (it.danger ? ' danger' : '') + (it.disabled ? ' disabled' : ''),
            disabled: it.disabled ? 'disabled' : null,
            onclick: (e) => { e.stopPropagation(); select(it, i); },
        },
            it.icon != null ? h('span', { class: 'ds-ep-ctxmenu-icon' }, it.icon) : null,
            h('span', { class: 'ds-ep-ctxmenu-label' }, it.label),
            checkable ? h('span', { class: 'ds-ep-ctxmenu-check', 'aria-hidden': 'true' }, checked ? '\u2713' : '') : null,
            it.items ? h('span', { class: 'ds-ep-ctxmenu-more', 'aria-hidden': 'true' }, '\u203a') : null);
    };
    return h('div', {
        class: 'ds-ep-ctxmenu-backdrop',
        onmousedown: (e) => { if (e.target === e.currentTarget) close(); },
        oncontextmenu: (e) => { e.preventDefault(); if (e.target === e.currentTarget) close(); },
    },
        h('div', {
            key: 'menu:' + trail.join('.'),
            class: 'ds-ep-ctxmenu',
            role: 'menu',
            'aria-label': open.title || 'actions',
            tabindex: '-1',
            onkeydown: onKey,
            ref: (el) => {
                if (!el) {
                    if (rootEl && rootEl._dsCtxClampOff) { rootEl._dsCtxClampOff(); }
                    rootEl = null;
                    return;
                }
                rootEl = el;
                if (el._dsCtxClampOff) return;
                const ax = anchor.x || 0, ay = anchor.y || 0;
                el.style.left = ax + 'px';
                el.style.top = ay + 'px';
                const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
                const clamp = () => {
                    const vw = window.innerWidth, vh = window.innerHeight;
                    const r = el.getBoundingClientRect();
                    let x = ax, y = ay;
                    if (coarse) {
                        y = ay + 10;
                        if (ay > vh / 2 && ay - r.height >= 4) y = ay - r.height;
                    }
                    if (x + r.width > vw) x = Math.max(4, vw - r.width - 4);
                    if (y + r.height > vh) y = Math.max(4, vh - r.height - 4);
                    el.style.left = x + 'px';
                    el.style.top = y + 'px';
                };
                requestAnimationFrame(clamp);
                window.addEventListener('resize', clamp);
                el._dsCtxClampOff = () => { window.removeEventListener('resize', clamp); el._dsCtxClampOff = null; };
                setTimeout(() => { el.querySelector(FOCUSABLE)?.focus(); }, 0);
            }
        },
            open.title ? h('div', { key: 'title', class: 'ds-ep-ctxmenu-title', 'aria-hidden': 'true' }, open.title) : null,
            nested ? h('button', { key: 'back', type: 'button', role: 'menuitem', 'data-ix': 'back', class: 'ds-ep-ctxmenu-item ds-ep-ctxmenu-back', onclick: (e) => { e.stopPropagation(); back(); } }, h('span', { class: 'ds-ep-ctxmenu-label' }, '\u2039 Back')) : null,
            ...open.list.map(row))
    );
}

export function useContextMenu(targetEl, items, openCb) {
    if (!targetEl) return () => {};
    let touchTimer = null, lastOpen = 0;
    const open = (x, y) => {
        if (Date.now() - lastOpen < 700) return;
        lastOpen = Date.now();
        if (openCb) openCb({ x, y, items });
    };
    const onCtx = (e) => { e.preventDefault(); open(e.clientX, e.clientY); };
    const onTouchStart = (e) => {
        const t = e.touches && e.touches[0]; if (!t) return;
        touchTimer = setTimeout(() => { touchTimer = null; open(t.clientX, t.clientY); }, 500);
    };
    const cancel = () => { if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; } };
    targetEl.addEventListener('contextmenu', onCtx);
    targetEl.addEventListener('touchstart', onTouchStart, { passive: true });
    targetEl.addEventListener('touchmove', cancel, { passive: true });
    targetEl.addEventListener('touchend', cancel);
    targetEl.addEventListener('touchcancel', cancel);
    return () => {
        targetEl.removeEventListener('contextmenu', onCtx);
        targetEl.removeEventListener('touchstart', onTouchStart);
        targetEl.removeEventListener('touchmove', cancel);
        targetEl.removeEventListener('touchend', cancel);
        targetEl.removeEventListener('touchcancel', cancel);
        cancel();
    };
}

import { longPress } from './long-press.js';

const anchorOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + Math.min(16, r.width / 2), r.bottom]; };

export const menuPoint = (e, el = e.currentTarget) => (e.clientX || e.clientY ? [e.clientX, e.clientY] : anchorOf(el));

const byTouch = (e) => (e.pointerType ? e.pointerType !== 'mouse' : window.matchMedia('(hover: none)').matches);

export const fromTouchHold = (e) => !!(e.clientX || e.clientY) && byTouch(e);

export function menuTrigger(open) {
    if (!open) return {};
    let held = null;
    const hold = longPress(() => open(...anchorOf(held)));
    return {
        ...hold,
        onpointerdown: (e) => { if (e.pointerType === 'touch') e.stopPropagation(); held = e.currentTarget; hold.onpointerdown(e); },
        oncontextmenu: (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!fromTouchHold(e)) open(...menuPoint(e));
        },
    };
}

export function installMenuKey(root) {
    root.addEventListener('keydown', (e) => {
        if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
        e.preventDefault();
        e.target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    });
}

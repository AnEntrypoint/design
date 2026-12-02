const HOLD_MS = 450;
const DRIFT_PX = 10;
const CLICK_AFTER_MS = 400;

const swallow = (e) => { e.preventDefault(); e.stopPropagation(); };

const release = (el) => {
    const held = el._dsHold;
    if (!held) return;
    clearTimeout(held.timer);
    el._dsHold = null;
    if (!held.fired) return;
    for (const type of ['mousedown', 'click']) {
        document.addEventListener(type, swallow, { capture: true, once: true });
        setTimeout(() => document.removeEventListener(type, swallow, true), CLICK_AFTER_MS);
    }
};

let dismissing = false;
const dismissTapped = (e) => {
    document.querySelectorAll('.ds-g3-tapped').forEach((x) => { if (!x.contains(e.target)) x.classList.remove('ds-g3-tapped'); });
};

export function longPress(onHold) {
    if (!onHold) return {};
    if (!dismissing) { dismissing = true; document.addEventListener('pointerdown', dismissTapped, true); }
    return {
        onpointerdown: (e) => {
            const inner = e.target.closest && e.target.closest('a,button,input,textarea,video,audio');
            if (e.pointerType !== 'touch' || (inner && inner !== e.currentTarget)) return;
            const el = e.currentTarget;
            const held = { x: e.clientX, y: e.clientY, fired: false };
            held.timer = setTimeout(() => { held.fired = true; document.querySelectorAll('.ds-g3-tapped').forEach((x) => x.classList.remove('ds-g3-tapped')); onHold(); }, HOLD_MS);
            el._dsHold = held;
        },
        onpointermove: (e) => {
            const held = e.currentTarget._dsHold;
            if (held && !held.fired && Math.hypot(e.clientX - held.x, e.clientY - held.y) > DRIFT_PX) release(e.currentTarget);
        },
        onpointerup: (e) => release(e.currentTarget),
        onpointercancel: (e) => release(e.currentTarget),
        oncontextmenu: (e) => { if (window.matchMedia('(hover: none)').matches) e.preventDefault(); },
    };
}

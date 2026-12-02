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
    document.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', swallow, true), CLICK_AFTER_MS);
};

export function longPress(onHold) {
    if (!onHold) return {};
    return {
        onpointerdown: (e) => {
            if (e.pointerType !== 'touch' || (e.target.closest && e.target.closest('a,button,input,textarea,video,audio'))) return;
            const el = e.currentTarget;
            const held = { x: e.clientX, y: e.clientY, fired: false };
            held.timer = setTimeout(() => { held.fired = true; el.classList.add('ds-g3-tapped'); onHold(); }, HOLD_MS);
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

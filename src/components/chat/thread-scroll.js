export function hasSelectionInside(el) {
    const sel = typeof document !== 'undefined' && document.getSelection ? document.getSelection() : null;
    return !!(sel && !sel.isCollapsed && sel.anchorNode && el && el.contains(sel.anchorNode));
}

const STICK_THRESHOLD_PX = 80;
const ROWS = '.ds-g3-msg, .chat-msg';
const LOOKAHEAD_PX = 240;
const AUTO_LOAD_GAP_MS = 600;

function loadWhenNearTop(el, state) {
    if (el.scrollTop > LOOKAHEAD_PX) return;
    if (!el.querySelector('.ds-g3-older-btn') || Date.now() - (state.askedAt || 0) < AUTO_LOAD_GAP_MS) return;
    state.askedAt = Date.now();
    el.dispatchEvent(new CustomEvent('ds-load-older', { bubbles: true }));
}

function anchorOf(el) {
    const top = el.getBoundingClientRect().top;
    for (const node of el.querySelectorAll(ROWS)) {
        const box = node.getBoundingClientRect();
        if (box.bottom > top) return { node, offset: box.top - top, first: el.querySelector(ROWS) };
    }
    return null;
}

export function makeThreadAutoScroll(getCount, onUpdate) {
    return (el) => {
        if (!el) return;
        if (el._dsAutoScroll) {
            el._dsAutoScroll.getCount = getCount;
            el._dsAutoScroll.onUpdate = onUpdate || null;
            return;
        }
        const state = { getCount, onUpdate: onUpdate || null, stick: true, pending: 0, last: Number(getCount()) || 0 };
        el._dsAutoScroll = state;
        let told = true;
        const notify = () => {
            if (state.stick !== told) { told = state.stick; el.dispatchEvent(new CustomEvent('ds-thread-stick', { bubbles: true, detail: { stick: state.stick } })); }
            if (state.onUpdate) state.onUpdate(state);
        };
        const toBottom = () => { el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }); };
        state.toBottom = toBottom;
        let anchor = null;
        const keepPlace = () => {
            if (state.stick || !anchor || !anchor.node.isConnected) return;
            const moved = anchor.node.getBoundingClientRect().top - el.getBoundingClientRect().top - anchor.offset;
            if (Math.abs(moved) > 1) el.scrollTo({ top: el.scrollTop + moved, behavior: 'instant' });
        };
        const onScroll = () => {
            const stick = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD_PX;
            const changed = stick !== state.stick;
            state.stick = stick;
            if (stick) state.pending = 0;
            anchor = stick ? null : anchorOf(el);
            loadWhenNearTop(el, state);
            if (changed || !stick) notify();
        };
        const onMutate = () => {
            const count = Number(state.getCount()) || 0;
            const prepended = !!anchor && !!anchor.first && anchor.first.isConnected && el.querySelector(ROWS) !== anchor.first;
            keepPlace();
            if (count < state.last) { state.stick = true; state.pending = 0; }
            else if (count > state.last && !state.stick && !prepended) state.pending += count - state.last;
            anchor = state.stick ? null : anchorOf(el);
            requestAnimationFrame(() => { if (el.isConnected) loadWhenNearTop(el, state); });
            state.last = count;
            notify();
            if (!state.stick || hasSelectionInside(el) || el.querySelector('[data-ds-float]')) return;
            toBottom();
        };
        const onReveal = (e) => {
            e.target.scrollIntoView({ block: 'center', behavior: 'instant' });
            state.stick = false;
            anchor = anchorOf(el);
            notify();
        };
        el.addEventListener('ds-reveal', onReveal);
        el.addEventListener('scroll', onScroll, { passive: true });
        el.addEventListener('load', onMutate, true);
        el.addEventListener('loadedmetadata', onMutate, true);
        const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (state.stick && !el.querySelector('[data-ds-float]')) toBottom(); }) : null;
        if (ro) ro.observe(el);
        const mo = new MutationObserver(onMutate);
        mo.observe(el, { childList: true, subtree: true });
        toBottom();
        return () => { mo.disconnect(); if (ro) ro.disconnect(); el.removeEventListener('scroll', onScroll); el.removeEventListener('ds-reveal', onReveal); el.removeEventListener('load', onMutate, true); el.removeEventListener('loadedmetadata', onMutate, true); el._dsAutoScroll = null; };
    };
}

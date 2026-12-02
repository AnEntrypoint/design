import { OVERLAY_OPEN } from './overlay-state.js';

const EDGE_PX = 32;
const TRAVEL_PX = 60;
const SWIPE_MS = 600;
const SLOPE = 0.7;

export function installTouch(app) {
    const { root, get, A, st } = app;
    let from = null;
    root.addEventListener('touchstart', (e) => {
        const t = e.touches.length === 1 ? e.touches[0] : null;
        from = t ? { x: t.clientX, y: t.clientY, at: Date.now(), scroller: !!(e.target.closest && e.target.closest('input[type=range],pre,table')) } : null;
    }, { passive: true });
    root.addEventListener('touchend', (e) => {
        const start = from;
        from = null;
        if (!start || start.scroller || !st.isNarrowViewport || Date.now() - start.at > SWIPE_MS) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - start.x;
        if (Math.abs(dx) < TRAVEL_PX || Math.abs(t.clientY - start.y) > Math.abs(dx) * SLOPE) return;
        const s = get();
        if (s.mobileMenuOpen) { if (dx < 0 && A.closeMobileMenu) A.closeMobileMenu(); return; }
        if (s.memberListOpen) { if (dx > 0 && A.toggleMembers) A.toggleMembers(); return; }
        if (root.querySelector(OVERLAY_OPEN)) return;
        if (dx > 0 && start.x <= EDGE_PX && A.openMobileMenu) A.openMobileMenu();
        else if (dx < 0 && start.x >= window.innerWidth - EDGE_PX && A.toggleMembers) A.toggleMembers();
    }, { passive: true });
}

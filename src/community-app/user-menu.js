import { openProfileFor } from './profile-open.js';

export function createUserMenu(app) {
    const { root, get, A, st } = app;
    if (!A.userMenu) return null;
    const memberByName = (s, name) => (s.memberCategories || []).flatMap((c) => c.members || []).find((m) => m.name === name) || (s.mentionPeople || []).find((p) => p && p.name === name);
    const putDrawersAway = () => { const s = get(); if (s.mobileMenuOpen && A.closeMobileMenu) A.closeMobileMenu(); if (s.memberListOpen && A.toggleMembers && window.matchMedia('(max-width: 900px)').matches) A.toggleMembers(); };
    const open = (ref, x, y, opener) => {
        const s = get();
        const id = String(ref.id || '');
        if (!id && !ref.guest) return;
        const back = opener || document.activeElement;
        const profile = () => openProfileFor(app, get(), id, ref.name);
        const extra = {
            profile: ref.guest || !id ? null : profile,
            message: ref.guest || !id || !A.selectDm ? null : () => { if (A.goHome) A.goHome(); A.selectDm(id); if (A.closeMobileMenu) A.closeMobileMenu(); },
            note: ref.guest || !id || id === String(s.userId) ? null : () => { profile(); requestAnimationFrame(() => { const box = root.querySelector('.ds-g3-pc-note'); if (box) { box.scrollIntoView({ block: 'center' }); box.focus(); } }); },
            mention: s.homeMode || !A.setInput ? null : () => { putDrawersAway(); const now = String(get().chatInputValue || ''); A.setInput(now + (now && !/\s$/.test(now) ? ' ' : '') + '@' + ref.name + ' '); requestAnimationFrame(() => root.querySelector('.ds-g3-comp textarea')?.focus()); },
            pin: ref.videoKey ? { on: st.pinnedVideo === ref.videoKey, toggle: () => { st.pinnedVideo = st.pinnedVideo === ref.videoKey ? null : ref.videoKey; app.render(); } } : null,
            fullscreen: ref.videoKey && A.videoFullscreen ? () => { const el = root.querySelector('video[data-video-peer="' + CSS.escape(String(ref.videoKey)) + '"]'); if (el) A.videoFullscreen(el.closest('.ds-g3-vtile') || el); } : null,
        };
        st.card = { ...st.card, open: false };
        if (ref.guest) ref = { ...ref, bridges: [...new Set(Object.values(get().voiceBridgeKeys || {}).flat())] };
        st.menuReturn = back;
        A.userMenu(ref, x, y, extra);
        app.render();
    };
    const mentionAt = (e) => {
        const el = e.target.closest && e.target.closest('.ds-g3-mention');
        if (!el) return;
        const found = memberByName(get(), String(el.textContent || '').replace(/^@/, ''));
        const id = found && (found.identity || found.pubkey);
        if (!id) return;
        e.preventDefault();
        e.stopPropagation();
        const r = el.getBoundingClientRect();
        open({ id, name: found.name, source: 'mention' }, e.clientX || r.left, e.clientY || r.bottom, el);
    };
    root.addEventListener('click', mentionAt, true);
    root.addEventListener('contextmenu', mentionAt, true);
    root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') mentionAt(e); }, true);
    return open;
}

import { withGuests } from './voice-guests.js';
import { inkStyle } from '../components/game3-ink.js';
import { Game3LinkBars, Game3PeerButton, Game3PeerControls } from '../components/game3-voice-peer.js';
import * as webjsx from '../../vendor/webjsx/index.js';
import { Icon } from '../components/shell.js';
import { channelType, railGroups, groupOf, surfaceForChannel, railSections, railSurfaces, menuSurfaces } from '../modules/index.js';
import { game3AvatarBg, game3AvInitial } from '../components/game3-hue.js';
import { Game3ServerMenu } from '../components/game3-server-menu.js';
import { attempt } from '../best-effort.js';
import { longPress } from '../components/long-press.js';
import { menuTrigger, menuPoint, fromTouchHold } from '../components/menu-trigger.js';

const h = webjsx.createElement;

export const channelIcon = (c) => ((surfaceForChannel(c) || {}).icon) || channelType(c.type).icon;

const serverAbbr = (sv) => {
    if (sv.abbr) return sv.abbr;
    const words = String(sv.name || '?').trim().split(/\s+/).filter(Boolean);
    return words.map((w) => [...w][0]).join('').slice(0, 3).toUpperCase() || '?';
};

const brokenLogos = new Set();
const logoUrl = (sv) => (!sv._home && /^https:\/\//.test(sv.icon || '') && !brokenLogos.has(sv.icon)) ? sv.icon : '';

export function createRail(app) {
    const { root, get, A, initial, formatTime, st } = app;
    const render = () => app.render();
    const serverLogo = (url) => h('img', { class: 'ca-rail-logo', src: url, alt: '', referrerpolicy: 'no-referrer', loading: 'lazy', decoding: 'async', onerror: () => { brokenLogos.add(url); render(); } });

    const railServerAdd = (s) => (A.openServerCreate)
        ? h('a', { href: '#', class: 'ca-rail-server-add', title: 'Create a server', 'aria-label': 'create a server', onclick: (e) => { e.preventDefault(); A.openServerCreate(); } }, Icon('ref-plus', { size: 24 }))
        : null;
    const railServerExplore = (s) => (A.explore)
        ? h('a', { href: '#', class: 'ca-rail-server-explore', title: 'Find new servers to join', 'aria-label': 'find new servers to join', onclick: (e) => { e.preventDefault(); A.explore(); } }, Icon('ref-compass', { size: 24 }))
        : null;
    const railServersView = (s) => {
        const servers = s.servers || [];
        if (!servers.length && !A.createOrJoinServer) return null;
        return h('div', { key: 'servers', class: 'ca-rail-servers' },
            railServerPill({ name: 'home', _home: true, pingCount: s.homeUnread || 0 }, s),
            h('div', { class: 'ca-rail-sep', 'aria-hidden': 'true' }),
            ...servers.map(sv => railServerPill(sv, s)),
            railServerAdd(s), railServerExplore(s));
    };

    const railServerHead = (s) => {
        const sv = (s.servers || []).find((x) => x.id === s.currentServerId);
        return h('div', { class: 'shead', role: 'button', tabindex: '0', 'aria-haspopup': 'menu', 'aria-expanded': st.serverMenuOpen ? 'true' : 'false', onclick: () => { st.serverMenuOpen = !st.serverMenuOpen; render(); } }, h('span', {}, sv ? sv.name : 'home'), Icon('ref-chevron', { size: 18 }));
    };
    const serverMenuItems = (s) => {
        const owner = !!s.canManage;
        const out = [];
        if (s.serverSettings && A.openServerSettings) out.push({ label: 'Server Settings', icon: 'ref-gear', onClick: () => A.openServerSettings() });
        else if (s.discovery && s.canManage && s.currentServerId && A.openGamePrefs) out.push({ label: 'Server Settings', icon: 'ref-gear', onClick: () => { if (A.setGamePrefTab) A.setGamePrefTab('discovery'); A.openGamePrefs(); } });
        if (owner && A.createChannel) out.push({ label: 'Create Channel', icon: 'ref-plus', onClick: () => A.createChannel('text') });
        if (owner && A.createCategory) out.push({ label: 'Create Category', icon: 'ref-plus', onClick: () => A.createCategory() });
        if (out.length) out.push({ divider: true });
        const curServer = (s.servers || []).find((x) => x.id === s.currentServerId) || {};
        const inviteItem = A.inviteToServer && s.currentServerId ? { label: 'Invite People', icon: 'ref-invite', color: 'var(--g3-invite-text)', onClick: () => A.inviteToServer() } : null;
        if (inviteItem && !curServer.isPublic) out.push(inviteItem);
        if (A.openSurface && s.currentServerId) out.push({ label: 'Recap What I Missed', hint: '👋', onClick: () => A.openSurface('recap') });
        if (A.markAllRead && s.currentServerId) out.push({ label: 'Mark As Read', hint: '✓', onClick: () => A.markAllRead() });
        out.push({ label: 'Quick Switcher', hint: 'Ctrl P', onClick: () => { st.switcher = { open: true, q: '' }; render(); setTimeout(() => { const i = root.querySelector('.ds-g3-swin'); if (i) i.focus(); }, 0); } });
        if (A.toggleMuteChannel) out.push({ label: (s.mutedChannel ? 'Unmute' : 'Mute') + ' #' + (((s.currentChannel || {}).name) || 'general'), icon: 'ref-belloff', onClick: () => A.toggleMuteChannel() });
        if (A.muteServer && s.currentServerId) {
            if (s.serverMutedUntil) out.push({ label: 'Unmute Server', hint: s.serverMutedLabel || '', icon: 'ref-belloff', onClick: () => A.muteServer(0) });
            else for (const [label, span] of [['Mute Server for 1 hour', '1h'], ['Mute Server for 8 hours', '8h'], ['Mute Server until tomorrow', 'tomorrow'], ['Mute Server until I turn it off', 'forever']]) out.push({ label, icon: 'ref-belloff', onClick: () => A.muteServer(span) });
        }
        if (A.explore) out.push({ label: 'Discover Servers', icon: 'ref-compass', onClick: () => A.explore() });
        out.push({ divider: true });
        if (A.openGamePrefs) out.push({ label: 'User Settings', icon: 'ref-gear', onClick: () => A.openGamePrefs() });
        const zellousItems = [];
        if (inviteItem && curServer.isPublic) zellousItems.push({ ...inviteItem, surface: 'invite' });
        if (A.openSurface && s.currentServerId) menuSurfaces().forEach((x) => zellousItems.push({ label: x.menu.label, icon: x.menu.icon, surface: x.id, onClick: () => A.openSurface(x.id) }));
        railSections().forEach((r) => { const it = r.menuItem && s.currentServerId ? r.menuItem({ s, A }) : null; if (it) zellousItems.push({ ...it, surface: r.id }); });
        if (zellousItems.length) out.push(...zellousItems);
        if (!owner && A.leaveServer && s.currentServerId && !curServer.isPublic) out.push({ divider: true }, { label: 'Leave Server', color: 'var(--g3-bad-text)', icon: 'ref-door', onClick: () => A.leaveServer() });
        return out;
    };
    const collapsedCats = attempt(() => new Set(JSON.parse(localStorage.getItem('ds-ca-collapsed') || '[]')), new Set());
    const toggleCat = (key) => { if (collapsedCats.has(key)) collapsedCats.delete(key); else collapsedCats.add(key); attempt(() => localStorage.setItem('ds-ca-collapsed', JSON.stringify([...collapsedCats]))); render(); };
    const bareId = (id) => String(id == null ? '' : id).replace(/^room-/, '');
    const underParents = (list) => {
        const ids = new Set(list.map((c) => c.id));
        const child = (c) => !!c.parentChannelId && ids.has(c.parentChannelId);
        return list.filter((c) => !child(c)).flatMap((p) => [p, ...list.filter((c) => child(c) && c.parentChannelId === p.id)]);
    };
    const groupFor = (c, list) => groupOf((c.parentChannelId && list.find((p) => p.id === c.parentChannelId)) || c);
    const categoryLayout = (s) => {
        const cats = (s.categories || []).filter((k) => k && k.id != null);
        if (!cats.some((k) => k.id !== 'general' && k.id !== 'voice')) return null;
        const ids = new Set(cats.map((k) => bareId(k.id)));
        const byPos = (a, b) => (a.position || 0) - (b.position || 0);
        const chans = underParents([...(s.channels || [])].filter((c) => c.type !== 'category' && (c.categoryId || !ids.has(bareId(c.id)))).sort(byPos));
        const groups = [...cats].sort(byPos).map((cat) => ({ cat, list: chans.filter((c) => c.categoryId != null && bareId(c.categoryId) === bareId(cat.id)) })).filter((g) => g.list.length || s.canManage);
        const loose = chans.filter((c) => !groups.some((g) => g.list.includes(c)));
        return { groups, loose };
    };
    const categoryMenu = (s, id) => {
        if (!A.categoryContext) return {};
        const open = (x, y) => { const el = root.querySelector('.cat-header[data-category="' + CSS.escape(String(id)) + '"]'); const r = el && el.getBoundingClientRect(); if (r) A.categoryContext(id, x || r.left + 16, y || r.bottom); };
        return { ...longPress(() => open()), oncontextmenu: (e) => { e.preventDefault(); if (!fromTouchHold(e)) open(e.clientX, e.clientY); } };
    };
    const railCategory = (s, g, cur) => {
        const key = s.currentServerId + ':' + g.cat.id;
        const closed = collapsedCats.has(key);
        const head = h('div', { key: 'cat' + g.cat.id, class: 'group group-header cat-header' + (closed ? ' collapsed' : ''), role: 'button', tabindex: '0', 'aria-expanded': closed ? 'false' : 'true', 'data-category': String(g.cat.id), onclick: () => toggleCat(key), ...categoryMenu(s, g.cat.id), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCat(key); } } },
            h('span', {}, Icon('chevron-down-fill', { size: 12 }), String(g.cat.name || g.cat.id)));
        const shown = closed ? g.list.filter((c) => c.id === cur.id) : g.list;
        return [head, ...shown.flatMap((c) => { const v = groupOf(c) === 'voice'; return [railPill(c, cur, v, s), ...vuRowsFor(c, v, s)]; })];
    };
    const occupantsFor = (c, isVoice, s) => {
        if (!isVoice) return [];
        if (s.voiceConnected && s.voiceChannelName === c.name) return withGuests((s.voiceParticipants || []).map((p) => ({ key: p.key, id: p.identity || p.id || '', name: p.name || p.identity || '', speaking: !!p.speaking, muted: !!p.muted, pubkey: p.isLocal ? null : p.pubkey || null, volume: p.volume, localMuted: !!p.localMuted, link: p.link || null })), s, c);
        return ((s.voiceOccupants || {})[c.id] || []).map((p) => ({ id: p.id, name: p.name, speaking: !!p.speaking, muted: !!p.muted, avatar: p.avatar || '', via: p.via || '', deafened: !!p.deafened }));
    };
    const peerExtras = (p) => {
        if (!p.pubkey || !A.voicePeerVolume) return [];
        const id = 'rail:' + p.pubkey;
        return [Game3LinkBars({ key: 'link', link: p.link }), Game3PeerButton({ key: 'peerbtn', name: p.name, muted: p.localMuted, open: st.peerFor === id, onToggle: () => { st.peerFor = st.peerFor === id ? null : id; render(); } })];
    };
    const peerRowControls = (c, p) => (p.pubkey && st.peerFor === 'rail:' + p.pubkey
        ? [Game3PeerControls({ key: 'vuctl' + c.id + p.pubkey, name: p.name, volume: p.volume, muted: p.localMuted, onVolume: (v) => A.voicePeerVolume(p.pubkey, v), onMute: (on) => A.voicePeerMute(p.pubkey, on) })]
        : []);
    const occupantMenu = (s, p) => (app.userMenu ? menuTrigger((x, y) => app.userMenu({ id: p.via === 'discord' ? '' : String(p.pubkey || (p.key === 'local' ? s.userId : p.id)), name: p.name, guest: p.via === 'discord', source: 'voice' }, x, y)) : {});
    const vuRowsFor = (c, isVoice, s) => occupantsFor(c, isVoice, s).flatMap((p, i) => [h('div', { tabindex: '0', ...occupantMenu(s, p), key: 'vu' + c.id + (p.id || i), class: 'vu' + (p.speaking ? ' talk' : '') + (p.via === 'discord' ? ' via-discord' : ''), 'data-via': p.via === 'discord' ? 'discord' : null }, p.via === 'discord' && p.avatar ? h('img', { class: 'ds-g3-vu-av ds-g3-vu-img', src: p.avatar, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : h('span', { class: 'ds-g3-vu-av', 'aria-hidden': 'true' }, String(p.name || '?').trim().slice(0, 1).toUpperCase()), h('span', { class: 'ds-g3-vu-nm', title: p.name || '' }, p.name), p.via === 'discord' ? h('span', { class: 'ds-g3-vu-via', title: 'in Discord' }, 'Discord') : null, h('span', { class: 'mo', 'aria-label': 'muted', style: p.muted ? null : 'display:none' }, Icon('g3-micoff', { size: 14 })), ...peerExtras(p)), ...peerRowControls(c, p)]);
    const railGroup = (label, s, list, cur, isVoice, createType) => {
        const menu = A.categoryContext && list.length ? { tabindex: '0', 'data-group': label, ...menuTrigger((x, y) => A.categoryContext('group:' + label, x, y, { name: label, channelIds: list.map((c) => c.id), createType })) } : {};
        const head = h('div', { class: 'group group-header', ...menu },
            h('span', {}, Icon('chevron-down-fill', { size: 12 }), label),
            (s.canManage && A.createChannel && createType)
                ? h('button', { type: 'button', class: 'group-add-btn', 'aria-label': 'create ' + label, title: 'Create ' + label, onclick: (e) => { e.preventDefault(); e.stopPropagation(); A.createChannel(createType); } }, Icon('ref-plus', { size: 13 }))
                : null);
        return [head, ...(list.length ? list.flatMap(c => [railPill(c, cur, isVoice, s), ...vuRowsFor(c, isVoice, s)]) : [h('div', { class: 'rail-empty', role: 'status' }, 'no ' + label + ' yet')])];
    };
    const railSurfaceRows = (s) => railSurfaces().map((x) => x.rail.row({ s, A, h }));
    const railChannelsView = (s, bottom = [], top = []) => {
        if (s.homeMode) return dmRailView(s, bottom, top);
        const channels = underParents([...(s.channels || [])].sort((a, b) => (a.position || 0) - (b.position || 0)));
        const cur = s.currentChannel || {};
        const layout = categoryLayout(s);
        const groupRows = layout ? [...layout.loose.flatMap((c) => { const v = groupOf(c) === 'voice'; return [railPill(c, cur, v, s), ...vuRowsFor(c, v, s)]; }), ...layout.groups.flatMap((g) => railCategory(s, g, cur))] : railGroups().flatMap((g) => { const list = channels.filter((c) => groupFor(c, channels) === g.id); return list.length || g.always ? railGroup(g.label, s, list, cur, g.voice, g.createType) : []; });
        return h('div', { key: 'channels', class: 'ca-rail-channels' },
            ...top,
            railServerHead(s),
            st.serverMenuOpen ? Game3ServerMenu({ items: serverMenuItems(s), onPick: () => { st.serverMenuOpen = false; render(); const head = root.querySelector('.shead'); if (head) head.focus(); } }) : null,
            h('div', { class: 'chans' },
                ...railSurfaceRows(s),
                h('div', { class: 'ds-g3-sep2', 'aria-hidden': 'true' }),
                ...groupRows,
                ...railSections().map((r) => r.mount({ s, A, render, h })).flat().filter(Boolean)),
            ...bottom.filter(Boolean));
    };

    const dmRailView = (s, bottom = [], top = []) => {
        const convos = s.dmConversations || [];
        const items = convos.map((c) => h('a', {
            key: 'dm' + c.id, href: '#', class: 'ds-g3-dmrow' + (s.activeDmPeer === c.id ? ' active' : '') + (c.unread ? ' unread' : ''), 'aria-label': 'conversation with ' + c.name,
            onclick: (e) => { e.preventDefault(); A.selectDm && A.selectDm(c.id); if (A.closeMobileMenu) A.closeMobileMenu(); },
            ...menuTrigger(app.userMenu ? (x, y) => app.userMenu({ id: String(c.id), name: c.name, source: 'dm' }, x, y) : null),
        }, h('span', { class: 'ds-g3-dmav', style: '--ds-g3-av-color:' + game3AvatarBg(c.name, c.id) }, game3AvInitial(initial(c.name), c.id), h('span', { class: 'ds-g3-mdot', style: '--ds-g3-dot-color:' + ({ online: '#23a55a', idle: '#f0b232', dnd: '#f23f43', offline: '#80848e' }[c.status] || '#23a55a'), 'aria-label': c.status || 'online' })), h('span', { class: 'ds-g3-dmname' }, c.name), ...(c.unread ? [h('span', { class: 'ds-g3-badge' }, String(c.unread))] : [])));
        return h('div', { key: 'channels', class: 'ca-rail-channels' },
            ...top,
            h('div', { class: 'shead ds-g3-findbtn', role: 'button', tabindex: '0', onclick: () => { st.switcher = { open: true, q: '' }; render(); setTimeout(() => { const i = root.querySelector('.ds-g3-swin'); if (i) i.focus(); }, 0); } }, h('span', {}, 'Find or start a conversation')),
            h('div', { class: 'chans' },
                h('a', { href: '#', class: s.activeDmPeer ? '' : 'active', onclick: (e) => { e.preventDefault(); A.selectDm && A.selectDm(null); if (A.closeMobileMenu) A.closeMobileMenu(); } }, h('span', { class: 'glyph', 'aria-hidden': 'true' }, Icon('ref-members', { size: 20 })), h('span', {}, 'People here')),
                A.newDm ? h('a', { key: 'newdm', href: '#', class: 'ds-g3-newdm', onclick: (e) => { e.preventDefault(); if (A.closeMobileMenu) A.closeMobileMenu(); A.newDm(); } }, h('span', { class: 'glyph', 'aria-hidden': 'true' }, Icon('ref-plus', { size: 20 })), h('span', {}, 'New message')) : null,
                h('div', { class: 'ds-g3-dmcat' }, 'Direct Messages'),
                ...(items.length ? items : [h('div', { class: 'ds-g3-dmempty', role: 'status' }, 'no DMs yet. Use New message, or Find or start a conversation.')])),
            ...bottom.filter(Boolean));
    };

    const railPill = (c, cur, isVoice, s) => {
        const active = cur.id === c.id;
        const inVoice = isVoice && s.voiceConnected && s.voiceChannelName === c.name;
        const ct = channelType(c.type);
        const glyph = ct.railIcon ? h('span', { class: 'glyph glyph-' + (c.type || 'text'), 'aria-hidden': 'true' }, Icon(ct.railIcon, { size: 20 }))
            : h('span', { class: 'glyph glyph-' + (c.type || 'text'), 'aria-hidden': 'true' }, Icon(channelIcon(c), { size: 20 }));
        const canReorder = !!s.canManage && !!A.reorderChannel && !c.bridged;
        const dropAllowed = () => !!st.railDragId && st.railDragId !== c.id;
        const muted = !!c.muted && !inVoice;
        const pings = muted ? 0 : (c.pingCount || 0);
        return h('a', {
            href: '#', class: [active ? 'active' : '', c.parentChannelId ? 'ds-g3-thread' : '', c.unreadCount && !muted ? 'unread' : '', c.muted ? 'muted' : ''].filter(Boolean).join(' '), 'aria-label': (c.name || c.id) + (inVoice ? ' (in voice)' : '') + (c.bridged ? ', bridge' : '') + (c.nsfw ? ', age-restricted' : ''),
            title: canReorder ? ((c.name || c.id) + ': drag, or hold Alt and press the arrow keys, to reorder') : (c.name || c.id),
            'aria-keyshortcuts': canReorder ? 'Alt+ArrowUp Alt+ArrowDown' : null,
            ...longPress(A.channelContext ? () => { const el = root.querySelector('.ca-rail-channels a[data-channel="' + CSS.escape(String(c.id)) + '"]'); const box = el && el.getBoundingClientRect(); A.channelContext(c.id, box ? box.left + 24 : 24, box ? box.bottom : 96); } : null),
            'data-channel': String(c.id),
            onclick: (e) => { e.preventDefault(); A.switchChannel && A.switchChannel(c); },
            oncontextmenu: (e) => { e.preventDefault(); if (!fromTouchHold(e)) A.channelContext && A.channelContext(c.id, ...menuPoint(e)); },
            draggable: canReorder ? 'true' : null,
            ondragstart: canReorder ? (e) => { st.railDragId = c.id; e.dataTransfer.effectAllowed = 'move'; e.currentTarget.classList.add('rail-dragging'); } : null,
            ondragend: canReorder ? (e) => { st.railDragId = null; e.currentTarget.classList.remove('rail-dragging'); } : null,
            ondragover: canReorder ? (e) => { if (!dropAllowed()) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; e.currentTarget.classList.add('rail-drop'); } : null,
            ondragleave: canReorder ? (e) => { e.currentTarget.classList.remove('rail-drop'); } : null,
            ondrop: canReorder ? (e) => {
                e.preventDefault();
                const src = st.railDragId;
                st.railDragId = null;
                e.currentTarget.classList.remove('rail-drop');
                if (src && src !== c.id) A.reorderChannel(src, c.id);
            } : null,
            onkeydown: canReorder ? (e) => {
                if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
                e.preventDefault();
                A.reorderChannel(c.id, e.key === 'ArrowUp' ? -1 : 1);
            } : null,
        }, glyph, h('span', {}, c.name || c.id),
            c.bridged ? h('span', { class: 'ds-g3-chbridge', 'aria-hidden': 'true' }, 'bridge') : null,
            c.nsfw ? h('span', { class: 'ds-g3-chbridge ds-g3-chage', 'aria-hidden': 'true', title: 'Marked age-restricted' }, '18+') : null,
            ((s.terminal && s.terminal.channels) || []).includes(c.id) ? h('span', { class: 'ds-g3-chbridge ds-g3-chshare', title: 'A terminal is shared here', 'aria-label': 'a terminal is shared here' }, 'terminal') : null,
            c.pingCount && !c.muted ? h('span', { class: 'ds-g3-ping', 'aria-label': c.pingCount + ' mentions' }, String(c.pingCount)) : (c.muted ? h('span', { class: 'ds-g3-mi', 'aria-label': 'muted' }, '\u{1F515}') : null));
    };

    const serverMenu = (id) => {
        if (!A.serverContext) return {};
        const open = (x, y) => { const el = root.querySelector('.ca-rail-servers a[data-server="' + CSS.escape(String(id)) + '"]'); const r = el && el.getBoundingClientRect(); if (r) A.serverContext(id, x || r.left + 16, y || r.bottom); };
        return { ...longPress(() => open()), oncontextmenu: (e) => { e.preventDefault(); if (!fromTouchHold(e)) open(e.clientX, e.clientY); } };
    };
    const railServerPill = (sv, s) => {
        const active = sv._home ? s.homeMode : (!s.homeMode && s.currentServerId === sv.id);
        return h('a', {
            href: '#', class: (sv._home ? 'ca-rail-home ' : '') + (sv.isPublic ? 'ca-rail-public ' : '') + (active ? 'active' : ''), 'aria-label': sv._home ? 'direct messages' : (sv.name || sv.id),
            title: sv._home ? 'Direct Messages' : (sv.name || sv.id),
            style: sv._home ? null : '--sv-color:' + (sv.iconColor || sv.color || 'var(--accent)') + inkStyle(sv.iconColor || sv.color, '--sv-ink'),
            onclick: (e) => { e.preventDefault(); sv._home ? (A.goHome && A.goHome()) : (A.switchServer && A.switchServer(sv.id)); },
            'data-server': sv._home ? null : String(sv.id),
            ...(sv._home ? {} : serverMenu(sv.id)),
        }, h('span', { class: 'glyph', 'aria-hidden': 'true' }, sv._home ? Icon('ref-home', { size: 24 }) : (logoUrl(sv) ? serverLogo(logoUrl(sv)) : serverAbbr(sv))),
            h('span', {}, sv.name || sv.id),
            sv.pingCount ? h('span', { class: 'count', 'aria-label': sv.pingCount + (sv._home ? ' unread direct messages' : ' mentions') }, sv.pingCount > 99 ? '99+' : String(sv.pingCount)) : (sv.unreadCount ? h('span', { class: 'udot', 'aria-label': 'unread messages' }) : null));
    };

    const railOrder = (s) => {
        const layout = categoryLayout(s);
        if (layout) return [...layout.loose, ...layout.groups.flatMap((g) => g.list)];
        const channels = underParents([...(s.channels || [])].sort((a, b) => (a.position || 0) - (b.position || 0)));
        return railGroups().flatMap((g) => channels.filter((c) => groupFor(c, channels) === g.id));
    };

    return { railServersView, railChannelsView, railOrder };
}

import { Icon } from '../components/shell.js';
import * as webjsx from '../../vendor/webjsx/index.js';
import { messageKindFor, messageProps } from '../modules/index.js';
import { Game3Message, isJumbo } from '../components/game3-message.js';
import { game3AvatarBg, game3AvInitial } from '../components/game3-hue.js';
import { Game3DayDivider } from '../components/game3-day.js';
import { Game3SystemLine } from '../components/game3-system.js';
import { Game3NewDivider } from '../components/game3-newdiv.js';
import { Game3NewBar } from '../components/game3-newbar.js';
import { Game3SearchBar, Game3SearchResult, Game3SearchEmpty } from '../components/game3-search.js';
import { EMOJI } from '../game3-data.js';
import { openProfileFor } from './profile-open.js';
import { ignoreFailure } from '../best-effort.js';

const h = webjsx.createElement;

const replyLine = (reference, A, msgs) => {
    const rt = reference.content ? reference : { ...reference, ...(msgs.find((x) => x.id === reference.id) || {}) };
    const found = !!rt.content;
    const name = found ? (rt.username || (rt.userId && A.resolveProfile && A.resolveProfile(rt.userId)) || 'someone') : 'someone';
    return { name, userId: found ? rt.userId : null, found, id: rt.id || null, text: found ? String(rt.content).replace(/\n/g, ' ') : 'original message was deleted' };
};

const WINDOW_ROWS = 300;
const WINDOW_STEP = 100;
const WINDOW_LEAD = 20;

export function createMessages(app) {
    const { root, get, A, initial, formatTime, st } = app;
    const render = () => app.render();

    const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif)(\?|#|$)/i;
    // SVG is a document that can carry script: it is offered as a file and never drawn.
    const isSvg = (mime, url) => /svg/i.test(mime) || /\.svgz?(\?|#|$)/i.test(url);
    const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i;
    const AUDIO_EXT = /\.(mp3|wav|ogg|oga|m4a|flac|opus)(\?|#|$)/i;
    const mediaPartFor = (m) => {
        const trimmed = String(m.content || '').trim();
        const url = m.media && m.media.url ? m.media.url : (/^https?:\/\/\S+$/.test(trimmed) ? trimmed : null);
        if (!url) return null;
        const mime = (m.media && m.media.mime) || '';
        const name = (m.media && m.media.name) || (url.indexOf('blob:') === 0 ? 'attachment' : decodeURIComponent((url.split('?')[0].split('/').pop()) || 'attachment'));
        if (isSvg(mime, url)) return { kind: 'file', src: url, name, size: m.media && m.media.size, kindLabel: 'SVG' };
        if (mime.startsWith('image/') || (!mime && IMAGE_EXT.test(url))) return { kind: 'image', src: url, alt: name };
        if (mime.startsWith('video/') || (!mime && VIDEO_EXT.test(url))) return { kind: 'video', src: url, name };
        if (mime.startsWith('audio/') || (!mime && AUDIO_EXT.test(url))) return { kind: 'audio', src: url, name };
        if (m.media) return { kind: 'file', src: url, name, size: m.media.size, kindLabel: m.media.label || mime.split('/').pop().toUpperCase() };
        return null;
    };
    const asked = new Set();
    const attachmentOf = (m, s = null) => {
        if (!m.media || !m.media.url) return null;
        if (!m.media.attach && String(m.content || '').trim() !== m.media.url) return null;
        const p = mediaPartFor(m);
        if (!p) return null;
        const shown = { kind: p.kind, src: p.src, name: p.name || p.alt, size: p.size, label: p.kindLabel };
        // With the data saver on, what would be fetched just by being drawn waits to be asked for.
        if (!s?.dataSaver || !['image', 'video', 'audio'].includes(p.kind) || asked.has(p.src) || /^(blob|data):/.test(p.src)) return shown;
        return { ...shown, held: () => { asked.add(p.src); render(); } };
    };
    const escapeRe = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const mentionsMe = (text, name) => !!name && new RegExp('(^|\\s)@' + escapeRe(name) + '(?![\\w.-])', 'i').test(String(text || ''));
    const formats = new Map();
    const formatted = (name, options, ts) => {
        let f = formats.get(name);
        if (!f) formats.set(name, f = new Intl.DateTimeFormat([], options));
        return f.format(ts);
    };
    const clockOf = (ts, h24) => formatted(h24 ? 'clock24' : 'clock12', h24 ? { hour: '2-digit', minute: '2-digit', hour12: false } : { hour: 'numeric', minute: '2-digit' }, ts);
    const fullStamp = (ts, h24) => formatted(h24 ? 'full24' : 'full12', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: !h24 }, ts);
    const dateOf = (ts) => formatted('date', {}, ts);
    const headStamp = (ts, h24) => {
        const d = new Date(ts);
        const t = clockOf(ts, h24);
        if (d.toDateString() === new Date().toDateString()) return 'Today at ' + t;
        if (d.toDateString() === new Date(Date.now() - 864e5).toDateString()) return 'Yesterday at ' + t;
        return dateOf(d) + ' ' + t;
    };
    const dayLabel = (ts) => (ts ? formatted('day', { month: 'long', day: 'numeric', year: 'numeric' }, ts) : '');
    const withDividers = (s, rows) => {
        if (s.search) return rows;
        const msgs = s.messages || [];
        let prev = '';
        return rows.flatMap((r, i) => {
            const d = dayLabel(msgs[i] && msgs[i].timestamp);
            const out = [];
            if (d && d !== prev) { out.push(Game3DayDivider({ key: 'day-' + d, label: d })); prev = d; }
            out.push(r);
            return out;
        });
    };
    const canDelete = (m, s) => (!!m.userId && String(m.userId) === String(s.userId)) || (!!s.canDeleteOthers && !m.guarded && !s.homeMode && !!m.id && !m.send);
    const moreItemsFor = (m, s, username, openPicker) => {
        const close = () => { st.moreFor = null; render(); };
        const saved = (s.savedIds || []).includes(m.id);
        const items = [
            A.reactToMessage ? { key: 'react', label: 'Add Reaction', glyph: '😀', onClick: (e) => { st.moreFor = null; openPicker(e); } } : null,
            { key: 'reply', label: 'Reply', glyph: '↩', onClick: () => { close(); if (A.startReply) A.startReply({ id: m.id, username, text: m.content }); } },
            A.replyInThread && s.canThread && m.id ? { key: 'thread', label: 'Reply in Thread', glyph: Icon('thread', { size: 16 }), onClick: () => { close(); A.replyInThread({ id: m.id, username, text: m.content || '' }); } } : null,
            A.copyMessageLink && !s.homeMode && m.id && !m.send ? { key: 'link', label: 'Copy Message Link', glyph: Icon('link', { size: 16 }), onClick: () => { close(); A.copyMessageLink(m.id); } } : null,
            m.userId && String(m.userId) === String(s.userId) && A.startEdit && !m.poll && !m.sticker && !m.media ? { key: 'edit', label: 'Edit Message', glyph: Icon('pencil', { size: 16 }), onClick: () => { close(); A.startEdit({ id: m.id, content: m.content }); } } : null,
            A.addToFiles && m.id && m.media && m.media.url && !s.homeMode && s.canAddFiles ? { key: 'files', label: 'Add to Files', glyph: Icon('folder', { size: 16 }), onClick: () => { close(); A.addToFiles(m.id); } } : null,
            A.pinMessage && m.id ? { key: 'pin', label: (s.pins || []).some((p) => p.id === m.id) ? 'Unpin Message' : 'Pin Message', glyph: Icon('ref-pins', { size: 16 }), onClick: () => { close(); A.pinMessage(m.id); } } : null,
            { key: 'mention', label: 'Mention @' + username, glyph: '@', onClick: () => { close(); if (A.setInput) A.setInput((s.chatInputValue || '') + '@' + username + ' '); } },
            { key: 'copy', label: 'Copy Text', glyph: '📋', onClick: () => { close(); if (navigator.clipboard) navigator.clipboard.writeText(m.content || '').catch(ignoreFailure); } },
            A.reportMessage && !s.homeMode && m.id && m.userId && !m.bridgeUser && String(m.userId) !== String(s.userId) ? { key: 'report', label: 'Report Message', glyph: '\u{1F6A9}', danger: true, onClick: (e) => { const r = e.currentTarget.getBoundingClientRect(); st.moreFor = null; A.reportMessage(m.userId, m.id, username, r.left, r.top); render(); } } : null,
            A.markUnread ? { key: 'unread', label: 'Mark Unread', glyph: '🔵', onClick: () => { st.moreFor = null; A.markUnread(m.id); render(); } } : null,
            A.toggleSave ? { key: 'save', label: saved ? 'Remove from Saved' : 'Save for Later', glyph: '🔖', onClick: () => { close(); A.toggleSave({ id: m.id, who: username, text: m.content || '' }); } } : null,
            canDelete(m, s) && A.deleteMessage ? { key: 'delete', label: 'Delete Message', glyph: Icon('ref-trash', { size: 16 }), danger: true, onClick: (e) => { close(); A.deleteMessage(m.id, { fast: !!(e && e.shiftKey) }); } } : null,
            s.devMode ? { key: 'cid', label: 'Copy Message ID', glyph: '🆔', onClick: () => { close(); if (navigator.clipboard) navigator.clipboard.writeText(String(m.id)).catch(ignoreFailure); } } : null,
        ].filter(Boolean);
        return items;
    };
    const mentionNames = (s) => s.mentionPeople ? s.mentionPeople : [...(s.memberCategories || []).flatMap((c) => (c.members || []).map((m) => m.name)), ...(s.memberApps || []).map((a) => a.name)].filter(Boolean);
    const game3NewBar = (s) => {
        const msgs = s.messages || [];
        const selfId = s.userId;
        const fresh = s.newAt ? msgs.filter((m) => m.type !== 'system' && String(m.userId) !== String(selfId) && m.timestamp / 1000 > s.newAt) : [];
        if (!fresh.length || s.chatSearch || s.homeMode) return null;
        return Game3NewBar({ key: 'newbar', count: fresh.length, since: clockOf(s.newAt * 1000, s.h24), onJump: () => { const el = root.querySelector('#newline'); if (el) el.scrollIntoView({ block: 'center' }); }, onRead: A.markChannelRead ? () => A.markChannelRead() : null });
    };
    const channelKey = (s) => [s.currentServerId, s.homeMode ? s.activeDmPeer : (s.currentChannel || {}).id].join(':');
    const stuck = () => { const el = root.querySelector('.chat-thread'); return !el || !el._dsAutoScroll || el._dsAutoScroll.stick; };
    const windowOf = (s) => {
        const msgs = s.messages || [];
        const key = channelKey(s);
        if (!st.win || st.win.key !== key) st.win = { key, size: WINDOW_ROWS, firstId: null, start: 0, wanted: null };
        const w = st.win;
        const atBottom = stuck() && !w.wanted;
        if (atBottom) w.size = WINDOW_ROWS;
        let start = Math.max(0, msgs.length - w.size);
        const anchor = atBottom || !w.firstId ? -1 : msgs.findIndex((m) => m.id === w.firstId);
        if (anchor >= 0) start = w.start === 0 ? Math.max(0, anchor - WINDOW_STEP) : Math.min(start, anchor);
        const wanted = w.wanted ? msgs.findIndex((m) => m.id === w.wanted) : -1;
        if (wanted >= 0) start = Math.min(start, Math.max(0, wanted - WINDOW_LEAD));
        if (!stuck()) w.wanted = null;
        w.start = start;
        w.total = msgs.length;
        w.firstId = msgs[start] ? msgs[start].id : null;
        return start ? { ...s, messages: msgs.slice(start), allMessages: msgs, hidden: start } : s;
    };
    const expandWindow = () => {
        const w = st.win;
        const msgs = get().messages || [];
        if (!w || !w.start) return false;
        const start = Math.max(0, w.start - WINDOW_STEP);
        w.size = msgs.length - start;
        w.start = start;
        w.firstId = msgs[start] ? msgs[start].id : null;
        render();
        return true;
    };
    const ensureVisible = (id) => {
        const w = st.win;
        const msgs = get().messages || [];
        const at = msgs.findIndex((m) => m.id === id);
        if (!w || at < 0 || at >= w.start) return;
        w.wanted = id;
        w.size = Math.max(w.size, msgs.length - Math.max(0, at - WINDOW_LEAD));
        render();
    };
    const searchRows = (s) => {
        const found = s.search;
        const clear = () => A.setChatSearch && A.setChatSearch('');
        return [
            Game3SearchBar({ key: 'sres', count: found.total, query: found.query, scope: 'in this server', loading: found.loading, onClear: clear }),
            ...found.results.map((r) => Game3SearchResult({ key: 'sr-' + r.id, channel: r.channel, who: r.who, time: headStamp(r.ts, s.h24), text: r.text, file: r.file, onOpen: () => { st.searchOpen = false; if (A.openSearchResult) A.openSearchResult(r.channelId, r.id); } })),
            ...(found.results.length ? [] : [Game3SearchEmpty({ key: 'sr-none', loading: found.loading })]),
        ];
    };
    const game3Rows = (s) => {
        if (s.search) return searchRows(s);
        const msgs = s.messages || [];
        const selfId = s.userId;
        const newIndex = s.newAt ? msgs.findIndex((m) => m.type !== 'system' && String(m.userId) !== String(selfId) && m.timestamp / 1000 > s.newAt) : -1;
        const recent = s.recentEmoji || [];
        const quick = [...new Set([...recent, '\u{1F44D}', '\u{2764}\u{FE0F}', '\u{1F602}'])].slice(0, 3);
        const myName = s.currentUser && (s.currentUser.displayName || s.currentUser.username || s.currentUser.name);
        const rows = msgs.map((m, i) => {
            if (m.type === 'system') {
                if (!m.sys) return null;
                const stamp = m.timestamp ? new Date(m.timestamp).toLocaleDateString('en-US') + ' ' + clockOf(m.timestamp, s.h24) : '';
                return Game3SystemLine({ key: m.id || ('m' + i), name: m.sys.name, text: m.sys.text, time: stamp, fullTime: m.timestamp ? fullStamp(m.timestamp, s.h24) : '', onWave: m.sys.canWave && A.wave ? () => A.wave(m.sys.userId) : null });
            }
            const kindModule = messageKindFor(m);
            if (kindModule) return kindModule.mount({ m, s, A, h, render, key: m.id || ('m' + i) });
            const bot = (s.botsByKey || {})[m.userId] || null;
            const username = (bot && bot.name) || (m.bridgeUser && m.bridgeUser.name) || (A.resolveProfile && A.resolveProfile(m.userId)) || m.username || 'User';
            const isYou = !!selfId && String(m.userId) === String(selfId);
            const prev = msgs[i - 1];
            const continuation = !!prev && prev.type !== 'system' && String(prev.userId) === String(m.userId) && ((prev.bridgeUser && prev.bridgeUser.name) || '') === ((m.bridgeUser && m.bridgeUser.name) || '') && ((prev.bridgeUser && prev.bridgeUser.picture) || '') === ((m.bridgeUser && m.bridgeUser.picture) || '') && !(m.timestamp && prev.timestamp && m.timestamp - prev.timestamp >= 7 * 60e3);
            const nameFor = (u) => (String(u) === String(selfId) ? 'You' : ((A.resolveProfile && A.resolveProfile(u)) || 'someone'));
            const reactions = Array.isArray(m.reactions) ? m.reactions.map(r => ({ emoji: r.emoji, count: r.count != null ? r.count : (r.users ? r.users.length : 1), you: !!(r.you || (r.users && selfId && r.users.includes(selfId))), who: r.users ? r.users.map(nameFor) : null })) : [];
            const remember = (emoji) => { if (EMOJI.includes(emoji) && A.noteEmoji) A.noteEmoji(emoji); };
            const react = (emoji) => { remember(emoji); if (A.reactToMessage) A.reactToMessage(m.id, m.userId, emoji); };
            const openPicker = () => {
                if (!A.reactToMessage) return;
                st.reactPickFor = st.reactPickFor === m.id ? null : m.id;
                st.emojiQuery = '';
                st.moreFor = null;
                render();
            };
            return Game3Message({
                ...messageProps(m, { s, A }),
                attachment: attachmentOf(m, s),
                key: m.id || ('m' + i), id: m.id ? 'm-' + m.id : null,
                appTag: bot ? { label: 'BOT', title: bot.by ? 'Bot added by ' + bot.by : 'Bot' } : null,
                name: username, initial: game3AvInitial(initial(username), m.userId, m.bridgeUser && m.bridgeUser.picture), avatarColor: game3AvatarBg(username, m.userId, m.bridgeUser && m.bridgeUser.picture),
                reply: m.replyTo ? replyLine(m.replyTo, A, s.allMessages || msgs) : null,
                onJumpReply: (id) => { if (!id) return; ensureVisible(id); requestAnimationFrame(() => requestAnimationFrame(() => { const el = root.querySelector('#m-' + id); if (!el) return; el.scrollIntoView({ block: 'center' }); el.dispatchEvent(new CustomEvent('ds-reveal', { bubbles: true })); })); },
                headTime: m.timestamp ? headStamp(m.timestamp, s.h24) : formatTime(m.timestamp),
                quick, mention: !isYou && (m.mentionsMe != null ? m.mentionsMe : mentionsMe(m.content, myName)),
                mentionTexts: m.mentionTexts || [],
                onOpenProfile: () => openProfileFor(app, s, m.userId, username),
                onUserMenu: app.userMenu && m.userId ? (x, y) => app.userMenu({ id: m.bridgeUser ? '' : String(m.userId), name: username, guest: !!m.bridgeUser, source: 'message' }, x, y) : null,
                onMention: A.setInput ? () => A.setInput((s.chatInputValue || '') + '@' + username + ' ') : null,
                time: m.timestamp ? clockOf(m.timestamp, s.h24) : formatTime(m.timestamp), fullTime: m.timestamp ? fullStamp(m.timestamp, s.h24) : '',
                continuation: !s.gamePrefCompact && continuation, compact: !!s.gamePrefCompact, previews: s.previews !== false, embeds: s.embeds !== false, text: m.media && !m.media.attach && attachmentOf(m) ? '' : m.content || '', reactions, mine: isYou, devMode: !!s.devMode, messageId: m.id, userId: m.userId, jumbo: !!s.jumbo && isJumbo(m.content),
                onReact: A.reactToMessage ? react : null,
                onAddReaction: A.reactToMessage ? openPicker : null,
                onReply: () => A.startReply && A.startReply({ id: m.id, userId: m.userId, username, content: m.content }),
                onDelete: canDelete(m, s) && A.deleteMessage ? (e) => A.deleteMessage(m.id, { fast: !!(e && e.shiftKey) }) : null,
                edited: !!m.edited,
                onEdit: isYou && A.startEdit && !m.poll && !m.sticker && !m.media ? () => A.startEdit({ id: m.id, content: m.content }) : null,
                onPin: A.pinMessage ? () => A.pinMessage(m.id) : null,
                pinned: (s.pins || []).some((p) => p.id === m.id),
                saved: (s.savedIds || []).includes(m.id),
                onSave: A.toggleSave ? () => A.toggleSave({ id: m.id, who: username, text: m.content || '' }) : null,
                pickerOpen: st.reactPickFor === m.id,
                recentEmoji: recent, emojiQuery: st.emojiQuery, onEmojiQuery: (q) => { st.emojiQuery = q; render(); },
                onPick: (em) => { st.reactPickFor = null; react(em); render(); },
                sendState: m.send || null, seen: !!m.seen, accountName: (s.accountNames || {})[m.userId] || '',
                onRetry: () => A.retrySend && A.retrySend(m.id),
                onJump: s.chatSearch ? () => { if (A.setChatSearch) A.setChatSearch(''); setTimeout(() => { if (A.jumpToMessage) A.jumpToMessage(m.id); }, 600); } : null,
                onMore: () => { st.moreFor = st.moreFor === m.id ? null : m.id; render(); },
                moreOpen: st.moreFor === m.id,
                moreItems: moreItemsFor(m, s, username, openPicker),
                remind: A.remindMe ? [[20, '20m'], [60, '1h'], [180, '3h'], [1440, '1d']] : [],
                onRemind: (mn) => { st.moreFor = null; if (A.remindMe) A.remindMe(mn, { who: username, text: m.content || '', messageId: m.id }); render(); },
            });
        });
        const all = rows.flatMap((row, i) => (i === newIndex ? [Game3NewDivider({ key: 'newdiv' }), row] : [row])).filter(Boolean);
        return s.chatSearch ? [Game3SearchBar({ key: 'sres', count: msgs.length, query: s.chatSearch, onClear: () => A.setChatSearch && A.setChatSearch('') }), ...all] : all;
    };

    return { windowOf, expandWindow, ensureVisible, withDividers, game3Rows, game3NewBar, mentionNames };
}

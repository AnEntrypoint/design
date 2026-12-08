import * as webjsx from '../../vendor/webjsx/index.js';
import { Chat } from '../components/chat.js';
import { ReplyBar } from '../components/community.js';
import { channelType } from '../modules/index.js';
import { game3AvatarBg } from '../components/game3-hue.js';
import { Game3Welcome, Game3DmWelcome } from '../components/game3-welcome.js';
import { stickerText } from '../game3-data.js';
import { Game3Composer } from '../components/game3-composer.js';
import { Game3HistoryShimmer, Game3OlderSentinel } from '../components/game3-history.js';

const h = webjsx.createElement;
const MESSAGE_LIMIT = 4000;
const MAX_STAGED = 10;

export function createChatView(app, { messages, rail }) {
    const { root, get, A, initial, formatTime, st } = app;
    const render = () => app.render();
    const { windowOf, expandWindow, withDividers, game3Rows, game3NewBar, mentionNames } = messages;
    const { railOrder } = rail;

    const composerKey = (e, ta, s, ch) => {
        if (e.altKey && !e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
            const order = railOrder(s);
            const idx = order.findIndex(c => c.id === ch.id);
            const next = order[(idx + (e.key === 'ArrowUp' ? -1 : 1) + order.length) % order.length];
            if (next && A.switchChannel) { e.preventDefault(); A.switchChannel(next); }
            return;
        }
        if (e.key === 'ArrowUp' && !ta.value && A.startEdit && !s.homeMode) {
            const mine = (s.messages || []).filter(m => String(m.userId) === String(s.userId) && !m.poll && !m.sticker && !m.media);
            const last = mine[mine.length - 1];
            if (last) { e.preventDefault(); A.startEdit({ id: last.id, content: last.content || '' }); }
        }
        if (e.key === 'Escape' && s.editTarget && A.cancelEdit) { e.preventDefault(); e.stopPropagation(); A.cancelEdit(); }
    };

    const sizeLabel = (bytes) => { const kb = Math.max(1, Math.round(bytes / 1024)); return kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB'; };
    const removeStage = (item) => { if (item.url) URL.revokeObjectURL(item.url); st.stages = st.stages.filter((x) => x !== item); };
    const stageFiles = (files) => {
        for (const f of Array.from(files || [])) {
            if (st.stages.length >= MAX_STAGED) break;
            st.stageSeq += 1;
            st.stages = [...st.stages, { id: st.stageSeq, file: f, name: f.name, size: sizeLabel(f.size), url: f.type.indexOf('image/') === 0 ? URL.createObjectURL(f) : '', busy: false, percent: null, error: '' }];
        }
        render();
    };
    st.stageFiles = stageFiles;
    st.stageCancel = (id) => {
        for (const item of st.stages.filter((x) => id == null || x.id === id)) { if (item.abort) item.abort.abort(); removeStage(item); }
        render();
    };
    const sendStages = async () => {
        if (!A.attachFiles || st.stages.some((x) => x.busy)) return;
        const batch = st.stages.slice();
        for (const item of batch) { item.busy = true; item.error = ''; item.percent = null; }
        render();
        for (const item of batch) {
            if (!st.stages.includes(item)) continue;
            item.abort = new AbortController();
            item.percent = 0;
            render();
            const onProgress = ({ sent, total }) => { item.percent = total ? Math.floor(sent * 100 / total) : null; render(); };
            try {
                await A.attachFiles([item.file], { signal: item.abort.signal, onProgress });
                removeStage(item);
            } catch (error) {
                item.busy = false; item.percent = null; item.abort = null; item.error = (error && error.message) || 'could not send';
            }
            render();
        }
    };

    const historyHead = (s, ch) => {
        const hist = s.history;
        const count = (s.messages || []).length;
        if (s.hidden) return Game3OlderSentinel({ key: 'older', loading: false, onLoad: expandWindow });
        if (hist && hist.loading && !count) return Game3HistoryShimmer({ key: 'shimmer' });
        if (hist && !hist.complete && A.loadOlder) {
            const busy = hist.olderLoading || hist.loading;
            return Game3OlderSentinel({ key: 'older', loading: busy, onLoad: () => A.loadOlder() });
        }
        return Game3Welcome({ key: 'welcome', name: ch.name || 'general', glyph: channelType(ch.type).welcomeGlyph || 'hash', hint: ch.name === 'general' });
    };

    const threadHead = (s, ch) => {
        const lead = s.homeMode && s.activeDmPeer
            ? Game3DmWelcome({ key: 'dmwelcome', name: ch.name || '', initial: initial(ch.name || ''), color: game3AvatarBg(ch.name || '') })
            : s.homeMode || s.search ? null : historyHead(s, ch);
        return h('div', { key: 'threadhead', class: 'ds-g3-threadhead' }, [game3NewBar(s), lead].filter(Boolean));
    };

    const threadRows = (s, ch) => {
        const shown = windowOf(s);
        return [threadHead(shown, ch)].concat(withDividers(shown, game3Rows(shown)));
    };

    const chatView = (s) => {
        const ch = s.currentChannel || {};
        const sub = s.homeMode ? 'encrypted' : channelType(ch.type).headerSub;
        const rt = s.replyTarget;
        const replyPreview = rt ? ReplyBar({
            quotedAuthor: rt.username || 'User', quotedMessage: rt.content || '',
            onCancel: (e) => { e && e.preventDefault && e.preventDefault(); A.cancelReply && A.cancelReply(); },
        }) : null;
        const locked = !!s.composerLockedReason;
        const emptySub = s.homeMode
            ? 'Pick a conversation on the left, or start one with +.'
            : 'Be the first to post in #' + (ch.name || 'general') + '.';
        const typingUsers = s.typingUsers || [];
        const typingText = typingUsers.length === 0 ? '' : typingUsers.length === 1 ? typingUsers[0] + ' is typing\u2026' : typingUsers.length === 2 ? typingUsers[0] + ' and ' + typingUsers[1] + ' are typing\u2026' : 'Several people are typing\u2026';
        return Chat({
            title: ch.name || 'general', sub, locked, emptySub, messages: s.search ? [] : s.messages || [], rows: threadRows(s, ch), header: null,
            composer: h('div', { class: 'cm-composer-wrap' }, Game3Composer({ nope: s.composerLockedNope ? 'You do not have permission to send messages in this channel.' : '', mentions: mentionNames(s), stickersAvailable: !!s.stickerBase && !s.composerLockedReason, stickerPop: st.stickersOpen && !!s.stickerBase, stickerBase: s.stickerBase || '', stickerTitle: (((s.servers || []).find((sv) => sv.id === s.currentServerId) || {}).name || 'Zellous'), onStickers: s.homeMode ? null : () => { st.stickersOpen = !st.stickersOpen; st.emojisOpen = false; render(); }, onStickerPick: (id) => { st.stickersOpen = false; if (A.send) A.send(stickerText(id)); render(); }, typing: typingText,
                value: s.chatInputValue || '',
                placeholder: s.composerLockedReason ? s.composerLockedReason : (s.homeMode ? 'Message @' + (ch.name || 'someone') : 'Message #' + (ch.name || 'general')),
                replyTo: rt ? { username: rt.username || 'User' } : null,
                onCancelReply: () => A.startReply && A.startReply(null),
                editing: !!s.editTarget,
                onMentionPick: (p) => A.pickMention && A.pickMention(p),
                channels: s.homeMode ? [] : (s.channels || []).filter((c) => c.type !== 'voice' && c.type !== 'page').map((c) => c.name),
                onCancelEdit: () => A.cancelEdit && A.cancelEdit(),
                onInput: (v) => A.setInput && A.setInput(v),
                onSend: (v) => { const t = (v || '').trim(); if (t) A.send && A.send(t, rt ? { replyTo: rt } : undefined); },
                maxLength: MESSAGE_LIMIT,
                onKeyDown: (e, ta) => composerKey(e, ta, s, ch),
                onAttach: ((!s.homeMode || s.activeDmPeer) && !s.composerLockedReason && A.attachFiles) ? stageFiles : null,
                onPasteFiles: ((!s.homeMode || s.activeDmPeer) && !s.composerLockedReason && A.attachFiles) ? stageFiles : null,
                stages: st.stages,
                onStageSend: sendStages,
                onStageCancel: (id) => st.stageCancel(id),
                onEmoji: () => { st.emojisOpen = !st.emojisOpen; st.emojiQuery = ''; st.stickersOpen = false; render(); },
                emojiRecent: s.recentEmoji || [], emojiQuery: st.emojiQuery, onEmojiQuery: (q) => { st.emojiQuery = q; render(); },
                emojiPop: st.emojisOpen,
                onEmojiPick: (em) => { if (A.noteEmoji) A.noteEmoji(em); if (A.setInput) A.setInput((s.chatInputValue || '') + em); },
                disabled: !!s.composerLockedReason, disabledReason: s.composerLockedReason || undefined,
            }), s.composerLockedAction ? h('button', { type: 'button', class: 'cm-composer-act', onclick: () => A.composerLockedAction && A.composerLockedAction() }, s.composerLockedAction) : null),
        });
    };

    return { chatView };
}

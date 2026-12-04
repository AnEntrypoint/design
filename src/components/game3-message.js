import { longPress } from './long-press.js';
import { menuTrigger, fromTouchHold } from './menu-trigger.js';
import { Game3PollCard } from './game3-poll.js';
import { Game3EmojiPicker } from './game3-emoji.js';
import { renderMarkdown } from './game3-markdown.js';
import { Game3InviteCard } from './game3-invite.js';
import * as webjsx from '../../vendor/webjsx/index.js';
import { Icon } from './shell.js';
import { game3AvatarBg, game3AvInitial } from './game3-hue.js';
import { ignoreFailure } from '../best-effort.js';
import { fileIconName } from './chat-message-parts/inline.js';
import { fmtFileSize } from './files.js';

const h = webjsx.createElement;
const hostOf = (u) => { try { return new URL(u).hostname; } catch { return u; } };
const QUICK = ['\u{1F44D}', '\u{2764}\u{FE0F}', '\u{1F602}'];
const copyToClipboard = (value) => { if (navigator.clipboard) navigator.clipboard.writeText(String(value || '')).catch(ignoreFailure); };

export function isJumbo(text) {
    const x = String(text || '').trim();
    if (!x || x.length > 120 || !/^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\uFE0F|\u200D|\s)+$/u.test(x)) return false;
    return (x.match(/\p{Extended_Pictographic}|\p{Regional_Indicator}{2}/gu) || []).length <= 27;
}



const CARD_IMAGE_RE = /\.(?:png|jpe?g|gif|webp|mp4|webm|m4v|ogv|mov|mp3|wav|ogg|oga|m4a|flac|opus)(?:\?|$)/i;
const PLAY_RE = /https?:\/\/[^\s<>"']+\.(mp4|webm|m4v|ogv|mov|mp3|wav|ogg|oga|m4a|flac|opus)(?:\?[^\s<>"']*)?(?=$|[\s<>"'])/gi;
const VIDEO_TYPES = new Set(['mp4', 'webm', 'm4v', 'ogv', 'mov']);
const playerNode = (src, video, key) => h(video ? 'video' : 'audio', { key, class: video ? 'ds-g3-video' : 'ds-g3-audio', src, controls: 'controls', preload: 'metadata', playsinline: 'playsinline', 'aria-label': (video ? 'video ' : 'audio ') + decodeURIComponent(src.split('?')[0].split('/').pop() || 'file') });
const playNodes = (value, on) => on === false ? [] : [...new Map([...String(value || '').matchAll(PLAY_RE)].map((m) => [m[0], m[1].toLowerCase()]))].slice(0, 3).map(([u, ext], i) => playerNode(u, VIDEO_TYPES.has(ext), 'play' + i));
const YT_RE = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})/;
const cardNodes = (value, on, unfurls = []) => on === false ? [] : [...new Set(String(value || '').match(/https?:\/\/[^\s<>"'|]+/gi) || [])].filter((u) => !CARD_IMAGE_RE.test(u)).slice(0, 3).map((u, i) => {
    const rich = unfurls.find((p) => p.url === u);
    if (rich) return h('a', { key: 'card' + i, class: 'ds-g3-lcard' + (rich.image && !YT_RE.test(u) ? ' ds-g3-side' : ''), title: 'Opens ' + hostOf(u), href: u, target: '_blank', rel: 'noopener noreferrer' },
        h('span', { key: 'lb', class: 'ds-g3-lbody' },
            h('span', { key: 'ls', class: 'ds-g3-lsite' }, (() => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } })()),
            h('span', { key: 'lt', class: 'ds-g3-ltitle ds-g3-real' }, rich.title || u),
            rich.description ? h('span', { key: 'ld', class: 'ds-g3-ldesc' }, rich.description) : null),
        rich.image || YT_RE.test(u) ? h('img', { key: 'li', src: YT_RE.test(u) ? 'https://i.ytimg.com/vi/' + YT_RE.exec(u)[1] + '/hqdefault.jpg' : rich.image, loading: 'lazy', referrerpolicy: 'no-referrer', alt: '', onerror: (e) => e.currentTarget.remove() }) : null);
    let host = '', path = '';
    try { const x = new URL(u); host = x.hostname.replace(/^www\./, ''); path = decodeURIComponent(x.pathname + x.search).slice(0, 80); } catch (e) { return null; }
    const yt = YT_RE.exec(u);
    return h('a', { key: 'card' + i, class: 'ds-g3-lcard', title: 'Opens ' + hostOf(u), href: u, target: '_blank', rel: 'noopener' },
        h('span', { key: 'lb', class: 'ds-g3-lbody' },
            h('span', { key: 'ls', class: 'ds-g3-lsite' }, host),
            h('span', { key: 'lt', class: 'ds-g3-ltitle' }, yt ? 'YouTube video' : (path.length > 1 ? path : host))),
        yt ? h('img', { key: 'li', src: 'https://i.ytimg.com/vi/' + yt[1] + '/hqdefault.jpg', loading: 'lazy' }) : null);
}).filter(Boolean);

const embedNodes = (value, on) => on === false ? [] : [...new Set(String(value || '').match(/https?:\/\/[^\s<>"']+\.(?:png|jpe?g|gif|webp)(?:\?[^\s<>"']*)?/gi) || [])].slice(0, 4).map((u, i) => h('img', { key: 'pic' + i, class: 'ds-g3-pic', src: u, loading: 'lazy', onerror: (e) => e.currentTarget.remove() }));

const LOOPBACK_HOST = /^(127\.0\.0\.1|localhost)$/;
const loopbackOnLoopback = (u) => typeof location !== 'undefined' && LOOPBACK_HOST.test(location.hostname) && /^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(u);
const attachOk = (u) => typeof u === 'string' && (/^https:\/\//.test(u) || loopbackOnLoopback(u) || (typeof location !== 'undefined' && u.startsWith('blob:' + location.origin + '/')));
const attachNodes = (a) => {
    if (!a || !attachOk(a.src)) return a ? [h('span', { key: 'att', class: 'ds-g3-fchip ds-g3-fchip-bad' }, a.name || 'attachment blocked')] : [];
    if (a.held) {
        const what = a.kind === 'image' ? 'picture' : a.kind;
        return [h('button', { key: 'att-held', type: 'button', class: 'ds-g3-evb ds-g3-evb-ghost ds-g3-held', onclick: () => a.held() }, 'Show ' + what + ': ' + (a.name || 'attachment') + (a.size != null ? ' (' + fmtFileSize(a.size) + ')' : ''))];
    }
    if (a.kind === 'video' || a.kind === 'audio') return [playerNode(a.src, a.kind === 'video', 'attp'), ...attachNodes({ ...a, kind: 'file' }).map((n) => n)];
    if (a.kind === 'image') return [h('img', { key: 'att', class: 'ds-g3-pic', src: a.src, alt: a.name || 'picture', title: a.name || '', loading: 'lazy' })];
    return [h('a', { key: 'att', class: 'ds-g3-fchip', href: a.src, download: a.name || true, rel: 'noopener', 'aria-label': 'download file: ' + (a.name || 'attachment') + (a.label ? ' (' + a.label + ')' : '') },
        Icon(fileIconName(a.name), { size: 28 }),
        h('span', { class: 'ds-g3-fchip-i' }, h('b', {}, a.name || 'attachment'), h('span', {}, [a.label, a.size != null ? fmtFileSize(a.size) : null].filter(Boolean).join(' \u00b7 '))))];
};

const spoilerNodes = (text, mentions) => renderMarkdown(text, { mentions });

export function Game3Message({ appTag = null, recentEmoji = [], emojiQuery = '', onEmojiQuery, mentionTexts = [], edited = false, onEdit = null, attachment = null, onJumpReply, quick = QUICK, mention = false, onMention, pickerOpen = false, onUserMenu = null, onPick, unfurls = [], sticker = null, sendState = null, seen = false, accountName = '', onRetry, onJump, onMore, pinned = false, saved = false, onSave, moreOpen = false, moreItems = [], remind = [], onRemind, poll = null, invite = null, key, id, name = '', initial = '?', avatarColor = 'var(--accent)', time = '', headTime = '', fullTime = '', continuation = false, text = '', reply = null, reactions = [], mine = false, onReact, onAddReaction, onReply, onDelete, onPin, onOpenProfile, devMode = false, messageId = '', userId = '', jumbo = false, compact = false, previews = true, embeds = true } = {}) {
    const bodyNodes = poll ? [Game3PollCard(poll)] : invite ? [Game3InviteCard(invite)] : sticker ? [h('img', { key: 'stk', class: 'ds-g3-stk', src: sticker.url, title: sticker.name, alt: sticker.name })] : null;
    const copyText = copyToClipboard;
    const openWho = (e) => { if (e && e.shiftKey && onMention) onMention(); else if (onOpenProfile) onOpenProfile(); };
    const sendLine = sendState && sendState.state === 'pending'
        ? h('div', { key: 'sendst', class: 'ds-g3-sendst' }, 'Sending…')
        : sendState && sendState.state === 'queued'
            ? h('div', { key: 'sendst', class: 'ds-g3-sendst ds-g3-queued' }, 'Sending, will retry when connected. ', h('span', { class: 'ds-g3-retry', role: 'button', tabindex: '0', onclick: () => onRetry && onRetry() }, 'Retry now'))
        : sendState && sendState.state === 'failed'
            ? h('div', { key: 'sendst', class: 'ds-g3-sendst ds-g3-failed' }, 'Not sent. ', h('span', { class: 'ds-g3-retry', role: 'button', tabindex: '0', onclick: () => onRetry && onRetry() }, 'Retry'))
            : seen ? h('div', { key: 'sendst', class: 'ds-g3-sendst ds-g3-seen' }, 'Seen')
            : null;
    const reactionChips = reactions && reactions.length
        ? h('div', { class: 'ds-g3-rx', key: 'rx' },
            reactions.map((r, i) => h('span', { key: 'r' + i, class: r.you ? 'ds-g3-mine' : '', role: 'button', tabindex: '0', title: r.who && r.who.length ? r.who.join(', ') + ' reacted with ' + r.emoji : null, 'aria-pressed': r.you ? 'true' : 'false', onclick: () => onReact && onReact(r.emoji) }, r.emoji, ' ', String(r.count))))
        : null;
    const replyLine = reply
        ? h('div', { class: 'ds-g3-rep', key: 'rep', role: reply.found && onJumpReply ? 'button' : null, title: reply.found && onJumpReply ? 'jump to the original' : null, style: reply.found && onJumpReply ? 'cursor:pointer' : null, onclick: reply.found && onJumpReply ? () => onJumpReply(reply.id) : null },
            reply.found ? h('div', { class: 'ds-g3-av', style: '--ds-g3-av-color:' + game3AvatarBg(reply.name, reply.userId) }, game3AvInitial(String(reply.name || '?').trim().slice(0, 1).toUpperCase(), reply.userId)) : null,
            h('b', {}, '@' + (reply.name || 'someone')), h('span', {}, String(reply.text || '').slice(0, 90)))
        : null;
    const bar = h('div', { class: 'ds-g3-bar', key: 'bar', role: 'group', 'aria-label': 'message actions' },
        quick.map((e) => h('button', { key: 'q' + e, type: 'button', title: 'react ' + e, 'aria-label': 'react ' + e, onclick: () => onReact && onReact(e) }, e)),
        h('button', { key: 'add', type: 'button', title: 'Add Reaction', 'aria-label': 'Add Reaction', onclick: (e) => onAddReaction && onAddReaction(e) }, Icon('ref-smile', { size: 20 })),
        h('button', { key: 'reply', type: 'button', title: 'Reply', 'aria-label': 'Reply', onclick: () => onReply && onReply() }, Icon('ref-reply', { size: 20 })),
        onPin ? h('button', { key: 'pin', type: 'button', title: pinned ? 'Unpin Message' : 'Pin Message', 'aria-label': pinned ? 'Unpin Message' : 'Pin Message', class: pinned ? 'ds-g3-on-pin' : null, 'aria-pressed': pinned ? 'true' : 'false', onclick: () => onPin() }, Icon('ref-pins', { size: 24 })) : null,
        onSave ? h('button', { key: 'save', type: 'button', title: saved ? 'Remove from Saved' : 'Save for Later', 'aria-label': saved ? 'Remove from Saved' : 'Save for Later', class: saved ? 'ds-g3-on-save' : null, 'aria-pressed': saved ? 'true' : 'false', onclick: () => onSave() }, '🔖') : null,
        mine && onEdit ? h('button', { key: 'edit', type: 'button', title: 'Edit', 'aria-label': 'edit message', onclick: () => onEdit() }, Icon('pencil', { size: 18 })) : null,
        onDelete ? h('button', { key: 'del', type: 'button', title: 'Delete (hold Shift to delete at once)', 'aria-label': 'delete message', onclick: (e) => onDelete && onDelete(e) }, Icon('ref-trash', { size: 18 })) : null,
        devMode ? h('button', { key: 'cid', type: 'button', title: 'Copy Message ID', 'aria-label': 'Copy Message ID', onclick: () => copyText(messageId) }, Icon('ref-copy', { size: 18 })) : null,
        devMode ? h('button', { key: 'cuid', type: 'button', title: 'Copy User ID', 'aria-label': 'Copy User ID', onclick: () => copyText(userId) }, Icon('clipboard', { size: 18 })) : null,
        onJump ? h('button', { key: 'jump', type: 'button', title: 'Jump', 'aria-label': 'Jump', onclick: () => onJump() }, '↪') : null,
        onMore ? h('button', { key: 'more', type: 'button', title: 'More', 'aria-label': 'More', onclick: () => onMore() }, '⋯') : null
    );
    const menu = moreOpen ? h('div', { key: 'mm', class: 'ds-g3-mmenu', role: 'menu', 'data-ds-float': '1' },
        moreItems.map((it) => h('div', { key: it.key, class: it.danger ? 'ds-g3-mdanger' : null, role: 'menuitem', tabindex: '0', onclick: (e) => it.onClick(e) }, it.label, h('span', {}, it.glyph))),
        remind.length ? h('div', { key: 'sep', class: 'ds-g3-msep' }, 'Remind me about this') : null,
        remind.length ? h('div', { key: 'rm', class: 'ds-g3-rmrow' }, remind.map(([mn, lab]) => h('b', { key: 'r' + mn, role: 'button', tabindex: '0', onclick: () => onRemind && onRemind(mn) }, lab))) : null) : null;
    const picker = pickerOpen ? Game3EmojiPicker({ key: 'rxpick', extra: 'ds-g3-rxpick', float: true, recent: recentEmoji, query: emojiQuery, onQuery: onEmojiQuery, onPick: (e) => onPick && onPick(e) }) : null;
    const onDouble = onReply ? (e) => {
        if (e.target.closest && e.target.closest('a,button,.ds-g3-rx,.ds-g3-bar,.ds-g3-pollo,.ds-g3-who,img')) return;
        const sel = window.getSelection && window.getSelection();
        if (sel) sel.removeAllRanges();
        onReply();
        setTimeout(() => { const box = document.querySelector('.ds-g3-comp textarea'); if (box) box.focus(); }, 0);
    } : null;
    const onTap = (e) => {
        if (!window.matchMedia || !window.matchMedia('(hover: none)').matches) return;
        const row = e.currentTarget;
        if (e.target.closest && e.target.closest('a,button,.ds-g3-rx,.ds-g3-bar,.ds-g3-pollo,.ds-g3-who,img')) return;
        document.querySelectorAll('.ds-g3-msg.ds-g3-tapped').forEach((x) => { if (x !== row) x.classList.remove('ds-g3-tapped'); });
        row.classList.add('ds-g3-tapped');
    };
    const hold = longPress(onMore ? () => { if (!moreOpen) onMore(); } : null);
    const onContext = onMore ? (e) => {
        if (fromTouchHold(e)) { e.preventDefault(); return; }
        const selection = window.getSelection ? String(window.getSelection()) : '';
        if ((e.clientX || e.clientY) && (selection || e.target.closest('a,img,video,audio,textarea,input,.ds-g3-mmenu'))) return;
        e.preventDefault();
        if (!moreOpen) onMore();
    } : hold.oncontextmenu;
    const txBlock = bodyNodes || (attachment && !text ? [] : [h('div', { key: 'tx', class: 'ds-g3-tx' + (jumbo ? ' ds-g3-jumbo' : '') }, ...spoilerNodes(text, mentionTexts))]);
    const editedMark = edited ? h('div', { key: 'edited', class: 'ds-g3-edited' }, '(edited)') : null;
    const stamp = continuation ? h('span', { key: 'stamp', class: 'ds-g3-stamp', style: 'left:8px', title: fullTime }, time) : null;
    const body = continuation ? h('div', { key: 'body', class: 'ds-g3-tx-wrap' },
        ...txBlock, editedMark,
        ...cardNodes(text, previews, unfurls),
        ...embedNodes(text, embeds), ...playNodes(text, embeds),
        ...attachNodes(attachment),
        reactionChips, sendLine) : h('div', { key: 'body', class: 'ds-g3-col' },
            replyLine,
            h('div', { key: 'head', class: 'ds-g3-head' },
                h('span', { key: 'who', class: 'ds-g3-who', role: 'button', tabindex: '0', ...menuTrigger(onUserMenu), title: (accountName ? 'Account name: ' + accountName + ' \u00b7 ' : '') + 'click: profile \u00b7 shift-click: mention', onclick: openWho }, name),
                appTag ? h('span', { key: 'tag', class: 'ds-g3-msuffix-app ds-g3-botmark', title: appTag.title || null }, appTag.label) : null,
                h('span', { key: 'when', class: 'ds-g3-when', title: fullTime }, headTime || time)),
        ...txBlock, editedMark,
        ...cardNodes(text, previews, unfurls),
        ...embedNodes(text, embeds), ...playNodes(text, embeds),
        ...attachNodes(attachment),
        reactionChips, sendLine
    );
    const avatar = continuation ? null : h('div', { key: 'av', class: 'ds-g3-av', role: 'button', tabindex: '0', ...menuTrigger(onUserMenu), 'aria-label': name, style: '--ds-g3-av-color:' + avatarColor, onclick: () => onOpenProfile && onOpenProfile() }, initial);
    if (compact) return h('div', { key, id, class: 'ds-g3-msg ds-g3-ln ds-g3-crow' + (mention ? ' ds-g3-me-mention' : '') + (mine ? ' ds-g3-selfmsg' : ''), ondblclick: onDouble, onclick: onTap, ...hold, oncontextmenu: onContext },
        h('span', { key: 'ct', class: 'ds-g3-ctime', title: fullTime }, time),
        h('div', { key: 'cb', class: 'ds-g3-col' },
            replyLine,
            h('span', { key: 'cw', class: 'ds-g3-who', role: 'button', tabindex: '0', ...menuTrigger(onUserMenu), onclick: openWho }, name + ' '),
            appTag ? h('span', { key: 'tag', class: 'ds-g3-msuffix-app ds-g3-botmark', title: appTag.title || null }, appTag.label) : null,
            h('span', { key: 'ctx', class: 'ds-g3-tx' + (jumbo ? ' ds-g3-jumbo' : '') }, ...(bodyNodes || spoilerNodes(text, mentionTexts))),
            editedMark,
            ...cardNodes(text, previews, unfurls),
            ...embedNodes(text, embeds), ...playNodes(text, embeds),
            ...attachNodes(attachment)),
        bar, menu, picker);
    return h('div', { key, id, class: 'ds-g3-msg ds-g3-ln' + (continuation ? ' ds-g3-cont' : '') + (mention ? ' ds-g3-me-mention' : '') + (mine ? ' ds-g3-selfmsg' : ''), ondblclick: onDouble, onclick: onTap, ...hold, oncontextmenu: onContext },
        stamp,
        avatar,
        body,
        bar,
        menu,
        picker
    );
}

import * as webjsx from '../../vendor/webjsx/index.js';
import { Icon } from './shell.js';
import { CMDS, EMOJI_NAMES, STICKERS } from '../game3-data.js';
import { Game3EmojiPicker } from './game3-emoji.js';

const h = webjsx.createElement;

const AC_RE = /(@[^@]*|^\/\w*|(?<=^|\s)#[^#\s]*|:\w*)$/;

const acOptions = (value, mentions, channels) => {
    const m = AC_RE.exec(value || '');
    if (!m) return null;
    const q = m[1], rest = q.slice(1).toLowerCase();
    if (q[0] === '/') {
        const f = CMDS.filter(([c]) => c.startsWith(rest));
        return f.length ? { head: 'Commands', items: f.map(([c, d]) => ({ key: c, label: h('b', {}, '/' + c), small: d, insert: '/' + c })) } : null;
    }
    if (q[0] === '#') {
        const f = channels.filter((n) => n.toLowerCase().includes(rest)).sort((a, b) => Number(!a.toLowerCase().startsWith(rest)) - Number(!b.toLowerCase().startsWith(rest))).slice(0, 8);
        return f.length ? { head: 'Channels', items: f.map((n) => ({ key: n, label: '#' + n, insert: '#' + n })) } : null;
    }
    if (q[0] === ':') {
        const f = Object.entries(EMOJI_NAMES).filter(([n]) => n.includes(rest)).slice(0, 8);
        return f.length ? { head: 'Emoji matching :' + rest, items: f.map(([n, e]) => ({ key: n, glyph: e, label: ':' + n + ':', insert: e })) } : null;
    }
    const people = mentions.map((p) => (typeof p === 'string' ? { name: p } : p));
    const f = people.filter((p) => p.name.toLowerCase().includes(rest)).sort((a, b) => Number(!a.name.toLowerCase().startsWith(rest)) - Number(!b.name.toLowerCase().startsWith(rest))).slice(0, 8);
    return f.length ? { head: 'Members', items: f.map((p) => ({ key: (p.pubkey || '') + p.name, label: p.name, small: p.note || null, insert: '@' + p.name, person: p })) } : null;
};

const acState = { token: null, index: 0, dismissed: null };

const acAt = (value, mentions, channels) => {
    const found = acOptions(value, mentions, channels);
    if (!found) return null;
    const token = AC_RE.exec(value)[1];
    const low = token.toLowerCase();
    const opens = /(^|\s)$/.test(String(value).slice(0, value.length - token.length));
    const ready = opens && !/\s$/.test(token) && !(token[0] === ':' && token.length < 3) && !found.items.some((it) => String(it.insert).toLowerCase() === low);
    if (acState.token !== token) { acState.token = token; acState.index = 0; }
    return { ...found, token, ready, index: Math.min(acState.index, found.items.length - 1), hidden: acState.dismissed === token };
};

const acMark = (comp, index) => comp.querySelectorAll('.ds-g3-ac-it').forEach((el, i) => {
    el.classList.toggle('on', i === index);
    el.setAttribute('aria-selected', i === index ? 'true' : 'false');
    if (i === index) el.scrollIntoView({ block: 'nearest' });
});

export function Game3Composer({ emojiRecent = [], emojiQuery = '', onEmojiQuery, channels = [], onMentionPick, editing = false, onCancelEdit, mentions = [], typing = null, value = '', placeholder = '', maxLength = 4000, disabled = false, disabledReason, replyTo = null, onCancelReply, onInput, onSend, onKeyDown, onAttach, onEmoji, onStickers, stickersAvailable = false, nope = '', emojiPop = false, onEmojiPick, stickerPop = false, stickerBase = '', stickerTitle = '', onStickerPick, stages = [], onStageSend, onStageCancel, onPasteFiles, key } = {}) {
    const count = maxLength && value ? value.length + ' / ' + maxLength : null;
    const submit = (ta) => {
        const v = ta.value;
        if (!v.trim()) return;
        if (onSend) onSend(v);
        ta.value = '';
        if (onInput) onInput('');
    };
    const ac = acAt(value, mentions, channels);
    const apply = (insert, root, person) => {
        if (person && person.pubkey && onMentionPick) onMentionPick(person);
        const typed = root && root.querySelector('textarea');
        if (onInput) onInput(String(typed ? typed.value : value || '').replace(AC_RE, insert + ' '));
        setTimeout(() => { const ta = root && root.querySelector('textarea'); if (ta) ta.focus(); }, 0);
    };
    return h('div', { key, class: 'ds-g3-comp' },
        ac && !ac.hidden ? h('div', { key: 'ac', class: 'ds-g3-acpop', role: 'listbox', 'aria-label': ac.head },
            h('div', { class: 'ds-g3-ac-h' }, ac.head),
            ac.items.map((it, i) => h('div', { key: it.key, class: 'ds-g3-ac-it' + (i === ac.index ? ' on' : ''), role: 'option', 'aria-selected': i === ac.index ? 'true' : 'false', onclick: (e) => apply(it.insert, e.currentTarget.closest('.ds-g3-comp'), it.person) },
                it.glyph ? h('span', { class: 'ds-g3-ac-glyph' }, it.glyph) : null, it.label, it.small ? h('small', {}, it.small) : null))) : null,
        emojiPop ? Game3EmojiPicker({ key: 'cpick', extra: 'ds-g3-cpick', recent: emojiRecent, query: emojiQuery, onQuery: onEmojiQuery, onPick: (emoji, ev) => { const ta = ev.currentTarget.closest('.ds-g3-comp').querySelector('textarea'); if (onEmojiPick) onEmojiPick(emoji); setTimeout(() => ta && ta.focus(), 0); } }) : null,
        stickerPop ? h('div', { key: 'stkpop', class: 'ds-g3-stkpop' },
            h('div', { class: 'ds-g3-stk-h' }, 'Stickers · ' + stickerTitle),
            h('div', { class: 'ds-g3-stkgrid' }, STICKERS.map((x) => h('img', { key: x.id, src: stickerBase + x.id + '.webp', title: x.name, alt: x.name, loading: 'lazy', onclick: () => onStickerPick && onStickerPick(x.id) })))) : null,
        ...stages.map((item, i) => h('div', { key: 'pstage-' + item.id, class: 'ds-g3-pstage' + (item.error ? ' ds-g3-pstage-failed' : ''), role: 'group', 'aria-label': 'file ready to send' },
            item.url ? h('img', { src: item.url, alt: '' }) : null,
            h('div', { class: 'ds-g3-pstage-i' },
                h('b', {}, item.name || 'pasted file'),
                h('span', {}, item.size + ' \u00b7 ' + (item.error ? 'failed: ' + item.error : item.busy ? (item.percent == null ? 'Sending\u2026' : 'Uploading ' + item.percent + '%') : 'Enter to send \u00b7 Esc to cancel')),
                item.busy && item.percent != null ? h('progress', { class: 'ds-g3-pstage-p', max: 100, value: item.percent, 'aria-label': 'upload progress for ' + item.name }) : null),
            i === 0 ? h('button', { type: 'button', class: 'ds-g3-pstage-s', disabled: stages.some((x) => x.busy), onclick: () => onStageSend && onStageSend() }, stages.some((x) => x.busy) ? 'Sending\u2026' : stages.length > 1 ? 'Send ' + stages.length + ' files' : 'Send') : null,
            h('span', { class: 'ds-g3-pstage-x', role: 'button', tabindex: '0', title: item.busy ? 'cancel upload' : 'remove', 'aria-label': (item.busy ? 'cancel upload of ' : 'remove ') + (item.name || 'file'), onclick: (e) => { const ta = e.currentTarget.closest('.ds-g3-comp').querySelector('textarea'); if (onStageCancel) onStageCancel(item.id); setTimeout(() => ta && ta.focus(), 0); }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } }, Icon('x', { size: 18 })))),
        editing
            ? h('div', { key: 'eb', class: 'ds-g3-replybar ds-g3-editbar' },
                h('span', {}, 'Editing your message. Enter to save, Esc to cancel'),
                h('span', { class: 'ds-g3-replyx', role: 'button', tabindex: '0', 'aria-label': 'cancel edit', onclick: () => onCancelEdit && onCancelEdit() }, Icon('x', { size: 14 })))
            : null,
        replyTo
            ? h('div', { key: 'rb', class: 'ds-g3-replybar' },
                h('span', {}, 'Replying to ', h('b', {}, replyTo.username || 'someone')),
                h('span', { class: 'ds-g3-replyx', role: 'button', tabindex: '0', 'aria-label': 'cancel reply', onclick: () => onCancelReply && onCancelReply() }, Icon('x', { size: 14 })))
            : null,
        nope ? h('div', { key: 'box', class: 'ds-g3-box ds-g3-nope' }, nope) : h('div', { key: 'box', class: 'ds-g3-box' + (replyTo ? ' ds-g3-box-reply' : '') + (disabled ? ' is-disabled' : '') },
            onAttach
                ? h('label', { key: 'plus', class: 'ds-g3-plus', title: 'Attach a file', 'aria-label': 'attach a file' },
                    '+',
                    h('input', { type: 'file', multiple: true, class: 'ds-g3-file', tabindex: '-1', onchange: (e) => { const f = e.target.files; if (f && f.length) onAttach(f); e.target.value = ''; } }))
                : null,
            h('textarea', {
                key: 'ta', rows: 1, maxLength, placeholder, value, disabled: !!disabled, autocomplete: 'off',
                'aria-label': disabled && disabledReason ? 'message input: ' + disabledReason : 'message input',
                oninput: (e) => {
                    const comp = e.target.closest('.ds-g3-comp');
                    const pop = comp && comp.querySelector('.ds-g3-acpop');
                    if (pop) { pop.removeAttribute('hidden'); acMark(comp, 0); }
                    if (onInput) onInput(e.target.value);
                },
                onpaste: onPasteFiles ? (e) => {
                    const pasted = Array.from((e.clipboardData && e.clipboardData.items) || []).filter((x) => x.kind === 'file').map((x) => x.getAsFile()).filter(Boolean);
                    if (pasted.length) { e.preventDefault(); onPasteFiles(pasted); }
                } : null,
                onkeydown: (e) => {
                    if (stages.length && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (onStageCancel) onStageCancel(); return; }
                    if (stages.length && e.key === 'Enter' && !e.shiftKey && !e.target.value.trim()) { e.preventDefault(); if (!stages.some((x) => x.busy) && onStageSend) onStageSend(); return; }
                    const open = acAt(e.target.value, mentions, channels);
                    if (open && !open.hidden) {
                        const comp = e.target.closest('.ds-g3-comp');
                        const pick = open.items[open.index];
                        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.shiftKey && !e.altKey) { e.preventDefault(); acState.index = (open.index + (e.key === 'ArrowDown' ? 1 : open.items.length - 1)) % open.items.length; acMark(comp, acState.index); return; }
                        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); acState.dismissed = open.token; comp.querySelector('.ds-g3-acpop')?.setAttribute('hidden', ''); return; }
                        if ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'Enter' && !e.shiftKey && !e.isComposing && open.ready)) { e.preventDefault(); apply(pick.insert, comp, pick.person); return; }
                    }
                    if (onKeyDown) onKeyDown(e, e.target);
                    if (e.defaultPrevented) return;
                    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
                        e.preventDefault();
                        submit(e.target);
                    }
                },
            }),
            h('span', { key: 'cc', class: 'ds-g3-cc' + (count && value.length > maxLength * 0.9 ? ' near' : ''), 'aria-live': 'off' }, count || null),
            onStickers ? h('span', { key: 'st', class: 'ds-g3-compbtn' + (stickersAvailable ? '' : ' is-unavailable'), role: 'button', tabindex: stickersAvailable ? '0' : '-1', 'aria-disabled': stickersAvailable ? 'false' : 'true', title: stickersAvailable ? 'Stickers' : 'No sticker catalogue is available yet', onclick: stickersAvailable && onStickers ? (e) => onStickers(e) : null }, Icon('ref-sticker', { size: 22 })) : null,
            h('span', { key: 'em', class: 'ds-g3-compbtn' + (emojiPop ? ' on' : ''), role: 'button', tabindex: '0', title: 'Emoji', onclick: (e) => onEmoji && onEmoji(e) }, Icon('ref-emoji', { size: 24 }))
        ),
        h('div', { key: 'typ', class: 'ds-g3-typ' }, typing)
    );
}

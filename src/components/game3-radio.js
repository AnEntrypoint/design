import * as webjsx from '../../vendor/webjsx/index.js';
const h = webjsx.createElement;

const VOLUME_MAX = 100;

const channelCard = (ch, acts) => h('div', { key: ch.id, class: 'ds-g3-sbm-item ds-g3-rad-card', 'data-channel': ch.channel, 'data-room-id': ch.roomId || '' },
    h('div', { class: 'ds-g3-tgl' + (ch.on ? ' on' : ''), role: 'switch', tabindex: '0', 'aria-checked': ch.on ? 'true' : 'false', 'aria-label': 'radio in ' + ch.channel, onclick: () => acts.radioSet && acts.radioSet(ch.channel, { on: !ch.on }), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); acts.radioSet && acts.radioSet(ch.channel, { on: !ch.on }); } } },
        h('div', null,
            h('div', { class: 'ds-g3-tgl-label' }, ch.channel),
            h('div', { class: 'ds-g3-tgl-sub' }, ch.on ? 'radio is on' : 'radio is off')),
        h('div', { class: 'ds-g3-sw2', 'aria-hidden': 'true' })),
    h('div', { class: 'ds-g3-row2' },
        h('input', { class: 'ds-g3-fi ds-g3-rad-name', maxlength: '32', placeholder: 'station name', value: ch.name || '', 'aria-label': 'station name for ' + ch.channel, onchange: (e) => acts.radioSet && acts.radioSet(ch.channel, { name: e.target.value }) }),
        h('input', { class: 'ds-g3-fi ds-g3-rad-url', placeholder: 'stream address, https://', value: ch.url || '', 'aria-label': 'stream address for ' + ch.channel, onchange: (e) => acts.radioSet && acts.radioSet(ch.channel, { url: e.target.value.trim() }) })),
    h('p', { class: 'ds-g3-hint ds-g3-rad-room' }, 'room id ' + (ch.roomId || 'loading') + ' (the bridge uses this id)'),
    h('div', { class: 'ds-g3-gradrow' },
        h('span', { class: 'ds-g3-hint' }, 'volume'),
        h('input', { class: 'ds-g3-range ds-g3-rad-vol', type: 'range', min: '0', max: String(VOLUME_MAX), value: String(Math.round((ch.volume == null ? 1 : ch.volume) * VOLUME_MAX)), 'aria-label': 'radio volume for ' + ch.channel, onchange: (e) => acts.radioSet && acts.radioSet(ch.channel, { volume: Number(e.target.value) / VOLUME_MAX }) }),
        h('span', { class: 'ds-g3-hint ds-g3-rad-pct' }, Math.round((ch.volume == null ? 1 : ch.volume) * VOLUME_MAX) + '%')));

export function Game3RadioPane({ radio = null, acts = {} } = {}) {
  if (!radio || !radio.serverId) return [h('h2', { key: 'h' }, 'Radio'), h('p', { key: 'n', class: 'ds-g3-hint' }, 'open a server to configure its radio')];
  return [
    h('h2', { key: 'h' }, 'Radio'),
    h('p', { key: 'sub', class: 'ds-g3-hint' }, 'Each voice channel has its own station. The bridge decodes the stream and mixes it into that channel for Zellous and Discord listeners while it serves the channel. Only admins can change it. The bridge operator needs ffmpeg installed on the bridge host to decode streams. The address is visible to everyone in the server, so do not put a password in it.'),
    radio.channels.length ? h('div', { key: 'list', class: 'ds-g3-sbm-list' }, radio.channels.map((ch) => channelCard(ch, acts))) : h('p', { key: 'none', class: 'ds-g3-hint' }, 'this server has no voice channels'),
    h('p', { key: 'rooms', class: 'ds-g3-hint' }, 'The list is the server\'s voice channels. A room the bridge serves that is not listed here needs a voice channel with the same name first.'),
  ];
}

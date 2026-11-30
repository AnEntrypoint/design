export const guestsFor = (s, channel) => (channel && (s.voiceGuests || {})[channel.id]) || [];

export const withGuests = (participants, s, channel) => {
  const guests = guestsFor(s, channel);
  if (!guests.length) return participants;
  const hidden = new Set((s.voiceBridgeKeys || {})[channel.id] || []);
  const isHidden = (p) => hidden.has(p.id) || (typeof p.key === 'string' && p.key.startsWith('nostr-') && p.key.length > 6 && [...hidden].some((pk) => pk.startsWith(p.key.slice(6))));
  return participants.filter((p) => !isHidden(p)).concat(guests.map((g) => ({ id: g.id, name: g.name, avatar: g.avatar || '', speaking: !!g.speaking, muted: !!g.muted, deafened: !!g.deafened, via: 'discord', isLocal: false, videoKey: null })));
};

export const voiceChannelOf = (s) => (s.channels || []).find((c) => c.name === s.voiceChannelName && c.type === 'voice') || (s.channels || []).find((c) => c.name === s.voiceChannelName) || null;

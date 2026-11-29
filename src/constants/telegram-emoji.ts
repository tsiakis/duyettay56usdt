type EmojiName =
    | 'eyes'
    | 'globe'
    | 'pin'
    | 'watch'
    | 'laptop'
    | 'smile'
    | 'card'
    | 'moneyFace'
    | 'call'
    | 'cool'
    | 'devil';

const CUSTOM_EMOJI: Record<EmojiName, { id: string; codePoint: number }> = {
    eyes: { id: '5224234361557115798', codePoint: 0x1f440 },
    globe: { id: '5316878305075404851', codePoint: 0x1f30d },
    pin: { id: '5298528899116853058', codePoint: 0x1f4cd },
    watch: { id: '5857092222050111367', codePoint: 0x231a },
    laptop: { id: '5260382369688333746', codePoint: 0x1f4bb },
    smile: { id: '5008025248314950702', codePoint: 0x1f600 },
    card: { id: '5267300544094948794', codePoint: 0x1f4b3 },
    moneyFace: { id: '5420153860314405686', codePoint: 0x1f911 },
    call: { id: '5280870746669725232', codePoint: 0x1f919 },
    cool: { id: '5960565277065222929', codePoint: 0x1f60e },
    devil: { id: '5194939149840319858', codePoint: 0x1f608 },
};

export const tgEmoji = (name: EmojiName): string => {
    const { id, codePoint } = CUSTOM_EMOJI[name];

    return `<tg-emoji emoji-id="${id}">${String.fromCodePoint(codePoint)}</tg-emoji>`;
};

export const tgTime = (date: Date, format = 'wDT'): string => {
    const unix = Math.floor(date.getTime() / 1000);
    const fallback = date.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

    return `<tg-time unix="${unix}" format="${format}">${escapeHtml(fallback)}</tg-time>`;
};

export const escapeHtml = (value: string): string =>
    value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

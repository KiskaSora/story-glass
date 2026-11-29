import { SGFiles } from './files.js';

const SGLibrary = (() => {
    const kinds = {
        auto: 'Автоопределение',
        'persona-active': 'Активная персона SillyTavern',
        'persona-fixed': 'Выбранная персона SillyTavern',
        card: 'Карточка персонажа SillyTavern',
        shared: 'Аватарка из библиотеки Story Glass',
        custom: 'Загруженная аватарка',
        none: 'Без аватарки',
    };
    const idPattern = /^sg-[a-f0-9-]{20,60}$/;
    const maxCharacters = 1000;
    const normalizedName = value => String(value ?? '').trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');

    const safeId = value => typeof value === 'string' && idPattern.test(value) ? value : '';
    const nativeId = value => typeof value === 'string' && value.length > 0 && value.length <= 250
        && value !== '.' && value !== '..' && value !== 'none' && !/[\\/\u0000-\u001f]/.test(value) ? value : '';

    function newId() {
        if (globalThis.crypto?.randomUUID) return 'sg-' + crypto.randomUUID();
        const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
        return 'sg-' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    }

    function binding(raw, fallback = 'auto') {
        const kind = typeof raw?.kind === 'string' && Object.hasOwn(kinds, raw.kind) ? raw.kind : fallback;
        const id = kind === 'shared' ? safeId(raw?.id)
            : kind === 'persona-fixed' || kind === 'card' ? nativeId(raw?.id) : '';
        return { kind, id };
    }

    function identity(raw) {
        const id = safeId(raw?.id);
        const name = typeof raw?.name === 'string' ? raw.name.trim().slice(0, 100) : '';
        if (!id || !name) return null;
        return {
            id, name,
            aliases: Array.isArray(raw.aliases) ? raw.aliases.filter(value => typeof value === 'string')
                .map(value => value.trim().slice(0, 100)).filter(Boolean).slice(0, 30) : [],
            color: /^#[a-f0-9]{6}$/i.test(raw.color) ? raw.color : '#bd9daa',
            avatarFile: SGFiles.reference(raw.avatarFile),
            avatarBinding: binding(raw.avatarBinding),
            origin: typeof raw.origin === 'string' && /^[a-f0-9]{64}$/.test(raw.origin) ? raw.origin : '',
        };
    }

    function validate(raw) {
        const entries = new Map();
        for (const item of Array.isArray(raw?.characters) ? raw.characters.slice(0, maxCharacters) : []) {
            const person = identity(item);
            if (person && !entries.has(person.id)) entries.set(person.id, person);
        }
        const player = binding(raw?.playerBinding);
        return {
            characters: [...entries.values()],
            playerBinding: ['auto', 'persona-active', 'persona-fixed', 'none'].includes(player.kind) ? player : binding(),
        };
    }

    function overrideKey(person) {
        return safeId(person.libraryId) || 'local:' + person.id;
    }

    function overrides(raw) {
        const people = {};
        for (const [key, item] of Object.entries(raw?.people ?? {}).slice(0, 200)) {
            if (!safeId(key) && !/^local:.{1,100}$/u.test(key)) continue;
            people[key] = { binding: binding(item?.binding), file: SGFiles.reference(item?.file) };
        }
        return { player: raw?.player ? binding(raw.player) : null, people };
    }

    function hydrate(person, entries) {
        const shared = entries.get(safeId(person.libraryId));
        if (!shared) return person;
        const { name, aliases, color, avatarFile, avatarBinding } = shared;
        return { ...person, name, aliases: [...aliases], color, avatarFile, avatarBinding };
    }

    function slim(profile) {
        return {
            ...profile,
            profiles: profile.profiles.map(person => {
                if (!safeId(person.libraryId)) return person;
                const { name, aliases, color, avatar, avatarFile, avatarBinding, ...placement } = person;
                return placement;
            }),
        };
    }

    function catalog(c) {
        const personas = Object.entries(c?.powerUserSettings?.personas ?? c?.power_user?.personas ?? {})
            .filter(([id]) => nativeId(id))
            .map(([id, name]) => ({ id, name: typeof name === 'string' && name || id }));
        const cards = (Array.isArray(c?.characters) ? c.characters : []).filter(card => nativeId(card?.avatar))
            .map(card => ({ id: card.avatar, name: card.name || card.avatar }));
        const cardNames = new Map();
        for (const card of cards) {
            const key = normalizedName(card.name);
            cardNames.set(key, cardNames.has(key) ? '' : card.id);
        }
        return { personas, cards, cardNames };
    }

    function nativePath(kind, value, revisions) {
        const id = nativeId(value);
        if (!id) return '';
        const revision = revisions?.get(kind + ':' + id);
        const folder = kind === 'card' ? 'characters' : 'User%20Avatars';
        return '/' + folder + '/' + encodeURIComponent(id) + (revision ? '?sg=' + revision : '');
    }

    function choose(person, { entries, appearance, player, active, catalog, revisions }) {
        if (!person) return '';
        const override = appearance.people[overrideKey(person)];
        const file = override ? override.file : person.avatarFile;
        let source = override ? override.binding : binding(person.avatarBinding);
        if (source.kind === 'none') return '';
        if (source.kind === 'auto') {
            // A chat-level override replaces the inherited avatar policy.
            if (file) return file.path;
            if (!override && person.avatar) return person.avatar;
            if (person.role === 'player') source = appearance.player ?? player;
        }
        const known = (list, id) => list.some(item => item.id === id);
        switch (source.kind) {
            case 'none': return '';
            case 'persona-active': return nativePath('persona', active, revisions);
            case 'persona-fixed': return known(catalog.personas, source.id) ? nativePath('persona', source.id, revisions) : '';
            case 'card': return known(catalog.cards, source.id) ? nativePath('card', source.id, revisions) : '';
            case 'shared': return entries.get(source.id)?.avatarFile?.path ?? file?.path ?? '';
            case 'custom': return file?.path ?? '';
            default: {
                if (person.role === 'player') return nativePath('persona', active, revisions) || person.fallback || '';
                if (person.fallback) return person.fallback;
                const matched = new Set([person.name, ...(person.aliases ?? [])]
                    .map(name => catalog.cardNames?.get(normalizedName(name))).filter(Boolean));
                return matched.size === 1 ? nativePath('card', [...matched][0], revisions) : '';
            }
        }
    }

    async function adopt(profile, library, hash, normalize = text => String(text).trim().toLowerCase()) {
        const entries = new Map(library.characters.map(person => [person.id, person]));
        const origins = new Map(library.characters.filter(p => p.origin).map(p => [p.origin, p.id]));
        const roster = profile.profiles.map(p => p.id).sort();
        const placements = [];
        for (const person of profile.profiles) {
            const explicit = safeId(person.libraryId);
            const fileHash = person.avatarFile?.hash;
            const selected = binding(person.avatarBinding);
            const native = ['persona-fixed','card'].includes(selected.kind) && selected.id
                ? selected.kind + ':' + selected.id : '';
            // A legacy display name (or a name-derived ID) alone is never a merge key.
            const hasStableId = /^(user:[a-z0-9]{8,}|legacy-person-[A-Z]+$)/.test(person.id);
            const origin = fileHash || native || hasStableId
                ? await hash(new TextEncoder().encode(JSON.stringify([roster, person.id, normalize(person.name), fileHash || native || 'legacy'])))
                : '';
            const id = explicit || (origin && origins.get(origin)) || newId();
            if (!entries.has(id)) {
                if (entries.size >= maxCharacters) throw new Error('В библиотеке уже 1000 персонажей.');
                const entry = identity({ ...person, id, origin });
                if (!entry) throw new Error('В профиле есть персонаж без имени.');
                entries.set(id, entry);
                if (origin) origins.set(origin, id);
            }
            placements.push({ ...person, libraryId: id });
        }
        return { profile: { ...profile, profiles: placements }, library: { ...library, characters: [...entries.values()] } };
    }

    return { kinds, maxCharacters, newId, nativeId, safeId, binding, validate, identity, overrides, overrideKey, hydrate, slim, catalog, nativePath, choose, adopt };
})();
export { SGLibrary };

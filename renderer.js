import { SGCore } from './core.js';
import { SGFiles } from './files.js';
import { SGGroups } from './groups.js';
import { SGLibrary } from './library.js';
import { SGProfiles } from './profiles.js';
import { SGData } from './data.js';

function startStoryGlass(host, runnerWindow = null, runnerCss = '') {
    const doc = host.document;
    const SLOT = '__storyGlassV01';
    const PREFIX = 'storyglass.v01.';
    const lifetime = runnerWindow ?? host;
    const C = SGCore;
    const current = host[SLOT];
    if (current?.native && runnerWindow)
        return null;
    if (typeof current === 'function')
        current();
    const ctx = () => host.SillyTavern?.getContext?.();
    const E = (tag, cl, text) => {
        const e = doc.createElement(tag);
        if (cl)
            e.className = cl;
        if (text !== undefined)
            e.textContent = text;
        return e;
    };
    const B = (text, fn, title) => {
        const b = E('button', 'sg-btn', text);
        b.type = 'button';
        b.title = title || text;
        b.addEventListener('click', fn);
        return b;
    };
    const append = (e, ...children) => {
        e.append(...children.filter(Boolean));
        return e;
    };
    const row = (...children) => append(E('div', 'sg-row'), ...children);
    const note = t => E('div', 'sg-note', t);
    const heading = t => E('div', 'sg-heading', t);
    const themeNames = { dark: 'Dark Glass', higanbana: 'Higanbana', otome: 'Sweet Otome', minimal: 'Minimal' };
    const roleNames = { main: 'Основной', player: 'Игрок', npc: 'NPC', child: 'Ребёнок' };
    const icons = {
        scene: '<path d="M8 3l4 2 4-2 5 4-3 4-2-1v11H8V10l-2 1-3-4z"/>', cast: '<circle cx="9" cy="7" r="3"/><circle cx="17" cy="10" r="2"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 15a4 4 0 0 1 5 4v1"/>', events: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h7"/>', chat: '<path d="M21 11a8 8 0 0 1-8 8H8l-5 3 1-6a8 8 0 0 1 7-13h2a8 8 0 0 1 8 8Z"/><path d="M8 11h8"/>', more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
    };
    const legacyEyeIcons = {
        eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
        hide: '<path d="M3 3l18 18M10 5c7-1 12 7 12 7a16 16 0 0 1-3 4M6 6a17 17 0 0 0-4 6s4 7 10 7c2 0 4-.7 5-1.6"/>',
    };
    const settingIcons = {
        plus: 'M12 5v14M5 12h14', back: 'm15 5-7 7 7 7', next: 'm9 5 7 7-7 7', close: 'm6 6 12 12M18 6 6 18',
        look: 'M12 3v18M3 12h18M6 6l12 12M18 6 6 18', settings: 'M5 4v16m7-16v16m7-16v16M2 8h6m1 8h6m1-7h6',
        library: 'M4 5h4v14H4zm6 0h4v14h-4zm6 1 3-1 3 13-3 1z', group: 'M4 7h16v13H4zM4 7V4h7l2 3',
        main: 'M4 5h16v14H4zm4 10 2-4 2 2 3-3 2 5z', hidden: 'm4 4 16 16M6 8l-3 4s4 6 9 6c2 0 3-.4 5-1M10 6c5-1 9 3 11 6l-2 3',
        time: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-16v6l4 2', weather: 'M6 19h12a4 4 0 1 0-1-8 5 5 0 0 0-10 1 4 4 0 0 0-1 7Z',
        place: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Zm-7 2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
        mood: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM8 14q4 5 8 0M9 9h.1m5.9 0h.1', pose: 'M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM4 10l8 2 8-2m-8 2v4m0 0-5 5m5-5 5 5',
        stats: 'M12 20S3 14 3 8a5 5 0 0 1 9-2 5 5 0 0 1 9 2c0 6-9 12-9 12Z', thoughts: 'M8 16a6 6 0 1 1 2-11 6 6 0 1 1 2 10ZM6 19h.1M3 21h.1',
        inventory: 'M4 7h16v13H4zm0 4h16M9 7V4h6v3m-5 7h4', money: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v10m3-8h-5a1.5 1.5 0 0 0 0 3h4a1.5 1.5 0 0 1 0 3H9',
        health: 'M3 12h5l2-6 3 12 2-6h6', graph: 'M4 4v16h16M7 15l4-4 3 2 5-6',
        prompt: 'm8 6-5 6 5 6m8-12 5 6-5 6m-3-14-2 16', storage: 'M4 5h16v6H4zm0 8h16v6H4zm3-5h.1m-.1 8h.1',
        transfer: 'M7 3v16m-4-4 4 4 4-4m6 6V5m-4 4 4-4 4 4',
    };

    function settingsIcon(key) {
        const box = E('span', 'sg-ui-icon');
        const path = settingIcons[key];
        box.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (path ? '<path d="' + path + '"/>' : icons[key]) + '</svg>';
        return box;
    }

    function settingsButton(key, label, action, showLabel = false) {
        const button = E('button', 'sg-ui-action');
        button.type = 'button';
        button.title = label;
        button.setAttribute('aria-label', label);
        button.addEventListener('click', action);
        button.append(settingsIcon(key));
        if (showLabel) button.append(E('span', '', label));
        return button;
    }

    function icon(k) {
        const n = E('span', 'sg-icon');
        n.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[k] + '</svg>';
        return n;
    }

    function ib(k, title, fn) {
        const b = B('', fn, title);
        b.setAttribute('aria-label', title);
        b.append(icon(k));
        return b;
    }
    let style = null;
    let chatData = null;
    let checkOrder = true;
    const touched = new Set();
    let indexedRevision = -1;
    let wandItem = null;
    let wandThemeObserver;
    let refreshPeople = false;
    const pendingAvatars = new WeakMap();
    const avatarObserver = typeof host.IntersectionObserver === 'function'
        ? new host.IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const image = entry.target;
                const source = pendingAvatars.get(image);
                avatarObserver.unobserve(image);
                pendingAvatars.delete(image);
                if (image.isConnected && source) image.src = source;
            }
        }, { rootMargin: '160px' }) : null;
    const performanceStats = { hits: 0, misses: 0, samples: [], last: null };
    let indexKey = '';
    let seedKey = '';
    let cfg = C.defaults(), chatKey = '', cardKey = '', storageKey = '', profileFallbackKey = '', cardProfile = C.defaults(), chatProfile = C.defaults(), legacyAppearance = null, lastBuild = { known: new Map(), records: new Map() }, revision = 0, frame = null, stopped = false, settings = null, settingsTab = 'people', status = '', area = null, observer = null, cache = new WeakMap(), parseKey = '', generation = null, lastClean = 'Не запускалась';
    const widgets = new Map(), subs = [];

    let databaseRequest;
    let profileReady = false;
    let profileReadFailed = false;
    let profileLoad;
    let saveSequence = 0;

    function legacyValue(key) {
        try {
            return host.localStorage.getItem(PREFIX + key);
        } catch {
            return null;
        }
    }

    function database() {
        if (!databaseRequest) {
            databaseRequest = new Promise((resolve, reject) => {
                const request = host.indexedDB.open('StoryGlass', 1);
                request.onupgradeneeded = () => request.result.createObjectStore('profiles');
                request.onsuccess = () => {
                    const db = request.result;
                    db.onversionchange = () => {
                        db.close();
                        databaseRequest = undefined;
                    };
                    resolve(db);
                };
                request.onerror = () => reject(request.error);
                request.onblocked = () => reject(new Error('База Story Glass занята другой вкладкой.'));
            }).catch(error => {
                databaseRequest = undefined;
                throw error;
            });
        }
        return databaseRequest;
    }

    const imageFiles = SGFiles.imageStore(host, ctx);
    const settingsNamespace = 'StoryGlass';
    let saveQueue = Promise.resolve();
    let legacyProfile = false;

    function serverEntries() {
        return ctx()?.extensionSettings?.[settingsNamespace]?.entries;
    }

    async function readLegacy(key) {
        try {
            const db = await database();
            const stored = await new Promise((resolve, reject) => {
                const request = db.transaction('profiles').objectStore('profiles').get(PREFIX + key);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
            if (stored != null) return { value: stored, source: 'idb' };
        } catch { }
        const previous = legacyValue(key);
        return { value: previous, source: previous == null ? '' : 'local' };
    }

    async function readValue(key) {
        const values = serverEntries();
        if (values && Object.hasOwn(values, key)) return values[key];
        return (await readLegacy(key)).value;
    }

    async function backupLegacy(key, blob) {
        const db = await database();
        const backup = PREFIX + 'backup:' + key;
        await new Promise((resolve, reject) => {
            const tx = db.transaction('profiles', 'readwrite');
            tx.oncomplete = resolve;
            tx.onabort = () => reject(tx.error || new Error('Резервная копия не сохранилась.'));
            tx.objectStore('profiles').put(blob, backup);
        });
        const saved = (await readLegacy('backup:' + key)).value;
        if (!(saved instanceof host.Blob) || await SGFiles.hash(new Uint8Array(await saved.arrayBuffer()))
            !== await SGFiles.hash(new Uint8Array(await blob.arrayBuffer()))) throw new Error('Не удалось проверить резервную копию.');
    }

    function hasInlineAvatar(value) {
        if (typeof value === 'string') return /^data:image\//i.test(value);
        return value && typeof value === 'object' && Object.values(value).some(hasInlineAvatar);
    }

    function writeValues(entries, verify = false, raw = false) {
        if (!raw) entries = storageEntries(entries);
        entries = entries.map(([key, value]) => {
            const snapshot = structuredClone(key.startsWith('profile:') && value?.profiles
                ? SGLibrary.slim(value) : value);
            if (snapshot?.profiles) {
                for (const person of snapshot.profiles) {
                    if (!person.avatar) delete person.avatar;
                }
            }
            return [key, snapshot];
        });
        const operation = saveQueue.then(async () => {
            const c = ctx();
            if (!c?.extensionSettings || !c.saveSettingsDebounced) throw new Error('SillyTavern ещё не загрузил настройки.');
            const namespace = c.extensionSettings[settingsNamespace] ??= { entries: {} };
            const values = namespace.entries ??= {};
            const previous = new Map();
            for (const [key, value] of entries) {
                if (hasInlineAvatar(value)) throw new Error('Сначала перенесите аватарки в разделе «Профиль».');
                previous.set(key, values[key]);
            }
            for (const [key, value] of entries) values[key] = value;
            c.saveSettingsDebounced();
            if (!verify) return;
            try {
                for (let attempt = 0; attempt < 8; attempt++) {
                    if (attempt > 0) await new Promise(resolve => host.setTimeout(resolve, 450));
                    const response = await host.fetch('/api/settings/get', {
                        method: 'POST', headers: c.getRequestHeaders(), body: '{}', cache: 'no-store',
                        signal: AbortSignal.timeout(5000),
                    });
                    if (!response.ok) throw new Error('Не удалось проверить настройки на сервере.');
                    const data = await response.json();
                    const persisted = JSON.parse(data.settings).extension_settings?.[settingsNamespace]?.entries;
                    if (persisted && entries.every(([key, value]) => JSON.stringify(persisted[key]) === JSON.stringify(value))) return;
                }
                throw new Error('SillyTavern не подтвердил запись настроек. Исходный профиль сохранён.');
            } catch (error) {
                for (const [key, value] of previous) {
                    if (value === undefined) delete values[key];
                    else values[key] = value;
                }
                c.saveSettingsDebounced();
                throw error;
            }
        });
        saveQueue = operation.catch(() => {});
        return operation;
    }

    const globalLibraryKey = 'global:characters';
    let appearance = SGLibrary.overrides();
    let nativeModule;
    let latestPersona = '';
    let nativeObserver;
    let personaListObserver;
    let nativeCatalog = { personas: [], cards: [] };
    const nativeRevisions = new Map();
    let nativeTimestamp = 0;
    const appearanceKey = SGProfiles.appearanceKey;

    let cachedLibraryValue;
    let cachedLibrary = SGLibrary.validate();
    let cachedEntries = new Map();

    function library() {
        const stored = serverEntries()?.[globalLibraryKey];
        if (stored !== cachedLibraryValue) {
            cachedLibraryValue = stored;
            cachedLibrary = SGLibrary.validate(stored);
            cachedEntries = new Map(cachedLibrary.characters.map(person => [person.id, person]));
        }
        return cachedLibrary;
    }

    function libraryEntries(source = library()) {
        return new Map(source.characters.map(person => [person.id, person]));
    }

    function activePersona(c = ctx()) {
        return SGLibrary.nativeId(nativeModule?.user_avatar || latestPersona || c?.user_avatar || c?.userAvatar);
    }

    function hydrateProfile(raw, source = library()) {
        if (!raw || !Array.isArray(raw.profiles)) return raw;
        const entries = libraryEntries(source);
        return { ...raw, profiles: raw.profiles.map(person => SGLibrary.hydrate(person, entries)) };
    }

    function refreshNative(id, kind) {
        nativeCatalog = SGLibrary.catalog(ctx());
        if (kind) {
            const revision = nativeTimestamp = Math.max(Date.now(), nativeTimestamp + 1);
            if (SGLibrary.nativeId(id)) nativeRevisions.set(kind + ':' + id, revision);
            else {
                const entries = kind === 'persona' ? nativeCatalog.personas : nativeCatalog.cards;
                for (const item of entries) nativeRevisions.set(kind + ':' + item.id, revision);
            }
        }
        revision++;
        schedule();
    }

    function remapCard(oldValue, newValue) {
        const oldId = SGLibrary.nativeId(oldValue), newId = SGLibrary.nativeId(newValue);
        refreshNative(newId, 'card');
        if (!oldId || !newId || oldId === newId) return;
        const source = library();
        const replace = binding => binding?.kind === 'card' && binding.id === oldId
            ? { kind: 'card', id: newId } : binding;
        const characters = source.characters.map(person => {
            const binding = replace(person.avatarBinding);
            return binding === person.avatarBinding ? person : { ...person, avatarBinding: binding };
        });
        const previousOwner = SGProfiles.cardId(oldId), newOwner = SGProfiles.cardId(newId);
        const previousCard = serverEntries()?.['locator:card:' + previousOwner] || previousOwner;
        const entries = [['locator:card:' + newOwner, previousCard]];
        if (characters.some((person, i) => person !== source.characters[i])) {
            entries.push([globalLibraryKey, { ...source, characters }]);
        }
        for (const [key, value] of Object.entries(serverEntries() ?? {})) {
            if (!key.startsWith('chat-avatars:')) continue;
            const next = SGLibrary.overrides(value);
            let changed = false;
            for (const item of Object.values(next.people)) {
                const binding = replace(item.binding);
                changed ||= binding !== item.binding;
                item.binding = binding;
            }
            if (changed) entries.push([key, next]);
        }
        writeValues(entries, true).then(() => {
            if (stopped || !profileReady) return;
            chatKey = '';
            schedule();
        }).catch(error => console.warn('[Story Glass] Native card binding:', error));
    }

    function initNative(c) {
        nativeCatalog = SGLibrary.catalog(c);
        if (!activePersona(c)) {
            // The release build exposes the active avatar as a live module export.
            import(new URL('scripts/personas.js', doc.baseURI).href).then(module => {
                if (!stopped) {
                    nativeModule = module;
                    refreshNative();
                }
            }).catch(() => {});
        }
        on(c, 'PERSONA_CHANGED', id => {
            latestPersona = SGLibrary.nativeId(id);
            refreshNative();
        });
        on(c, 'PERSONA_UPDATED', id => refreshNative(id?.avatarId ?? id, 'persona'));
        for (const event of ['PERSONA_CREATED', 'PERSONA_RENAMED', 'PERSONA_DELETED']) {
            on(c, event, () => refreshNative());
        }
        on(c, 'CHARACTER_EDITED', event => refreshNative(event?.detail?.character?.avatar, 'card'));
        on(c, 'CHARACTER_RENAMED', remapCard);
        for (const event of ['CHARACTER_DELETED', 'CHARACTER_DUPLICATED']) {
            on(c, event, () => refreshNative());
        }
        on(c, 'APP_READY', () => refreshNative());
    }

    function observeNativeAvatars(chat) {
        nativeObserver?.disconnect();
        nativeObserver = new host.MutationObserver(records => {
            for (const record of records) {
                const image = record.target;
                if (!image.matches('.mes .avatar img')) continue;
                // Native replacements may refresh the same filenames, including inactive fixed personas.
                if (record.oldValue === image.getAttribute('src')) {
                    refreshNative('', 'persona');
                    break;
                }
                if (image.closest('.mes')?.getAttribute('is_user') === 'true') {
                    refreshNative();
                    break;
                }
            }
        });
        nativeObserver.observe(chat, { subtree: true, attributes: true, attributeFilter: ['src'], attributeOldValue: true });

        if (!personaListObserver) {
            const list = doc.getElementById('user_avatar_block');
            if (!list) return;
            personaListObserver = new host.MutationObserver(records => {
                if (records.some(record => record.addedNodes.length)) refreshNative('', 'persona');
            });
            personaListObserver.observe(list, { childList: true, subtree: true });
        }
    }

    async function stageLibrary(profile, imported = false, playerOverride) {
        const source = library();
        const staged = await SGLibrary.adopt(profile, source, SGFiles.hash, C.norm);
        const entries = libraryEntries(staged.library);
        const nextAppearance = SGLibrary.overrides(appearance);
        if (imported && playerOverride !== undefined) nextAppearance.player = playerOverride ? SGLibrary.binding(playerOverride) : null;
        if (imported) {
            for (const person of staged.profile.profiles) {
                const shared = entries.get(person.libraryId);
                const source = SGLibrary.binding(person.avatarBinding);
                const explicit = source.kind !== 'auto' || person.avatarFile;
                if (explicit && (JSON.stringify(source) !== JSON.stringify(shared.avatarBinding)
                    || person.avatarFile?.hash !== shared.avatarFile?.hash)) {
                    nextAppearance.people[SGLibrary.overrideKey(person)] = { binding: source, file: person.avatarFile || null };
                }
            }
        }
        return {
            library: staged.library,
            profile: C.validate(hydrateProfile(staged.profile, staged.library)),
            appearance: nextAppearance,
        };
    }

    function avatarSource(person) {
        const player = library().playerBinding;
        const candidate = person?.fallback?.startsWith('/characters/')
            ? { ...person, fallback: SGLibrary.nativePath('card', decodeURIComponent(person.fallback.slice(12)), nativeRevisions) }
            : person;
        return SGLibrary.choose(candidate, {
            entries: cachedEntries, appearance, player,
            active: activePersona(), catalog: nativeCatalog, revisions: nativeRevisions,
        });
    }


    function readProfile(value, scope) {
        let raw = {};
        try {
            raw = typeof value === 'string' ? JSON.parse(value) : value;
        } catch { }
        return C.validate({ ...hydrateProfile(raw), scope });
    }

    function showStatus(message) {
        status = message;
        if (settings) settings.info.textContent = message;
    }

    function storageError(error) {
        return error?.name === 'QuotaExceededError'
            ? 'Браузер не выделил место для профиля Story Glass.'
            : 'Хранилище Story Glass в браузере недоступно.';
    }

    function keyFor(c) {
        return SGProfiles.identity(c, serverEntries());
    }

    function profileSnapshot(profile) {
        return SGLibrary.slim(structuredClone(profile));
    }

    function globalBaseline() {
        const defaults = SGProfiles.defaults(serverEntries()?.[SGProfiles.globalKey]);
        return C.validate({ ...C.defaults(), ...defaults, scope: 'card' });
    }

    function storageEntries(entries) {
        const k = keyFor(ctx());
        const result = new Map(entries);
        const values = serverEntries() ?? {};
        const hasChat = k.chat && (result.has(SGProfiles.chatKey(k.chat)) || result.has(appearanceKey(k.chat)));
        if (hasChat) {
            const look = appearanceKey(k.chat);
            if (legacyAppearance && !result.has(look) && !values[look]) result.set(look, appearance);
            const loc = SGProfiles.locator(k.card, k.name);
            result.set(loc, { ...values[loc], retired: false, id: k.chat, tag: k.tag || values[loc]?.tag || '' });
            const key = SGProfiles.chatKey(k.chat);
            if (!result.has(key) && !serverEntries()?.[key]) {
                result.set(key, { parent: k.card, name: k.name, overrides: {} });
            }
        }
        return [...result].map(([key, value]) => {
            if (!value?.profiles) return [key, value];
            if (key.startsWith('card-profile:')) {
                const legacyKey = value.scope === cfg.scope ? profileFallbackKey : values[key]?.legacyKey;
                return [key, { ...(legacyKey ? { legacyKey } : {}),
                    overrides: SGProfiles.diff(profileSnapshot(globalBaseline()), profileSnapshot(value)) }];
            }
            if (key.startsWith('chat-profile:')) {
                const legacyKey = profileFallbackKey || values[key]?.legacyKey;
                return [key, { parent: k.card, name: k.name, ...(legacyKey ? { legacyKey } : {}),
                    overrides: SGProfiles.diff(profileSnapshot(cardProfile), profileSnapshot(value)) }];
            }
            return [key, value];
        });
    }

    async function oldCard(k) {
        for (const owner of new Set([k.card, k.owner])) {
            const key = 'profile:' + owner;
            const value = await readValue(key);
            if (value != null) return { key, value };
        }
        return null;
    }

    async function oldChat(k) {
        const location = serverEntries()?.[SGProfiles.locator(k.card, k.name)];
        if (location?.retired) return null;
        const aliases = location?.legacyNames ?? [];
        const filenames = new Set([...SGProfiles.legacyNames(k), ...aliases.flatMap(name => [name, name + '.jsonl'])]);
        for (const owner of new Set([k.card, k.owner])) {
            for (const name of filenames) {
                const id = owner + '|chat:' + name;
                const oldScope = await readValue('scope:' + id);
                const avatars = serverEntries()?.[appearanceKey(id)];
                const key = 'profile:' + id;
                const value = oldScope === 'card' ? null : await readValue(key);
                if (value != null || avatars != null) return { key, value, avatars };
            }
        }
        return null;
    }

    function load(c) {
        const k = keyFor(c);
        if (chatKey === k.chat && cardKey === k.card) return profileReady;
        closeSettings();
        clear();
        chatKey = k.chat;
        cardKey = k.card;
        storageKey = '';
        profileReady = false;
        profileReadFailed = false;
        profileFallbackKey = '';
        status = '';
        revision++;
        performanceStats.hits = 0;
        performanceStats.misses = 0;
        performanceStats.samples.length = 0;
        performanceStats.last = null;
        chatData = null;
        checkOrder = true;
        touched.clear();
        lastBuild = { known: new Map(), records: new Map() };
        lastClean = 'Не запускалась';
        refreshPeople = false;
        if (!k.chat) { profileLoad = Promise.resolve(); return false; }

        const isCurrent = () => {
            const now = keyFor(ctx());
            return !stopped && profileLoad === pending && now.chat === k.chat && now.card === k.card;
        };
        const pending = (async () => {
            const values = serverEntries() ?? {};
            const cardRecord = values[SGProfiles.cardKey(k.card)];
            const chatRecord = values[SGProfiles.chatKey(k.chat)];
            try {
                const [previousCard, previousChat] = await Promise.all([
                    cardRecord ? null : oldCard(k),
                    chatRecord ? null : oldChat(k),
                ]);
                if (!isCurrent()) return;
                const source = profileSnapshot(globalBaseline());
                cardProfile = cardRecord ? readProfile(SGProfiles.apply(source, cardRecord.overrides), 'card')
                    : previousCard ? readProfile(previousCard.value, 'card') : globalBaseline();
                const chatValue = chatRecord?.parent === k.card
                    ? SGProfiles.apply(profileSnapshot(cardProfile), chatRecord.overrides)
                    : previousChat?.value;
                chatProfile = chatValue != null ? readProfile(chatValue, 'chat') : { ...cardProfile, scope: 'chat' };
                const hasOverrides = Boolean(chatRecord?.overrides && Object.keys(chatRecord.overrides).length || previousChat?.value != null);
                cfg = hasOverrides ? chatProfile : cardProfile;
                storageKey = hasOverrides ? SGProfiles.chatKey(k.chat) : SGProfiles.cardKey(k.card);
                appearance = SGLibrary.overrides(values[appearanceKey(k.chat)] ?? previousChat?.avatars);
                legacyAppearance = previousChat?.avatars ?? null;
                profileFallbackKey = hasOverrides ? previousChat?.key || chatRecord?.legacyKey || ''
                    : previousCard?.key || cardRecord?.legacyKey || '';
                legacyProfile = cfg.profiles.some(person => person.avatar) && Boolean(profileFallbackKey);
                profileReady = true;
                schedule();
            } catch (error) {
                if (!isCurrent()) return;
                profileReadFailed = true;
                console.warn('[Story Glass] Profile load:', error);
                status = 'Не удалось прочитать настройки. Проверьте восстановление в менеджере данных.';
                cfg = C.validate();
                profileReady = true;
                schedule();
            }
        })();
        profileLoad = pending;
        return false;
    }

    function adoptLayer(profile) {
        if (profile.scope === 'chat') chatProfile = profile;
        else {
            const delta = SGProfiles.diff(profileSnapshot(cardProfile), profileSnapshot(chatProfile));
            cardProfile = profile;
            chatProfile = readProfile(SGProfiles.apply(profileSnapshot(cardProfile), delta), 'chat');
        }
    }

    function save() {
        revision++;
        schedule();
        if (!storageKey || profileReadFailed) {
            showStatus('Хранилище недоступно. Изменения видны до обновления страницы. Профиль можно экспортировать.');
            return;
        }

        if (cfg.profiles.some(person => person.avatar)) {
            showStatus('Чтобы сохранить настройки, перенесите аватарки в разделе «Профиль».');
            return;
        }
        const key = chatKey;
        const sequence = ++saveSequence;
        const snapshot = structuredClone(cfg);
        adoptLayer(snapshot);
        showStatus('Сохраняю профиль…');
        const entries = [[storageKey, snapshot]];
        if (legacyAppearance && !serverEntries()?.[appearanceKey(chatKey)]) entries.push([appearanceKey(chatKey), appearance]);
        writeValues(entries, true).then(() => {
            if (!stopped && chatKey === key && saveSequence === sequence) showStatus('Сохранено в настройках SillyTavern.');
        }, error => {
            if (!stopped && chatKey === key && saveSequence === sequence) {
                showStatus(storageError(error) + ' Изменения видны до обновления страницы. Профиль можно экспортировать.');
            }
        });
    }

    function skin(e, config = cfg) {
        e.dataset.theme = config.theme;
        e.dataset.compact = String(config.compact);
        e.dataset.blur = String(config.blurEnabled && config.blur > 0);
        e.style.setProperty('--sg-alpha', config.opacity / 100);
        e.style.setProperty('--sg-radius', config.radius + 'px');
        e.style.setProperty('--sg-blur', config.blur + 'px');
        e.style.setProperty('--sg-avatar', config.avatarSize + 'px');
        if (config.accent !== C.defaults().accent)
            e.style.setProperty('--sg-accent', config.accent);
        else
            e.style.removeProperty('--sg-accent');
    }

    function seed(c) {
        const res = [];
        const char = c.characters?.[c.characterId];
        const make = (name, role, img) => {
            if (!name)
                return;
            res.push({ id: 'auto:' + C.norm(name), name, aliases: [], role, color: cfg.accent, avatar: '', fallback: img, pin: false, auto: true });
        };
        if (c.groupId == null)
            make(char?.name || c.name2, cfg.layout === 'little-hearts' ? 'npc' : 'main', SGLibrary.nativePath('card', char?.avatar));
        make(c.name1, 'player', '');
        return res;
    }

    function profile(id) {
        return lastBuild.known.get(id) || cfg.profiles.find(p => p.id === id);
    }

    function avatar(profile) {
        const source = avatarSource(profile);
        const policy = profile && (appearance.people[SGLibrary.overrideKey(profile)]?.binding || profile.avatarBinding);
        if (policy?.kind === 'none') return E('span', 'sg-avatar-none');
        const initials = (profile?.name || '?').slice(0, 2).toUpperCase();
        const placeholder = () => E('span', 'sg-avatar', initials);
        const image = source ? E('img', 'sg-avatar') : placeholder();
        if (profile?.color) image.style.setProperty('--sg-pcolor', profile.color);
        if (source) {
            image.alt = profile.name;
            image.loading = 'lazy';
            image.decoding = 'async';
            image.width = cfg.avatarSize;
            image.height = cfg.avatarSize;
            image.addEventListener('error', () => {
                const fallback = placeholder();
                if (profile.color) fallback.style.setProperty('--sg-pcolor', profile.color);
                image.replaceWith(fallback);
            }, { once: true });
            if (avatarObserver) {
                pendingAvatars.set(image, source);
                avatarObserver.observe(image);
            } else {
                image.src = source;
            }
        }
        return image;
    }

    function releaseAvatars(element) {
        if (!avatarObserver) return;
        for (const image of element.querySelectorAll('img.sg-avatar:not([src])')) {
            if (!pendingAvatars.delete(image)) continue;
            avatarObserver.unobserve(image);
        }
    }

    function metricBox(s, p, m, short = false) {
        const key = p.id + '\u0000' + m.id, val = s.scores.get(key) ?? m.initial;
        const b = E('div', 'sg-score');
        b.style.setProperty('--sg-pcolor', m.color);
        if (!short)
            b.append(E('span', '', m.name + ' · '));
        b.append(doc.createTextNode((m.style === 'hearts' ? '♡ ' : '') + val));
        if (!short && m.style !== 'number') {
            const bar = E('div', 'sg-bar'), fill = E('i');
            fill.style.width = (100 * (val - m.min) / (m.max - m.min)) + '%';
            fill.style.background = m.color;
            bar.append(fill);
            b.append(bar);
        }
        return b;
    }

    function graph(s, p, m) {
        const a = s.series.get(p.id + '\u0000' + m.id) || [];
        if (a.length < 2)
            return note('График появится после двух изменений.');
        const ns = 'http://www.w3.org/2000/svg', svg = doc.createElementNS(ns, 'svg'), poly = doc.createElementNS(ns, 'polyline');
        svg.setAttribute('viewBox', '0 0 300 48');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', m.name + ': история изменений');
        poly.setAttribute('points', a.map((v, i) => [4 + 292 * i / (a.length - 1), 44 - 40 * (v - m.min) / (m.max - m.min)].join(',')).join(' '));
        poly.setAttribute('fill', 'none');
        poly.setAttribute('stroke', m.color);
        poly.setAttribute('stroke-width', '2');
        svg.append(poly);
        return svg;
    }

    function personRow(p, old = false) {
        const r = E('div', 'sg-person');
        const prof = profile(p.id) || { name: p.name, color: cfg.accent };
        r.append(avatar(prof));
        const d = E('div', 'sg-detail');
        d.style.setProperty('--sg-pcolor', prof.color);
        d.append(E('strong', '', p.name));
        if (cfg.modules.mood)
            d.append(note(p.mood));
        if (cfg.modules.clothes)
            d.append(E('div', '', p.clothes || '—'));
        if (cfg.modules.pose)
            d.append(note(p.pose || '—'));
        if (old)
            d.append(note('Последнее известное состояние · ' + (p.world || '—')));
        r.append(d);
        return r;
    }

    function render(v) {
        const { root, s } = v;
        skin(root);
        releaseAvatars(root);
        root.replaceChildren();
        root.dataset.layout = cfg.layout;
        if (cfg.layout === 'little-hearts') {
            renderLegacy(v);
            return;
        }
        const top = E('div', 'sg-grow');
        top.append(E('div', 'sg-title', cfg.title));
        const w = C.worldParts(s.scenes.at(-1)?.world);
        const time = ['date', 'time', 'weather'].filter(k => cfg.modules[k]).map(k => w[k]).filter(Boolean).join(' · ');
        if (time)
            top.append(note(time));
        root.append(top);
        const present = new Set(s.scenes.flatMap(x => x.people.map(p => p.id)).filter(Boolean));
        let cast = lastBuild.castFor();
        if (cfg.mode === 'solo') {
            const main = cast.find(p => p.role === 'main') || cast.find(p => p.role !== 'player' && p.role !== 'child') || cast[0];
            cast = main ? [main] : [];
        }
        cast = cast.slice(0, 16);
        const toggle = k => {
            v.tab = v.tab === k ? '' : k;
            for (const control of root.querySelectorAll('[data-sg-tab]')) {
                control.setAttribute('aria-expanded', String(control.dataset.sgTab === v.tab));
            }
            renderDetails(v, panel, toggle);
        };
        const leaders = new Map(cfg.groups.filter(group => group.leaderId).map(group => [group.leaderId, group]));
        const shortcuts = cfg.groups.filter(group => !group.parentId
            && (group.shortcut || !group.leaderId || SGGroups.display(profile(group.leaderId)) !== 'main'));
        if (cast.length) {
            const cs = E('div', 'sg-cast');
            for (const p of cast) {
                const group = leaders.get(p.id);
                const key = group ? 'g:' + group.id : 'p:' + p.id;
                const b = B('', () => toggle(key), p.name);
                b.classList.add('sg-char');
                b.dataset.sgTab = key;
                b.setAttribute('aria-expanded', String(v.tab === b.dataset.sgTab));
                const here = present.has(p.id);
                b.append(avatar(p), E('span', 'sg-name', p.name + (here ? ' ·' : '')));
                if (cfg.modules.stats && !cfg.hideScores && p.role !== 'child' && p.role !== 'player' && cfg.metrics[0] && (p.role === 'main' || p.pin || s.scores.has(p.id + '\u0000' + cfg.metrics[0].id)))
                    b.append(metricBox(s, p, cfg.metrics[0], true));
                cs.append(b);
            }
            root.append(cs);
        }
        const bottom = E('div', 'sg-row'), location = E('div', 'sg-grow sg-note', cfg.modules.place ? w.place : '');
        bottom.append(location);
        const tabs = E('div', 'sg-row sg-tabs');
        for (const group of shortcuts) {
            const key = 'g:' + group.id;
            const button = B(group.title, () => toggle(key));
            button.classList.add('sg-family-button');
            button.dataset.sgTab = key;
            button.setAttribute('aria-expanded', String(v.tab === key));
            tabs.append(button);
        }

        for (const [k, t, show] of [['scene', 'Одежда, позы и эмоции', cfg.modules.clothes || cfg.modules.pose || cfg.modules.mood], ['cast', 'Основные персонажи', true], ['events', 'События', cfg.modules.events], ['chat', 'Сообщения', cfg.modules.chat], ['more', 'Другие данные', true]])
            if (show) {
                const b = ib(k, t, () => toggle(k));
                b.dataset.sgTab = k;
                b.setAttribute('aria-expanded', String(v.tab === k));
                tabs.append(b);
            }
        bottom.append(tabs);
        root.append(E('div', 'sg-divider'), bottom);
        const panel = E('div', 'sg-panel');
        root.append(panel);
        renderDetails(v, panel, toggle);
    }

    function legacyButton(label, fn, className, iconName) {
        const button = E('button', className);
        button.type = 'button';
        button.title = label;
        button.setAttribute('aria-label', label);
        button.addEventListener('click', fn);
        if (iconName) {
            const glyph = E('span', 'lhc-icon');
            glyph.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (legacyEyeIcons[iconName] || icons[iconName]) + '</svg>';
            button.append(glyph);
        }
        return button;
    }

    function legacyPersonRow(p, old = false, portrait = false, name = portrait) {
        const prof = profile(p.id) || { name: p.name, color: cfg.accent };
        const row = E('div', 'lhc-person');
        const detail = E('div', 'lhc-detail');
        detail.style.setProperty('--sg-pcolor', prof.color);
        if (portrait) row.append(avatar(prof));
        if (name) detail.append(E('strong', '', p.name));
        if (cfg.modules.mood) detail.append(E('div', 'lhc-label', p.mood));
        if (cfg.modules.clothes) detail.append(E('div', '', p.clothes || '—'));
        if (cfg.modules.pose) detail.append(E('div', 'lhc-label', p.pose || '—'));
        if (old) detail.append(E('div', 'lhc-label', 'Последнее известное состояние · ' + (p.world || '—')));
        row.append(detail);
        return row;
    }

    function renderLegacyGroup(group, panel, state, selection) {
        const members = groupMembers(group);
        const branches = cfg.groups.filter(item => item.parentId === group.id);
        if (!members.length && !branches.length) {
            panel.append(E('div', 'lhc-sub', 'В группе пока нет участников.'));
            return;
        }
        if (members.length) {
            const family = E('div', 'lhc-family');
            const detail = E('div', 'lhc-member-detail');
            const showMember = () => {
                const id = selection.get(group.id);
                detail.replaceChildren();
                for (const button of family.children) {
                    button.setAttribute('aria-expanded', String(button.dataset.member === id));
                }
                const member = members.find(person => person.id === id);
                if (member) renderPersonDetail(member, state, detail, legacyPersonRow);
            };
            for (const member of members) {
                const button = legacyButton(member.name, () => {
                    selection.set(group.id, selection.get(group.id) === member.id ? '' : member.id);
                    showMember();
                });
                button.dataset.member = member.id;
                button.append(avatar(member), E('span', 'lhc-name', member.name));
                family.append(button);
            }
            panel.append(family, detail);
            showMember();
        }
        for (const branch of branches) {
            const body = E('div', 'lhc-branch');
            const button = legacyButton(branch.title, () => {
                body.hidden = !body.hidden;
                button.setAttribute('aria-expanded', String(!body.hidden));
                if (!body.hidden && !body.childNodes.length) renderLegacyGroup(branch, body, state, selection);
            }, 'lhc-branch-button', 'cast');
            body.hidden = true;
            button.setAttribute('aria-expanded', 'false');
            const heading = append(E('div', 'lhc-branch-heading'), button, E('span', 'lhc-sub', branch.title));
            panel.append(heading, body);
        }
    }

    function renderLegacy(v) {
        const { root, s } = v;
        const top = E('div', 'lhc-top'), head = E('div'), w = C.worldParts(s.scenes.at(-1)?.world);
        const time = ['date', 'time', 'weather'].filter(k => cfg.modules[k]).map(k => w[k]).filter(Boolean).join(' · ');
        head.append(E('div', 'lhc-title', cfg.title), E('div', 'lhc-sub', time));
        top.append(head);
        if (cfg.modules.stats) {
            top.append(legacyButton(cfg.hideScores ? 'Показать баллы' : 'Скрыть баллы',
                () => change('hideScores', !cfg.hideScores), 'lhc-eye', cfg.hideScores ? 'hide' : 'eye'));
        }
        const groups = new Map(cfg.groups.map(group => [group.id, group]));
        const leaders = new Map(cfg.groups.filter(group => group.leaderId).map(group => [group.leaderId, group]));
        const routeIds = new Set(['legacy-SU', 'legacy-GO', 'legacy-GE', 'legacy-TO']
            .map(id => groups.get(id)?.leaderId).filter(Boolean));
        const cast = lastBuild.castFor().filter(person => !routeIds.size || routeIds.has(person.id)).slice(0, 16);
        const visibleRoutes = new Set(cast.map(person => person.id));
        const present = new Set(s.scenes.flatMap(scene => scene.people.map(person => person.id)));
        const routes = E('div', 'lhc-routes'), panel = E('div', 'lhc-panel');
        const selection = v.legacySelection ??= new Map();
        const showPanel = () => {
            if (v.tab.startsWith('g:') || v.tab.startsWith('p:') || v.tab === 'scene' || v.tab === 'cast') {
                releaseAvatars(panel);
                panel.replaceChildren();
                if (v.tab.startsWith('g:')) {
                    const group = groups.get(v.tab.slice(2));
                    if (group) renderLegacyGroup(group, panel, s, selection);
                } else if (v.tab.startsWith('p:')) {
                    const person = profile(v.tab.slice(2));
                    if (person && SGGroups.display(person) !== 'hidden') renderPersonDetail(person, s, panel, legacyPersonRow);
                } else if (v.tab === 'cast') {
                    for (const person of lastBuild.known.values()) {
                        if (SGGroups.display(person) !== 'main') continue;
                        const control = tab('p:' + person.id, person.name, 'lhc-branch-button', 'scene');
                        panel.append(append(E('div', 'lhc-top'), E('span', 'lhc-sub', person.name), control));
                    }
                } else {
                    panel.append(E('div', 'lhc-heading', 'Текущая сцена'));
                    for (const scene of s.scenes) {
                        if (s.scenes.length > 1) panel.append(E('div', 'lhc-sub', scene.world));
                        for (const person of scene.people) {
                            const visibility = SGGroups.display(profile(person.id));
                            if (visibility !== 'hidden' && visibility !== 'group') {
                                panel.append(legacyPersonRow(person, false, !visibleRoutes.has(person.id), true));
                            }
                        }
                        for (const extra of scene.extra) panel.append(E('div', 'lhc-sub', extra));
                    }
                }
            } else {
                renderDetails(v, panel, null, true);
                if (v.tab === 'more') panel.prepend(tab('cast', 'Основные персонажи', 'lhc-branch-button', 'cast'));
            }
        };
        const tab = (key, title, className, iconName) => {
            const button = legacyButton(title, () => {
                v.tab = v.tab === key ? '' : key;
                selection.clear();
                for (const control of root.querySelectorAll('[data-sg-tab]')) {
                    control.setAttribute('aria-expanded', String(control.dataset.sgTab === v.tab));
                }
                showPanel();
            }, className, iconName);
            button.dataset.sgTab = key;
            button.setAttribute('aria-expanded', String(v.tab === key));
            return button;
        };
        const metric = cfg.metrics[0];
        for (const person of cast) {
            const group = leaders.get(person.id);
            const button = tab(group ? 'g:' + group.id : 'p:' + person.id, person.name, 'lhc-route');
            button.append(avatar(person), E('span', 'lhc-name', person.name));
            if (present.has(person.id)) {
                const marker = E('span', 'lhc-present');
                marker.setAttribute('aria-label', 'В текущей сцене');
                button.append(marker);
            }
            if (cfg.modules.stats && !cfg.hideScores && metric && person.role !== 'child' && person.role !== 'player') {
                const score = s.scores.get(person.id + '\u0000' + metric.id);
                if (person.role === 'main' || person.pin || score !== undefined) {
                    const value = score ?? metric.initial;
                    const text = (metric.style === 'hearts' ? '♡ ' : '') + (value > 0 ? '+' : '') + value;
                    const label = E('span', 'lhc-score', text);
                    label.style.setProperty('--sg-pcolor', person.color);
                    button.append(label);
                }
            }
            routes.append(button);
        }
        const bottom = E('div', 'lhc-bottom'), tabs = E('div', 'lhc-tabs');
        if (cfg.modules.clothes || cfg.modules.pose || cfg.modules.mood) {
            tabs.append(tab('scene', 'Одежда, позы и эмоции', '', 'scene'));
        }
        for (const group of cfg.groups) {
            if (!group.parentId && (group.shortcut || !group.leaderId || SGGroups.display(profile(group.leaderId)) !== 'main')) {
                tabs.append(tab('g:' + group.id, group.title, '', 'cast'));
            }
        }
        if (cfg.modules.events) tabs.append(tab('events', 'События', '', 'events'));
        if (cfg.modules.chat) tabs.append(tab('chat', 'Сообщения', '', 'chat'));
        tabs.append(tab('more', 'Другие данные', '', 'more'));
        bottom.append(E('div', 'lhc-place lhc-sub', cfg.modules.place ? w.place : ''), tabs);
        root.append(top, routes, bottom, panel);
        showPanel();
    }

    function renderDetails(v, panel, toggle, legacy = false) {
        const { s } = v;
        const section = legacy ? title => E('div', 'lhc-heading', title) : heading;
        const label = legacy ? text => E('div', 'lhc-sub', text) : note;
        releaseAvatars(panel);
        panel.replaceChildren();
        if (v.tab.startsWith('g:')) {
            const group = cfg.groups.find(item => item.id === v.tab.slice(2));
            if (!group) return;
            const content = E('div', 'sg-group-content');
            renderGroup(group, content, s);
            panel.append(heading(group.title), content);
        }
        else if (v.tab === 'scene') {
            panel.append(heading('Текущая сцена'));
            for (const sc of s.scenes) {
                if (s.scenes.length > 1)
                    panel.append(note(sc.world));
                for (const p of sc.people) {
                    const visibility = SGGroups.display(profile(p.id));
                    if (visibility !== 'hidden' && visibility !== 'group') panel.append(personRow(p));
                }
                for (const ex of sc.extra)
                    panel.append(note(ex));
            }
        }
        else if (v.tab === 'cast') {
            panel.append(heading('Персонажи'));
            for (const p of lastBuild.known.values()) {
                if (SGGroups.display(p) !== 'main') continue;
                const b = B('', () => toggle('p:' + p.id), p.name);
                b.append(row(avatar(p), E('span', '', p.name), note(roleNames[p.role] || '')));
                panel.append(b);
            }
        }
        else if (v.tab === 'events' || v.tab === 'chat') {
            panel.append(section(v.tab === 'events' ? 'События' : 'Сообщения'));
            const list = s.history.filter(x => x.kind === v.tab || (v.tab === 'chat' && x.kind === 'events' && /чат|сообщен|приглаш|звон|LINE|message|chat/i.test(x.text)));
            for (const e of list.slice(-15).reverse())
                panel.append(E('div', legacy ? 'lhc-event' : 'sg-box', e.text));
            if (!list.length)
                panel.append(label('Нет записей.'));
        }
        else if (v.tab === 'more') {
            for (const k of ['thoughts', 'inventory', 'money', 'health'])
                if (cfg.modules[k] && s[k].length) {
                    panel.append(section(C.modules[k]));
                    for (const x of s[k])
                        panel.append(label(x));
                }
            const rawText = E('pre', 'sg-raw', s.rawBlocks.join('\n\n'));
            if (legacy) {
                const button = legacyButton('Исходный инфоблок', () => {
                    rawText.hidden = !rawText.hidden;
                    button.setAttribute('aria-expanded', String(!rawText.hidden));
                }, 'lhc-branch-button', 'eye');
                rawText.hidden = true;
                button.setAttribute('aria-expanded', 'false');
                panel.append(button, rawText);
            } else {
                panel.append(append(E('details'), E('summary', '', 'Исходный инфоблок'), rawText));
            }
            if (s.unknown.length) {
                panel.append(section('Нераспознанные строки'));
                for (const x of s.unknown)
                    panel.append(label(x));
            }
        }
        else if (v.tab.startsWith('p:')) {
            const person = profile(v.tab.slice(2));
            if (!person || SGGroups.display(person) === 'hidden') return;
            panel.append(heading(person.name));
            renderPersonDetail(person, s, panel);
        }
    }

    function groupMembers(group) {
        return SGGroups.sorted(cfg.profiles.filter(person => person.groupId === group.id && SGGroups.display(person) === 'group'));
    }

    function renderGroup(group, panel, state) {
        const members = groupMembers(group);
        for (const person of members) {
            const details = E('details', 'sg-member');
            const summary = E('summary', 'sg-member-summary');
            summary.append(avatar(person), E('span', '', person.name));
            details.append(summary);
            details.addEventListener('toggle', () => {
                const existing = details.querySelector('.sg-member-detail');
                if (details.open && !existing) {
                    const body = E('div', 'sg-member-detail');
                    renderPersonDetail(person, state, body);
                    details.append(body);
                } else if (!details.open && existing) {
                    releaseAvatars(existing);
                    existing.remove();
                }
            });
            panel.append(details);
        }
        for (const child of cfg.groups.filter(item => item.parentId === group.id)) {
            const branch = E('details', 'sg-group-branch');
            const body = E('div', 'sg-group-content');
            branch.append(E('summary', '', child.title), body);
            branch.addEventListener('toggle', () => {
                if (branch.open && !body.childNodes.length) renderGroup(child, body, state);
            });
            panel.append(branch);
        }
        if (!panel.children.length) panel.append(note('В группе пока нет участников.'));
    }

    function renderPersonDetail(person, state, panel, renderRow = personRow) {
        if (cfg.modules.stats && !cfg.hideScores && person.role !== 'child' && person.role !== 'player') {
            for (const metric of cfg.metrics) {
                panel.append(metricBox(state, person, metric));
                if (cfg.modules.graph) panel.append(graph(state, person, metric));
            }
        }
        const present = state.scenes.flatMap(scene => scene.people).filter(item => item.id === person.id);
        if (present.length) present.forEach(item => panel.append(renderRow(item)));
        else if (state.last.has(person.id)) panel.append(renderRow(state.last.get(person.id), true));
        else panel.append(note('Пока нет данных.'));
    }

    function groupSettings(panel) {
        const draft = settings.groupEdit;
        const parentOptions = [['', 'На верхнем уровне'], ...cfg.groups.filter(group => group.id !== draft.id).map(group => [group.id, group.title])];
        const occupied = new Set(cfg.groups.filter(group => group.id !== draft.id).map(group => group.leaderId));
        const leaders = [['', 'Без главного персонажа'], ...cfg.profiles.filter(person => !occupied.has(person.id)).map(person => [person.id, person.name])];
        panel.append(
            field('Название группы', draft.title, value => draft.title = value),
            select('Родительская группа', draft.parentId, parentOptions, value => draft.parentId = value),
            select('Главный персонаж группы', draft.leaderId, leaders, value => draft.leaderId = value),
            field('Порядок группы', draft.order, value => draft.order = SGGroups.order(value), 'number'),
            check('Отдельная кнопка группы', draft.shortcut, value => draft.shortcut = value),
            row(B('Сохранить группу', () => {
                if (!draft.title.trim()) return showStatus('Укажите название группы.');
                const id = draft.id || 'group-' + (ctx().uuidv4?.() || Date.now().toString(36));
                const next = cfg.groups.filter(group => group.id !== id);
                next.push({ ...draft, id });
                const validated = C.validate({ ...cfg, groups: next });
                if (draft.parentId && validated.groups.find(group => group.id === id)?.parentId !== draft.parentId
                    || next.some(group => group.id !== id && group.parentId !== validated.groups.find(item => item.id === group.id)?.parentId)) {
                    return showStatus('Группа не может быть вложена сама в себя.');
                }
                cfg = validated;
                settings.groupEdit = null;
                save();
                drawSettings();
            }), B('Отмена', () => { settings.groupEdit = null; drawSettings(); })),
        );
        if (draft.id) panel.append(B('Удалить группу', () => {
            if (!host.confirm('Удалить группу? Её участники будут показываться в сцене.')) return;
            cfg = C.validate({
                ...cfg,
                groups: cfg.groups.filter(group => group.id !== draft.id),
                profiles: cfg.profiles.map(person => person.groupId === draft.id
                    ? { ...person, groupId: '', display: person.display === 'group' ? 'scene' : person.display } : person),
            });
            settings.groupEdit = null;
            save();
            drawSettings();
        }));
    }


    function unmount(widget) {
        releaseAvatars(widget.root);
        widget.root.remove();
        for (const node of widget.hiddenNodes) node.classList.remove('sg-source-hidden');
    }

    function clear() {
        for (const widget of widgets.values()) unmount(widget);
        widgets.clear();
    }

    function readCached(message) {
        const raw = message.is_user ? '' : String(message.mes || '');
        const extra = C.extraBlocks(message);
        const variants = cache.get(message) ?? [];
        const index = variants.findIndex(item => item.raw === raw && item.extra === extra);
        if (index >= 0) {
            performanceStats.hits++;
            const [item] = variants.splice(index, 1);
            variants.unshift(item);
            return item.parsed;
        }
        performanceStats.misses++;
        const parsed = C.parse(raw, cfg, extra);
        variants.unshift({ raw, extra, parsed });
        if (variants.length > 3) variants.pop();
        cache.set(message, variants);
        return parsed;
    }

    function syncHistory(c) {
        const seedProfiles = seed(c);
        const nextSeed = JSON.stringify(seedProfiles);
        if (indexedRevision !== revision || nextSeed !== seedKey || !lastBuild.sync) {
            const nextParse = JSON.stringify([cfg.tag, cfg.sections]);
            if (nextParse !== parseKey) {
                parseKey = nextParse;
                cache = new WeakMap();
            }
            const nextIndex = JSON.stringify([parseKey, cfg.profiles, cfg.groups, cfg.ignored, cfg.metrics, cfg.autoDetect, nextSeed]);
            if (nextIndex !== indexKey || !lastBuild.sync) {
                indexKey = nextIndex;
                lastBuild = C.createHistory(cfg, readCached, seedProfiles);
            }
            indexedRevision = revision;
            seedKey = nextSeed;
        }
        touched.add(c.chat.length - 1);
        const start = host.performance.now();
        const batch = lastBuild.sync(c.chat, touched, checkOrder || (chatData !== null && chatData !== c.chat),
            count => count >= 400 || count % 16 === 0 && host.performance.now() - start >= 6);
        chatData = c.chat;
        touched.clear();
        checkOrder = false;
        return batch;
    }

    function updateWandTone() {
        const menu = wandItem?.parentElement;
        if (!menu) return;
        const channels = value => /^rgba?\(\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\s*\)$/i.exec(value.trim());
        const isLight = ([, r, g, b]) => .2126 * r + .7152 * g + .0722 * b >= 145;
        const computed = host.getComputedStyle(menu);
        const background = channels(computed.backgroundColor);
        const text = channels(computed.getPropertyValue('--SmartThemeBodyColor'));
        const light = background && Number(background[4] ?? 1) >= .4 ? isLight(background)
            : text ? !isLight(text) : null;
        if (light === null) delete wandItem.dataset.sgTone;
        else wandItem.dataset.sgTone = light ? 'light' : 'dark';
    }

    function mountWandItem() {
        const menu = doc.getElementById('extensionsMenu');
        if (!menu || menu.contains(wandItem)) return;
        if (!wandItem) {
            wandItem = E('button', 'sg-wand-item');
            wandItem.type = 'button';
            wandItem.id = 'story-glass-wand-item';
            const symbol = E('span', 'sg-wand-symbol', '✦');
            symbol.setAttribute('aria-hidden', 'true');
            wandItem.append(symbol, E('span', '', 'Story Glass'));
            wandItem.addEventListener('click', async () => {
                const c = ctx();
                if (!c) return;
                const key = keyFor(c).chat;
                if (!load(c)) await profileLoad;
                if (!stopped && profileReady && chatKey === key && keyFor(ctx()).chat === key && !settings) openSettings();
            });
        }
        menu.append(wandItem);
        updateWandTone();
        if (!wandThemeObserver) {
            wandThemeObserver = new host.MutationObserver(updateWandTone);
            wandThemeObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
        }
    }

    function observeChat(records) {
        const c = ctx();
        if (!c) return;
        let needsFrame = false;
        for (const record of records) {
            const target = record.target;
            if (target === area) {
                needsFrame = true;
                continue;
            }
            if (record.type === 'attributes') {
                const previous = Number(record.oldValue);
                const current = Number(target.getAttribute('mesid'));
                if (record.oldValue !== null && Number.isSafeInteger(previous)) touched.add(previous);
                if (Number.isSafeInteger(current)) touched.add(current);
                needsFrame = true;
                continue;
            }
            if (!target.classList?.contains('mes_text') || !target.parentElement) continue;
            const row = target.closest('.mes[mesid]');
            if (!row) continue;
            const id = Number(row.getAttribute('mesid'));
            if (!Number.isSafeInteger(id) || (generation && id === c.chat.length - 1 && c.streamingProcessor)) continue;
            const widget = widgets.get(id);
            const detached = widget && widget.root.parentElement !== target;
            if (detached || !lastBuild.matches?.(id, c.chat[id])) {
                touched.add(id);
                needsFrame = true;
            }
        }
        if (needsFrame) schedule();
    }

    function notePass(batch, elapsed, rendered, visited) {
        const samples = performanceStats.samples;
        samples.push(elapsed);
        if (samples.length > 60) samples.shift();
        performanceStats.last = { ...batch, elapsed, rendered, visited };
        updateDiagnostics();
    }

    function apply() {
        frame = null;
        if (stopped) return;
        const start = host.performance.now();
        try {
            mountWandItem();
            const c = ctx();
            const chat = doc.getElementById('chat');
            if (!c || !chat || !Array.isArray(c.chat)) return;
            if (!load(c)) return;
            if (area !== chat) {
                observer?.disconnect();
                area = chat;
                observer = new host.MutationObserver(observeChat);
                observer.observe(chat, { childList: true, subtree: true, attributes: true, attributeFilter: ['mesid'], attributeOldValue: true });
                observeNativeAvatars(chat);
            }
            if (!cfg.enabled) {
                clear();
                checkOrder = true;
                touched.clear();
                updateDiagnostics();
                return;
            }

            const batch = syncHistory(c);
            if (batch.pending) {
                if (batch.rewound) clear();
                notePass(batch, host.performance.now() - start, 0, 0);
                schedule();
                return;
            }

            const { records, known } = lastBuild;
            const cutoff = lastBuild.oldestPost(cfg.renderDepth);
            const validTargets = new Map();
            let visited = 0;
            for (let message = chat.lastElementChild; message; message = message.previousElementSibling) {
                if (!message.matches('.mes[mesid]')) continue;
                const id = Number(message.getAttribute('mesid'));
                if (!Number.isSafeInteger(id)) continue;
                visited++;
                if (id < cutoff) break;
                const state = records.get(id);
                const target = state && message.querySelector('.mes_text');
                if (target && !target.querySelector('textarea.edit_textarea, #curEditTextarea')) validTargets.set(id, target);
            }
            // Remove displaced widgets before reusing message IDs after delete/reorder.
            for (const [id, widget] of widgets) {
                if (validTargets.get(id) !== widget.target || widget.root.parentElement !== widget.target) {
                    unmount(widget);
                    widgets.delete(id);
                }
            }
            let rendered = 0;
            for (const [id, target] of validTargets) {
                const state = records.get(id);
                let widget = widgets.get(id);
                if (!widget) {
                    widget = { root: E('div', 'sg-root'), target, tab: '', hiddenNodes: [] };
                    widgets.set(id, widget);
                    target.append(widget.root);
                }
                if (widget.s === state && widget.revision === revision && widget.known === known) continue;
                Object.assign(widget, { s: state, revision, known });
                render(widget);
                rendered++;
                for (const node of widget.hiddenNodes) node.classList.remove('sg-source-hidden');
                widget.hiddenNodes = cfg.hideRaw
                    ? Array.from(target.getElementsByTagName(cfg.tag)).filter(node => !widget.root.contains(node))
                    : [];
                for (const node of widget.hiddenNodes) node.classList.add('sg-source-hidden');
            }
            notePass(batch, host.performance.now() - start, rendered, visited);
            if (refreshPeople) {
                refreshPeople = false;
                if (settings && settingsTab === 'people' && !settings.edit) drawSettings();
            }
        } catch (error) {
            console.warn('[Story Glass]', error);
        }
    }


    function schedule() {
        if (!stopped && frame === null)
            frame = host.requestAnimationFrame(apply);
    }

    function field(label, value, onChange, type = 'text') {
        const l = E('label', '', label), i = E('input');
        i.type = type;
        i.setAttribute('aria-label', label);
        i.value = value;
        i.addEventListener('change', () => {
            if (type === 'number' && !i.value.trim()) {
                i.value = value;
                return;
            }
            onChange(type === 'number' || type === 'range' ? Number(i.value) : i.value);
        });
        l.append(i);
        return l;
    }

    function select(label, val, options, fn) {
        const l = E('label', '', label), s = E('select');
        for (const [k, t] of options) {
            const o = E('option', '', t);
            o.value = k;
            s.append(o);
        }
        s.setAttribute('aria-label', label);
        s.value = val;
        s.addEventListener('change', () => fn(s.value));
        l.append(s);
        return l;
    }

    function check(label, val, fn) {
        const l = E('label', 'sg-check'), i = E('input');
        i.type = 'checkbox';
        i.checked = val;
        i.addEventListener('change', () => fn(i.checked));
        l.append(i, doc.createTextNode(label));
        return l;
    }

    function range(label, key, min, max, preview) {
        const l = E('label', '', label + ' · ' + cfg[key]), i = E('input');
        i.type = 'range';
        i.min = min;
        i.max = max;
        i.value = cfg[key];
        i.style.width = '100%';
        i.addEventListener('input', () => {
            l.firstChild.nodeValue = label + ' · ' + i.value;
            preview?.(key, Number(i.value));
        });
        i.addEventListener('change', () => change(key, Number(i.value)));
        l.append(i);
        return l;
    }

    function change(k, v, repaint = false) {
        cfg = C.validate({ ...cfg, [k]: v });
        save();
        if (repaint)
            drawSettings();
        else if (settings) {
            skin(settings.dialog);
            settings.info.textContent = status;
        }
    }

    function closeSettings() {
        if (settings) {
            const reopen = settings.reopenChat;
            releaseAvatars(settings.dialog);
            settings.overlay.remove();
            if (reopen) { chatKey = ''; schedule(); }
            settings = null;
        }
    }

    function openSettings() {
        if (settings) {
            closeSettings();
            return;
        }
        const overlay = E('div', 'sg-overlay'), dialog = E('div', 'sg-dialog sg-ui-sheet');
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('aria-label', 'Настройки Story Glass');
        overlay.append(dialog);
        doc.body.append(overlay);
        overlay.addEventListener('click', e => {
            if (e.target === overlay && !dialog.inert)
                closeSettings();
        });
        settings = { overlay, dialog, info: note(''), opened: new Set() };
        drawSettings();
        dialog.querySelector('[role=tab][aria-selected=true]')?.focus({ preventScroll: true });
    }

    function disclosure(label, iconName, build, key = label) {
        const details = E('details', 'sg-ui-disclosure');
        const summary = E('summary');
        summary.append(settingsIcon(iconName), E('span', 'sg-grow', label), settingsIcon('next'));
        const body = E('div', 'sg-ui-disclosure-body');
        details.append(summary, body);
        const opened = settings.opened;
        const fill = () => {
            if (details.open && !body.hasChildNodes()) build(body);
        };
        details.open = opened.has(key);
        fill();
        details.addEventListener('toggle', () => {
            if (!details.isConnected) return;
            if (details.open) opened.add(key);
            else opened.delete(key);
            fill();
        });
        return details;
    }

    function settingHint(text) {
        const help = E('details', 'sg-ui-hint'), summary = E('summary');
        summary.title = text;
        summary.setAttribute('aria-label', 'Подсказка');
        summary.append(settingsIcon('thoughts'));
        help.append(summary, note(text));
        return help;
    }

    function finishPeopleEditor() {
        Object.assign(settings, { edit: null, groupEdit: null, libraryEdit: null, avatarEdit: null, memberPicker: null, pendingGroup: null });
        drawSettings();
    }

    function drawSettings() {
        if (!settings) return;
        const { dialog } = settings;
        const scroll = dialog.querySelector('.sg-ui-content')?.scrollTop || 0;
        const restore = dialog.contains(doc.activeElement) ? doc.activeElement.getAttribute('aria-label') : '';
        skin(dialog);
        releaseAvatars(dialog);
        dialog.replaceChildren();
        settings.report = null;
        const top = E('header', 'sg-ui-header');
        top.append(E('div', 'sg-ui-title', 'Story Glass'), E('span', 'sg-ui-scope', cfg.scope === 'card' ? 'Карточка' : 'Чат'),
            settingsButton('close', 'Закрыть', closeSettings));
        dialog.append(top);
        const body = E('div', 'sg-ui-content');
        body.id = 'sg-settings-content';
        body.setAttribute('role', 'tabpanel');
        body.setAttribute('aria-labelledby', 'sg-settings-tab-' + settingsTab);
        const nav = E('nav', 'sg-ui-nav');
        nav.setAttribute('role', 'tablist');
        nav.setAttribute('aria-label', 'Настройки Story Glass');
        const tabs = [['people', 'Персонажи', 'cast'], ['look', 'Оформление', 'look'], ['settings', 'Настройки', 'settings']];
        const activate = key => {
            settingsTab = key;
            settings.peopleView = '';
            dialog.querySelector('.sg-ui-content').scrollTop = 0;
            finishPeopleEditor();
        };
        for (const [index, [key, label, glyph]] of tabs.entries()) {
            const button = settingsButton(glyph, label, () => activate(key), true);
            button.id = 'sg-settings-tab-' + key;
            button.setAttribute('role', 'tab');
            button.setAttribute('aria-controls', body.id);
            button.setAttribute('aria-selected', String(settingsTab === key));
            button.tabIndex = settingsTab === key ? 0 : -1;
            button.addEventListener('keydown', event => {
                const next = { ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2 }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                activate(tabs[next][0]);
                dialog.querySelector('[aria-selected=true]')?.focus();
            });
            nav.append(button);
        }
        settings.info = E('div', 'sg-ui-status', status);
        settings.info.setAttribute('role', 'status');
        dialog.append(body, settings.info, nav);
        if (settingsTab === 'people') peopleSettings(body);
        else if (settingsTab === 'look') appearanceSettings(body);
        else controlSettings(body);
        body.scrollTop = scroll;
        if (restore && !dialog.inert) {
            const control = [...dialog.querySelectorAll('button, input, select, textarea')].find(node => node.getAttribute('aria-label') === restore);
            control?.focus({ preventScroll: true });
        }
    }

    function appearanceSettings(body) {
        const themes = E('div', 'sg-ui-themes');
        for (const [key, label] of Object.entries(themeNames)) {
            const tile = E('button', 'sg-ui-theme');
            tile.type = 'button';
            tile.dataset.theme = key;
            tile.setAttribute('aria-pressed', String(key === cfg.theme));
            const sample = E('span', 'sg-ui-swatch');
            sample.append(E('i'), E('i'), E('i'));
            tile.append(sample, E('span', '', label));
            tile.addEventListener('click', () => change('theme', key, true));
            themes.append(tile);
        }
        const preview = E('div', 'sg-root sg-ui-preview');
        preview.setAttribute('aria-label', 'Предпросмотр оформления');
        preview.dataset.layout = cfg.layout;
        const title = E('div', cfg.layout === 'little-hearts' ? 'lhc-title' : 'sg-title', cfg.title);
        const avatars = E('div', 'sg-ui-preview-portraits');
        const people = lastBuild.castFor?.().slice(0, 4) || [];
        for (const person of people) {
            avatars.append(append(E('div', 'sg-ui-preview-person'), avatar(person), E('span', 'lhc-name', person.name)));
        }
        if (!people.length) {
            for (const key of ['main', 'scene', 'stats']) {
                avatars.append(append(E('div', 'sg-ui-preview-person'), append(E('span', 'sg-avatar'), settingsIcon(key))));
            }
        }
        const scores = [...avatars.children].map(portrait => {
            const score = E('span', 'lhc-score', '♡ +7');
            portrait.append(score);
            return score;
        });
        preview.append(title, avatars, append(E('div', 'sg-ui-preview-footer'), settingsIcon('scene'), settingsIcon('events'), settingsIcon('chat')));
        const update = (key, value) => {
            const visual = key ? { ...cfg, [key]: value } : cfg;
            title.textContent = visual.title;
            skin(preview, visual);
            for (const score of scores) score.hidden = visual.hideScores || !visual.modules.stats;
        };
        update();
        const sliders = E('div', 'sg-ui-sliders');
        sliders.append(range('Размер аватарок', 'avatarSize', 30, 72, update), range('Непрозрачность', 'opacity', 35, 100, update),
            range('Скругление', 'radius', 0, 28, update));
        if (cfg.blurEnabled) sliders.append(range('Сила размытия', 'blur', 0, 30, update));
        body.append(themes, append(E('div', 'sg-ui-preview-stage'), preview), sliders,
            field('Название', cfg.title, value => { change('title', value); update(); }),
            select('Макет профиля', cfg.layout, [['standard', 'Универсальный'], ['little-hearts', 'Little Hearts Club Legacy']], layout => {
                if (layout === cfg.layout) return;
                if (layout === 'standard') return change('layout', layout, true);
                if (cfg.groups.length && !host.confirm('Применить группы Little Hearts Club вместо текущих групп?')) return drawSettings();
                cfg = C.validate({ ...cfg, ...SGGroups.legacy(cfg.profiles, C.norm), layout, compact: true });
                save();
                drawSettings();
            }),
            append(E('div', 'sg-ui-color-row'), field('Акцент', cfg.accent, value => { change('accent', value); update(); }, 'color'),
                B('Акцент темы', () => change('accent', C.defaults().accent, true))),
            check('Размытие фона', cfg.blurEnabled, value => change('blurEnabled', value, true)),
            check('Компактный режим', cfg.compact, value => { change('compact', value); update(); }),
            check('Скрыть цифры отношений', cfg.hideScores, value => { change('hideScores', value); update(); }));
    }

    function controlSettings(body) {
        body.append(
            check('Включить панель для этого профиля', cfg.enabled, value => change('enabled', value)),
            select('Режим', cfg.mode, [['auto', 'Автоматический'], ['solo', 'Один персонаж'], ['multi', 'Несколько персонажей']], value => change('mode', value)),
            disclosure('Модули', 'settings', moduleSettings),
            disclosure('Показатели', 'stats', metricsSettings),
            disclosure('Производительность', 'graph', panel => {
                const depth = field('Глубина отрисовки, постов', cfg.renderDepth, value => change('renderDepth', value), 'number');
                depth.lastElementChild.min = '0';
                depth.lastElementChild.max = '100';
                panel.append(append(E('div', 'sg-ui-hint-row'), depth, settingHint('0 показывает все загруженные посты. История показателей и событий учитывается целиком.')),
                    check('Скрывать исходный инфоблок на экране', cfg.hideRaw, value => change('hideRaw', value)));
                contextSettings(panel);
                panel.append(disclosure('Диагностика', 'graph', diagnosticSettings));
            }),
            disclosure('Промпт', 'prompt', promptSettings),
            disclosure('Хранилище', 'storage', dataManager),
            disclosure('Импорт и экспорт', 'transfer', dataSettings),
        );
    }

    function moduleSettings(body) {
        const grid = E('div', 'sg-ui-module-grid');
        for (const [key, label] of Object.entries(C.modules)) {
            const button = settingsButton(key === 'date' ? 'events' : key === 'clothes' ? 'scene' : key, label, () => {
                cfg.modules[key] = !cfg.modules[key];
                button.setAttribute('aria-pressed', String(cfg.modules[key]));
                save();
            }, true);
            button.setAttribute('aria-pressed', String(cfg.modules[key]));
            grid.append(button);
        }
        body.append(grid, settingHint('Переключатели меняют панель и конструктор промпта. Чтобы изменить вывод модели, обновите её инструкцию в разделе «Промпт».'));
    }


    function chooseBinding(panel, value, action, { inherited = false, player = false, preview } = {}) {
        const catalog = nativeCatalog;
        const available = player
            ? Object.entries(SGLibrary.kinds).filter(([kind]) => ['auto', 'persona-active', 'persona-fixed', 'none'].includes(kind))
            : Object.entries(SGLibrary.kinds);
        const options = inherited ? [['', 'Наследовать'], ...available] : available;
        panel.append(select('Источник аватарки', value?.kind || (inherited ? '' : 'auto'), options, kind => {
            action(kind ? SGLibrary.binding({ kind }) : null);
            drawSettings();
        }));
        const optionsForKind = {
            'persona-fixed': () => catalog.personas,
            card: () => catalog.cards,
            shared: () => library().characters.filter(person => person.avatarFile),
        };
        const getOptions = optionsForKind[value?.kind];
        if (!getOptions) return;
        const choices = getOptions().map(item => [item.id, item.name + (item.id === item.name || value.kind === 'shared' ? '' : ' · ' + item.id)]);
        if (value.id && !choices.some(([id]) => id === value.id)) choices.push([value.id, value.id + ' · недоступно']);
        panel.append(select('Изображение', value.id, [['', 'Выбрать изображение'], ...choices], id => {
            action(SGLibrary.binding({ kind: value.kind, id }));
            preview?.();
        }));
    }

    function uploadAvatarControl(onUpload) {
        const file = E('input');
        file.type = 'file';
        file.accept = 'image/png,image/jpeg,image/webp,image/gif';
        file.addEventListener('change', async () => {
            const image = file.files?.[0];
            const owner = settings;
            if (!owner || !image) return;
            owner.dialog.inert = true;
            showStatus('Сохраняю аватарку…');
            try {
                const ref = await imageFiles.optimize(image);
                if (settings === owner) {
                    onUpload(ref);
                    showStatus('Аватарка готова. Сохраните изменения.');
                    drawSettings();
                }
            } catch (error) {
                if (settings === owner) showStatus(error.message);
            } finally {
                owner.dialog.inert = false;
            }
        });
        const label = E('label', '', 'Загрузить свою аватарку');
        label.append(file);
        return label;
    }

    function saveAppearance(next) {
        updateStoredProfile(async session => {
            const updated = SGLibrary.overrides(next);
            await writeValues([[appearanceKey(chatKey), updated]], true);
            if (!session.active()) return;
            settings.avatarEdit = null;
            return { next: cfg, key: session.key, appearance: updated };
        });
    }

    function saveLibrary(source) {
        updateStoredProfile(async session => {
            const updated = SGLibrary.validate(source);
            await writeValues([[globalLibraryKey, updated]], true);
            if (!session.active()) return;
            settings.libraryEdit = null;
            if (settings.edit?.libraryId) settings.edit = SGLibrary.hydrate(settings.edit, libraryEntries(updated));
            return { next: C.validate(hydrateProfile(cfg, updated)), key: session.key };
        });
    }

    function avatarException(panel, edit) {
        panel.append(append(E('div', 'sg-ui-editor-photo'), avatar(edit.person), note(edit.person.name)));
        chooseBinding(panel, edit.value?.binding, binding => {
            edit.value = binding ? { binding, file: edit.value?.file ?? null } : null;
        }, { inherited: true });
        if (edit.value?.binding.kind === 'custom') panel.append(uploadAvatarControl(file => edit.value.file = file));
        panel.append(row(B('Сохранить исключение', () => {
            if (edit.value && invalidSelection(edit.value.binding, edit.value.file)) return;
            const next = SGLibrary.overrides(appearance);
            if (edit.value) next.people[edit.id] = edit.value;
            else delete next.people[edit.id];
            saveAppearance(next);
        }), B('Отмена', () => {
            settings.avatarEdit = null;
            drawSettings();
        })));
    }

    function invalidSelection(binding, file) {
        if (['persona-fixed', 'card', 'shared'].includes(binding.kind) && !binding.id) {
            showStatus('Выберите изображение.');
            return true;
        }
        if (binding.kind === 'custom' && !file) {
            showStatus('Загрузите свою аватарку.');
            return true;
        }
        return false;
    }

    function playerPreferences(panel, current) {
        const preferences = settings.playerEdit ??= {
            global: current.playerBinding, local: appearance.player,
        };
        const globalBox = E('div', 'sg-box');
        globalBox.append(heading('Персона игрока по умолчанию'));
        chooseBinding(globalBox, preferences.global, value => preferences.global = value, { player: true });
        globalBox.append(B('Сохранить глобальную привязку', () => {
            if (!invalidSelection(preferences.global)) saveLibrary({ ...library(), playerBinding: preferences.global });
        }));
        const local = E('div', 'sg-box');
        local.append(heading('Персона игрока только в этом чате'));
        chooseBinding(local, preferences.local, value => preferences.local = value, { player: true, inherited: true });
        local.append(B('Сохранить привязку чата', () => {
            if (!preferences.local || !invalidSelection(preferences.local)) saveAppearance({ ...appearance, player: preferences.local });
        }));
        panel.append(globalBox, local);
    }

    function librarySettings(panel) {
        const source = library();
        const draft = settings.libraryEdit;
        if (draft) {
            const photo = append(E('div', 'sg-ui-editor-photo'), avatar(draft));
            const name = field('Имя в библиотеке', draft.name, value => draft.name = value);
            name.lastElementChild.addEventListener('input', event => draft.name = event.target.value);
            panel.append(
                photo,
                append(E('div', 'sg-ui-color-row'), name, field('Цвет в библиотеке', draft.color, value => {
                    draft.color = value;
                    photo.firstChild.style.setProperty('--sg-pcolor', value);
                }, 'color')),
            );
            chooseBinding(panel, draft.avatarBinding, value => draft.avatarBinding = value,
                { preview: () => { releaseAvatars(photo); photo.replaceChildren(avatar(draft)); } });
            if (draft.avatarBinding.kind === 'custom' || draft.avatarBinding.kind === 'auto') {
                panel.append(uploadAvatarControl(file => draft.avatarFile = file));
                if (draft.avatarFile) panel.append(B('Убрать собственную аватарку', () => {
                    draft.avatarFile = null;
                    drawSettings();
                }));
            }
            panel.append(disclosure('Дополнительно', 'settings', advanced => {
                advanced.append(field('Псевдонимы в библиотеке', draft.aliases.join(', '), value => draft.aliases = value.split(',')));
            }, 'library-advanced'));
            panel.append(row(B('Сохранить в библиотеке', () => {
                if (!draft.name.trim()) return showStatus('Укажите имя персонажа.');
                if (invalidSelection(draft.avatarBinding, draft.avatarFile)) return;
                const entry = SGLibrary.identity(draft);
                const characters = source.characters.filter(person => person.id !== entry.id);
                if (characters.length >= SGLibrary.maxCharacters) return showStatus('В библиотеке уже 1000 персонажей.');
                characters.push(entry);
                saveLibrary({ ...source, characters });
            }), B('Отмена', () => {
                settings.libraryEdit = null;
                drawSettings();
            })));
            return;
        }

        if (cfg.profiles.some(person => !person.libraryId)) {
            panel.append(B('Добавить текущий состав в библиотеку', () => {
                if (cfg.profiles.some(person => person.avatar)) return showStatus('Сначала перенесите старые аватарки через «Настройки → Импорт и экспорт».');
                updateStoredProfile(async session => {
                    const staged = await stageLibrary(cfg);
                    if (!session.active()) return;
                    await writeValues([[session.key, staged.profile], [globalLibraryKey, staged.library]], true);
                    return { next: staged.profile, key: session.key };
                });
            }));
        }
        panel.append(B('Создать персонажа в библиотеке', () => {
            settings.libraryEdit = {
                id: SGLibrary.newId(), name: '', aliases: [], color: cfg.accent,
                avatarBinding: SGLibrary.binding(), avatarFile: null,
            };
            drawSettings();
        }));
        const strip = E('div', 'sg-ui-library');
        for (const person of source.characters) {
            strip.append(portraitButton(person, () => {
                settings.libraryEdit = structuredClone(person);
                drawSettings();
            }));
        }
        panel.append(strip, disclosure('Персона игрока', 'cast', body => playerPreferences(body, source)));
    }

    function portableProfile() {
        const snapshot = structuredClone(cfg);
        const entries = libraryEntries();
        for (const person of snapshot.profiles) {
            const override = appearance.people[SGLibrary.overrideKey(person)];
            if (override) {
                person.avatarBinding = override.binding;
                person.avatarFile = override.file;
                delete person.avatar;
            }
            if (person.avatarBinding?.kind === 'shared') {
                person.avatarFile = entries.get(person.avatarBinding.id)?.avatarFile ?? person.avatarFile;
            }
        }
        return snapshot;
    }


    function portraitButton(person, action) {
        const button = E('button', 'sg-ui-portrait');
        button.type = 'button';
        button.title = person.name;
        button.setAttribute('aria-label', person.name);
        button.addEventListener('click', action);
        const image = avatar(person);
        if (image.tagName === 'IMG') image.alt = '';
        button.append(image, E('span', '', person.name));
        return button;
    }

    function openMemberPicker(group = null, leader = null) {
        settings.memberPicker = { group, leader };
        drawSettings();
    }

    function memberPicker(body, { group, leader }) {
        const use = draft => {
            if (group) {
                Object.assign(draft, { display: 'group', pin: false, groupId: group.id,
                    order: Math.max(-1, ...groupMembers(group).map(person => person.order)) + 1 });
                if (!cfg.groups.some(item => item.id === group.id)) settings.pendingGroup = { group, leader };
            }
            settings.memberPicker = null;
            editProfile(draft);
        };
        const fresh = (name = '', avatarBinding = SGLibrary.binding()) => ({ name, aliases: [], role: 'npc', color: cfg.accent, avatarBinding });
        const current = library().characters.filter(person => !cfg.profiles.some(item => item.libraryId === person.id));
        const picker = (label, entries, action) => select(label, '', [['', 'Выбрать'], ...entries], id => { if (id) action(id); });
        body.append(settingsButton('plus', 'Новый персонаж', () => use(fresh()), true));
        if (group) {
            const move = SGGroups.sorted([...lastBuild.known.values()]).filter(person => person.id !== group.leaderId && person.groupId !== group.id);
            if (move.length) body.append(picker('Из текущего состава', move.map(person => [person.id, person.name]), id => use({ ...lastBuild.known.get(id) })));
        }
        if (current.length) body.append(picker('Добавить из глобальной библиотеки', current.map(person => [person.id, person.name + ' · ' + person.id.slice(-6)]), id => {
            const person = current.find(item => item.id === id);
            use(SGLibrary.hydrate({ id, libraryId: id, role: 'npc', display: 'scene', order: cfg.profiles.length }, new Map([[id, person]])));
        }));
        for (const [items, label, kind] of [[nativeCatalog.personas, 'Персоны SillyTavern', 'persona-fixed'], [nativeCatalog.cards, 'Карточки SillyTavern', 'card']]) {
            if (!items.length) continue;
            body.append(picker(label, items.map(item => [item.id, item.name]), id => {
                const item = items.find(entry => entry.id === id);
                use(fresh(item.name, SGLibrary.binding({ kind, id })));
            }));
        }
    }

    function editProfile(person) {
        settings.edit = { ...person, aliases: [...(person.aliases || [])] };
        drawSettings();
    }

    function peopleHeader(body, title) {
        const bar = E('div', 'sg-ui-editor-header');
        bar.append(settingsButton('back', 'Назад', () => {
            if (settings.avatarEdit) settings.avatarEdit = null;
            else if (settings.libraryEdit) settings.libraryEdit = null;
            else if (settings.peopleView) settings.peopleView = '';
            else return finishPeopleEditor();
            drawSettings();
        }), E('div', '', title));
        body.append(bar);
    }

    function personEditor(body, p) {
        peopleHeader(body, p.name || 'Новый персонаж');
        const linked = libraryEntries().get(p.libraryId);
        const editor = E('div', 'sg-ui-editor');
        const image = avatar(p);
        const photo = append(E('div', 'sg-ui-editor-photo'), image);
        editor.append(photo);
        if (linked) {
            photo.append(settingsButton('library', 'Изменить в библиотеке', () => {
                settings.libraryEdit = structuredClone(linked);
                drawSettings();
            }, true), E('span', 'sg-note', SGLibrary.kinds[p.avatarBinding?.kind || 'auto']));
        } else {
            chooseBinding(editor, p.avatarBinding ?? SGLibrary.binding(), binding => p.avatarBinding = binding,
                { preview: () => { releaseAvatars(photo); photo.replaceChildren(avatar(p)); } });
            if (['auto', 'custom'].includes(p.avatarBinding?.kind ?? 'auto')) {
                editor.append(uploadAvatarControl(file => { p.avatarFile = file; p.avatar = ''; }));
            }
            if (p.avatar || p.avatarFile) editor.append(B('Убрать аватарку', () => {
                p.avatar = '';
                p.avatarFile = null;
                drawSettings();
            }));
        }
        const name = field('Имя', p.name || '', value => p.name = value);
        name.lastElementChild.readOnly = Boolean(linked);
        name.lastElementChild.addEventListener('input', event => p.name = event.target.value);
        const color = field('Цвет', p.color || cfg.accent, value => {
            p.color = value;
            photo.firstChild.style.setProperty('--sg-pcolor', value);
        }, 'color');
        color.lastElementChild.disabled = Boolean(linked);
        editor.append(append(E('div', 'sg-ui-color-row'), name, color));
        const modes = E('div', 'sg-ui-mode-grid'), groupArea = E('div');
        modes.setAttribute('role', 'group');
        modes.setAttribute('aria-label', 'Отображение персонажа');
        const groups = [...cfg.groups, ...(settings.pendingGroup ? [settings.pendingGroup.group] : [])];
        const groupSelect = (label, empty) => select(label, p.groupId || '', [['', empty],
            ...groups.map(group => [group.id, group.title])], value => {
                p.groupId = value;
                for (const control of editor.querySelectorAll('select[aria-label="Группа персонажа"]')) control.value = value;
            });
        const showGroup = () => {
            groupArea.replaceChildren();
            if (SGGroups.display(p) === 'group') groupArea.append(groupSelect('Группа персонажа', 'Выбрать группу'));
            const extra = editor.querySelector('.sg-ui-other-group');
            if (extra) extra.hidden = SGGroups.display(p) === 'group';
        };
        for (const [value, glyph] of [['main', 'main'], ['group', 'cast'], ['scene', 'scene'], ['hidden', 'hidden']]) {
            const mode = settingsButton(glyph, SGGroups.displays[value], () => {
                p.display = value;
                p.pin = value === 'main';
                for (const button of modes.children) button.setAttribute('aria-pressed', String(button.dataset.mode === value));
                showGroup();
            }, true);
            mode.dataset.mode = value;
            mode.setAttribute('aria-pressed', String(SGGroups.display(p) === value));
            modes.append(mode);
        }
        showGroup();
        editor.append(modes, groupArea, disclosure('Дополнительно', 'settings', advanced => {
            const aliases = field('Псевдонимы и короткие ID', p.aliases.join(', '), value => p.aliases = value.split(',').map(item => item.trim()).filter(Boolean));
            aliases.lastElementChild.readOnly = Boolean(linked);
            const otherGroup = groupSelect('Группа персонажа', 'Без группы');
            otherGroup.classList.add('sg-ui-other-group');
            otherGroup.hidden = SGGroups.display(p) === 'group';
            advanced.append(aliases, select('Роль', p.role, Object.entries(roleNames), value => p.role = value), otherGroup,
                field('Порядок персонажа', p.order ?? 0, value => p.order = SGGroups.order(value), 'number'));
            if (cfg.profiles.some(person => person.id === p.id)) advanced.append(B('Аватарка в этом чате', () => {
                const id = SGLibrary.overrideKey(p);
                settings.avatarEdit = { person: p, id, value: structuredClone(appearance.people[id] ?? null) };
                drawSettings();
            }));
            if (p.id) advanced.append(B('Убрать профиль', () => {
                if (!host.confirm('Убрать профиль «' + p.name + '»?')) return;
                cfg.profiles = cfg.profiles.filter(item => item.id !== p.id);
                cfg.ignored.push(...[p.name, ...p.aliases].map(C.norm));
                save();
                refreshPeople = true;
                finishPeopleEditor();
            }));
        }, 'person-advanced'));
        body.append(editor, append(E('div', 'sg-ui-editor-actions'), B('Сохранить', () => savePersonDraft(p)), B('Отмена', finishPeopleEditor)));
    }

    function savePersonDraft(p) {
        if (p.display === 'group' && !p.groupId) return showStatus('Выберите группу для персонажа.');
        if (!p.libraryId && invalidSelection(p.avatarBinding ?? SGLibrary.binding(), p.avatarFile)) return;
        if (!p.name.trim()) return showStatus('Укажите имя.');
        const id = p.id || SGLibrary.newId();
        const old = cfg.profiles.find(item => item.id === id);
        const aliases = old && C.norm(old.name) !== C.norm(p.name) ? [...p.aliases, old.name] : p.aliases;
        const profiles = [...cfg.profiles.filter(person => person.id !== id), { ...p, id, aliases }];
        const groups = [...cfg.groups];
        const pending = settings.pendingGroup;
        if (pending && p.display === 'group' && p.groupId === pending.group.id) {
            if (groups.length >= 100) return showStatus('Максимум 100 групп.');
            groups.push(pending.group);
            if (!profiles.some(person => person.id === pending.leader.id)) profiles.push(pending.leader);
        }
        const changed = C.validate({ ...cfg, groups, profiles, ignored: cfg.ignored.filter(name => name !== C.norm(p.name)) });
        if (!changed.profiles.some(person => person.id === id)
            || (p.display === 'group' && changed.profiles.find(person => person.id === id)?.groupId !== p.groupId)) return showStatus('Проверьте состав и выбранную группу.');
        if (changed.profiles.some(person => person.avatar)) {
            cfg = changed;
            save();
            refreshPeople = true;
            finishPeopleEditor();
            return;
        }
        updateStoredProfile(async session => {
            const staged = await stageLibrary(changed);
            if (!session.active()) return;
            await writeValues([[session.key, staged.profile], [globalLibraryKey, staged.library]], true);
            if (!session.active()) return;
            settings.edit = null;
            settings.pendingGroup = null;
            return { next: staged.profile, key: session.key };
        });
    }

    function peopleSettings(body) {
        if (settings.libraryEdit || settings.peopleView === 'library') {
            peopleHeader(body, settings.libraryEdit ? 'Карточка библиотеки' : 'Глобальная библиотека');
            return librarySettings(body);
        }
        if (settings.groupEdit) {
            peopleHeader(body, settings.groupEdit.id ? settings.groupEdit.title : 'Новая группа');
            return groupSettings(body);
        }
        if (settings.memberPicker) {
            peopleHeader(body, settings.memberPicker.group?.title || 'Добавить персонажа');
            return memberPicker(body, settings.memberPicker);
        }
        if (settings.avatarEdit) {
            peopleHeader(body, 'Аватарка в этом чате');
            return avatarException(body, settings.avatarEdit);
        }
        if (settings.edit) return personEditor(body, settings.edit);
        const toolbar = E('div', 'sg-ui-people-tools');
        toolbar.append(settingsButton('plus', 'Добавить персонажа', () => openMemberPicker(), true),
            settingsButton('group', 'Создать группу', () => {
                settings.groupEdit = { id: '', title: '', parentId: '', leaderId: '', order: cfg.groups.length, shortcut: false };
                drawSettings();
            }), settingsButton('library', 'Библиотека', () => {
                settings.peopleView = 'library';
                drawSettings();
            }));
        body.append(toolbar);
        const known = new Map([...lastBuild.known, ...cfg.profiles.map(person => [person.id, person])]);
        const groups = cfg.groups;
        const leaders = new Map(groups.filter(group => group.leaderId).map(group => [group.leaderId, group]));
        function line(group, leader) {
            const branch = E('section', 'sg-ui-family');
            const head = E('div', 'sg-ui-family-heading');
            if (leader) head.append(portraitButton(leader, () => editProfile(leader)));
            if (!leader || group && group.title !== leader.name) head.append(E('span', 'sg-ui-family-name', group.title));
            if (group) head.append(settingsButton('settings', 'Настроить группу «' + group.title + '»', () => {
                settings.groupEdit = { ...group };
                drawSettings();
            }));
            head.append(settingsButton('plus', 'Добавить участника · ' + (group?.title || leader.name), () => openMemberPicker(group || {
                id: 'group-' + (ctx().uuidv4?.() || SGLibrary.newId()),
                title: leader.name, parentId: '', leaderId: leader.id, order: groups.length, shortcut: false,
            }, leader)));
            branch.append(head);
            if (group) {
                const subgroups = groups.filter(item => item.parentId === group.id);
                const members = groupMembers(group).filter(person => person.id !== leader?.id && !subgroups.some(item => item.leaderId === person.id));
                if (members.length) {
                    const strip = E('div', 'sg-ui-member-strip');
                    for (const member of members) strip.append(portraitButton(member, () => editProfile(member)));
                    branch.append(strip);
                }
                for (const child of subgroups) branch.append(line(child, known.get(child.leaderId)));
            }
            return branch;
        }
        for (const person of SGGroups.sorted([...known.values()]).filter(item => SGGroups.display(item) === 'main')) {
            const group = leaders.get(person.id);
            if (!group?.parentId) body.append(line(group, person));
        }
        for (const group of groups) {
            if (group.parentId) continue;
            const leader = known.get(group.leaderId);
            if (SGGroups.display(leader) !== 'main') body.append(line(group, leader));
        }
        const other = SGGroups.sorted([...known.values()]).filter(person => !leaders.has(person.id) && SGGroups.display(person) !== 'main'
            && (SGGroups.display(person) !== 'group' || !groups.some(group => group.id === person.groupId)));
        if (other.length) {
            const strip = E('div', 'sg-ui-member-strip sg-ui-other');
            for (const person of other) strip.append(portraitButton(person, () => editProfile(person)));
            body.append(strip);
        }
        body.append(disclosure('Дополнительно', 'settings', panel => {
            panel.append(check('Автоматически находить персонажей в инфоблоках', cfg.autoDetect, value => {
                change('autoDetect', value);
                refreshPeople = true;
            }));
            if (cfg.ignored.length) panel.append(B('Сбросить список скрытых имён', () => {
                cfg.ignored = [];
                save();
                refreshPeople = true;
            }));
        }, 'people-advanced'));
    }


    function metricsSettings(b) {
        b.append(settingHint('[Р] Имя:affinity:+1; Имя:trust:=25. Число без знака или с = задаёт значение. +/− прибавляет или вычитает. Расчёт идёт по истории.'));
        const add = () => {
            if (cfg.metrics.length >= 20) {
                status = 'Максимум 20 показателей.';
                drawSettings();
                return;
            }
            cfg.metrics.push({
                id: 'stat' + Date.now().toString(36), name: 'Новый показатель', min: 0, max: 100, initial: 0, style: 'bar', color: cfg.accent
            });
            save();
            drawSettings();
        };
        b.append(B('+ Добавить показатель', add));
        for (const [i, m] of cfg.metrics.entries()) {
            const box = E('div', 'sg-box');
            const update = (k, v) => {
                const next = { ...m, [k]: v };
                if (!/^[a-z][a-z0-9_-]{0,31}$/i.test(next.id) || cfg.metrics.some((x, j) => j !== i && C.norm(x.id) === C.norm(next.id)) || !Number.isFinite(next.min) || !Number.isFinite(next.max) || next.min >= next.max) {
                    status = 'Неверный ID, дубликат или диапазон.';
                    settings.info.textContent = status;
                    return;
                }
                Object.assign(m, next);
                m.initial = Math.max(m.min, Math.min(m.max, m.initial));
                save();
            };
            box.append(field('Название', m.name, v => update('name', v)), field('ID (латиница)', m.id, v => update('id', v)), append(E('div', 'sg-statrow'), field('Мин.', m.min, v => update('min', v), 'number'), field('Макс.', m.max, v => update('max', v), 'number'), field('Старт', m.initial, v => update('initial', v), 'number')), select('Вид', m.style, [['hearts', 'Сердце'], ['bar', 'Шкала'], ['number', 'Число']], v => update('style', v)), field('Цвет', m.color, v => update('color', v), 'color'), B('Удалить', () => {
                cfg.metrics.splice(i, 1);
                save();
                drawSettings();
            }));
            b.append(box);
        }
    }

    function promptSettings(b) {
        b.append(settingHint('Classic и Little Hearts Club распознаются автоматически. Для другого формата настройте маркеры и замените прежнюю инструкцию в Character Note или лорбуке.'));
        b.append(field('Внешний тег без скобок', cfg.tag, v => change('tag', v, true)));
        const grid = E('div', 'sg-grid');
        for (const k of Object.keys(C.sections))
            grid.append(field(k, cfg.sections[k], v => {
                cfg = C.validate({ ...cfg, sections: { ...cfg.sections, [k]: v } });
                save();
                drawSettings();
            }));
        b.append(grid);
        const ta = E('textarea');
        ta.value = C.prompt(cfg);
        ta.readOnly = true;
        b.append(ta, B('Копировать промпт', async () => {
            try {
                await host.navigator.clipboard.writeText(ta.value);
                status = 'Промпт скопирован.';
            }
            catch {
                ta.focus();
                ta.select();
                status = 'Выделено — скопируйте вручную.';
            }
            if (settings)
                settings.info.textContent = status;
        }));
    }

    function contextSettings(b) {
        b.append(
            check('Очищать исходящий запрос Chat Completion', cfg.clean, v => change('clean', v)),
            settingHint('В запросе остаются два последних подтверждённых инфоблока. История чата и блоки X Blocks сохраняются. Используйте один способ очистки.'),
            note('Последняя проверка · ' + lastClean),
        );
    }

    function diagnosticSettings(b) {
        const report = E('dl', 'sg-diagnostics');
        b.append(report);
        settings.report = report;
        updateDiagnostics();
    }

    function updateDiagnostics() {
        const report = settings?.report;
        if (!report) return;
        const { hits, misses, samples, last } = performanceStats;
        const times = [...samples].sort((a, b) => a - b);
        const p95 = times[Math.ceil(times.length * .95) - 1];
        const ms = value => value === undefined ? '—' : value.toFixed(2) + ' мс';
        const values = [
            ['История в индексе', (lastBuild.indexed ?? 0) + ' из ' + (ctx()?.chat?.length ?? 0)],
            ['Панели в чате', widgets.size],
            ['Совпадения / промахи кэша', hits + ' / ' + misses],
            ['Последний проход', ms(last?.elapsed)],
            ['95-й процентиль последних проходов', ms(p95)],
            ['Проверено / переиндексировано за проход', last ? last.checked + ' / ' + last.processed : '—'],
            ['Строк DOM проверено / панелей обновлено', last ? last.visited + ' / ' + last.rendered : '—'],
            ['Инфоблоки из X Blocks', lastBuild.externalBlocks ?? 0],
            ['Очистка контекста', lastClean],
        ];
        report.replaceChildren(...values.flatMap(([label, value]) => [E('dt', '', label), E('dd', '', value)]));
    }

    function download(name, data) {
        const blob = data instanceof host.Blob ? data : new host.Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), url = host.URL.createObjectURL(blob), a = E('a');
        a.href = url;
        a.download = name;
        doc.body.append(a);
        a.click();
        a.remove();
        host.setTimeout(() => host.URL.revokeObjectURL(url), 2000);
    }

    function profileEnvelope(profile) {
        return { format: 'storyglass-profile', version: 1, profile };
    }

    function jsonBytes(value) {
        return new TextEncoder().encode(JSON.stringify(value, null, 2));
    }

    async function exportZip() {
        const owner = settings;
        if (!owner || owner.dialog.inert) return;
        owner.dialog.inert = true;
        showStatus('Собираю ZIP…');
        try {
            const snapshot = portableProfile();
            const entries = new Map([['profile.json', jsonBytes({ ...profileEnvelope(snapshot), playerBinding: appearance.player })]]);
            for (const person of snapshot.profiles) {
                if (person.avatar) throw new Error('Сначала перенесите старые аватарки в файловое хранилище.');
                const ref = person.avatarFile;
                const name = ref && 'images/' + ref.hash + '.webp';
                if (name && !entries.has(name)) entries.set(name, await imageFiles.load(ref));
            }
            download('Story_Glass_Profile.zip', SGFiles.zip(entries));
            if (settings === owner) showStatus('Переносимый профиль собран.');
        } catch (error) {
            if (settings === owner) showStatus(error.message);
        } finally {
            owner.dialog.inert = false;
        }
    }

    async function browserStorageSnapshot() {
        const legacy = {};
        const originals = [];
        const local = {};
        let backupBytes = 0;
        let complete = true;
        const oldKey = key => /^(profile:|scope:|default-scope:)/.test(key);
        try {
            for (let i = 0; i < host.localStorage.length; i++) {
                const key = host.localStorage.key(i);
                if (!key?.startsWith(PREFIX) || !oldKey(key.slice(PREFIX.length))) continue;
                const value = host.localStorage.getItem(key);
                const id = key.slice(PREFIX.length);
                try { local[id] = JSON.parse(value); } catch { local[id] = value; }
                legacy[id] = local[id];
                originals.push(local[id]);
            }
        } catch { complete = false; }
        try {
            const db = await database();
            await new Promise((resolve, reject) => {
                const request = db.transaction('profiles').objectStore('profiles').openCursor();
                request.onerror = () => reject(request.error);
                request.onsuccess = () => {
                    const cursor = request.result;
                    if (!cursor) return resolve();
                    if (typeof cursor.key === 'string' && cursor.key.startsWith(PREFIX) && oldKey(cursor.key.slice(PREFIX.length))) {
                        legacy[cursor.key.slice(PREFIX.length)] = cursor.value;
                        originals.push(cursor.value);
                    } else if (typeof cursor.key === 'string' && cursor.key.startsWith(PREFIX + 'backup:') && cursor.value instanceof host.Blob) {
                        backupBytes += cursor.value.size;
                    }
                    cursor.continue();
                };
            });
        } catch { complete = false; }
        return { legacy, local, originals, complete, backupBytes };
    }

    async function freshSettingsSnapshot() {
        const response = await host.fetch('/api/settings/get', {
            method: 'POST', headers: ctx().getRequestHeaders(), body: '{}', cache: 'no-store',
            signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error('Не удалось прочитать настройки SillyTavern.');
        const wrapper = await response.json();
        return JSON.parse(wrapper.settings).extension_settings?.[settingsNamespace]?.entries ?? {};
    }

    function backupEnvelope(entries, legacy, legacyLocal = {}) {
        return { format: 'storyglass-storage', version: 1, entries, legacy, legacyLocal };
    }

    async function backupArchive(entries, legacy, refs, local = {}) {
        const items = new Map([['profile.json', jsonBytes(backupEnvelope(entries, legacy, local))]]);
        let total = items.get('profile.json').length;
        for (const ref of refs) {
            const bytes = await imageFiles.load(ref);
            total += bytes.length;
            if (total > SGFiles.maxArchive) throw new Error('Резервная копия превышает 32 МБ.');
            items.set('images/' + ref.hash + '.webp', bytes);
        }
        return SGFiles.zip(items);
    }

    async function restoreBrowserLegacy(entries) {
        if (!entries.length) return;
        const db = await database();
        await new Promise((resolve, reject) => {
            const transaction = db.transaction('profiles', 'readwrite');
            transaction.oncomplete = resolve;
            transaction.onabort = () => reject(transaction.error);
            const store = transaction.objectStore('profiles');
            for (const [key, value] of entries) {
                if (legacyValue(key) != null) continue;
                const request = store.get(PREFIX + key);
                request.onsuccess = () => {
                    if (request.result === undefined) store.put(value, PREFIX + key);
                };
            }
        });
    }

    function managerTask(action) {
        const owner = settings;
        if (!owner || owner.dialog.inert) return;
        owner.dialog.inert = true;
        showStatus('Работаю с хранилищем…');
        void action(owner).catch(error => {
            console.warn('[Story Glass] Data Manager:', error);
            if (settings === owner) showStatus(error.message || 'Операция не завершилась.');
        }).finally(() => { owner.dialog.inert = false; });
    }

    async function auditData(owner) {
        const entries = structuredClone(serverEntries() ?? {});
        const [{ legacy, originals, complete, backupBytes }, files] = await Promise.all([browserStorageSnapshot(), imageFiles.list()]);
        const refs = SGData.refs([entries, originals]);
        const known = new Set(files.map(file => file.hash));
        const sizes = new Map();
        for (let offset = 0; offset < files.length; offset += 8) {
            const slice = files.slice(offset, offset + 8);
            const lengths = await Promise.all(slice.map(imageFiles.size));
            slice.forEach((ref, index) => sizes.set(ref.hash, lengths[index]));
        }
        if (settings !== owner) return;
        owner.audit = {
            entries, legacy, complete, sizes, backupBytes, legacyBytes: SGData.size(originals),
            unused: files.filter(file => !refs.has(file.hash)),
            missing: [...refs.values()].filter(item => !known.has(item.ref.hash)),
            duplicates: SGData.duplicates({ ...legacy, ...entries }),
            reused: [...refs.values()].filter(item => item.count > 1).length,
        };
        showStatus('Проверка завершена.');
        drawSettings();
    }

    function bytesLabel(size) {
        return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(size / 1024) + ' КиБ';
    }

    function dataManager(panel) {
        const owner = settings;
        panel.append(row(
            B('Проверить хранилище', () => managerTask(auditData)),
            B('Скачать резервный ZIP', () => managerTask(async () => {
                const entries = await freshSettingsSnapshot();
                const { legacy, local, complete } = await browserStorageSnapshot();
                if (!complete) throw new Error('Браузер не дал прочитать все старые записи.');
                const files = await imageFiles.list();
                download('Story_Glass_Storage_Backup.zip', await backupArchive(entries, legacy, files, local));
                showStatus('Резервная копия подготовлена.');
            })),
            B('Скачать копию перед очисткой', () => managerTask(async () => {
                const { value } = await readLegacy('backup:cleanup');
                if (!(value instanceof host.Blob)) throw new Error('Копии очистки пока нет.');
                download('Story_Glass_Cleanup_Backup.zip', value);
                showStatus('Копия очистки подготовлена.');
            })),
        ));

        const restoreInput = E('input');
        restoreInput.type = 'file';
        restoreInput.accept = '.zip,application/zip';
        restoreInput.addEventListener('change', () => {
            const file = restoreInput.files?.[0];
            if (!file) return;
            restoreInput.value = '';
            managerTask(async owner => {
                if (file.size > SGFiles.maxArchive) throw new Error('Резервный ZIP превышает 32 МБ.');
                const archive = SGFiles.unzip(await file.arrayBuffer());
                const data = JSON.parse(new TextDecoder().decode(archive.get('profile.json')));
                const { entries, legacy, local } = SGData.validateBackup(data);
                const assetCount = archive.size - 1;
                if (!host.confirm('Восстановить записей настроек: ' + entries.length + ', файлов: ' + assetCount
                    + '? Совпадающие серверные записи будут заменены.')) return;
                if (entries.some(([, value]) => hasInlineAvatar(value))) throw new Error('В резервной копии есть встроенные аватарки в серверных записях.');
                const missing = new Map([...SGData.refs(data.entries)].filter(([hash]) => !archive.has('images/' + hash + '.webp')));
                for (const { ref } of missing.values()) await imageFiles.load(ref);
                for (const [path, bytes] of archive) {
                    const match = /^images\/([a-f0-9]{64})\.webp$/.exec(path);
                    if (!match) continue;
                    await imageFiles.restore({ path: '/user/images/story_glass/' + match[1] + '.webp', hash: match[1] }, bytes);
                }
                if (settings !== owner) return;
                if (entries.length) await writeValues(entries, true, true);
                await restoreBrowserLegacy(legacy);
                let localSkipped = 0;
                for (const [key, value] of local) {
                    if (legacyValue(key) != null) continue;
                    try {
                        host.localStorage.setItem(PREFIX + key, typeof value === 'string' ? value : JSON.stringify(value));
                    } catch { localSkipped++; }
                }
                owner.audit = null;
                showStatus('Резервная копия восстановлена. Переоткройте текущий чат.'
                    + (localSkipped ? ' Дополнительные старые копии остаются в ZIP: ' + localSkipped + '.' : ''));
                drawSettings();
                // The next activation must load the restored layers, including repaired aliases.
                owner.reopenChat = true;
            });
        });
        const label = E('label', '', 'Восстановить из резервного ZIP');
        label.append(restoreInput);
        panel.append(label);

        const audit = owner.audit;
        if (!audit) return;
        const total = [...audit.sizes.values()].reduce((sum, size) => sum + (size ?? 0), 0);
        const unknown = [...audit.sizes.values()].filter(size => size === null).length;
        panel.append(
            note('Серверные настройки: ' + bytesLabel(SGData.size(audit.entries))
                + ' · старые записи браузера: ' + bytesLabel(audit.legacyBytes)
                + ' · резервные копии в браузере: ' + bytesLabel(audit.backupBytes)),
            note('Изображения: ' + bytesLabel(total) + (unknown ? ' · размер ' + unknown + ' файлов неизвестен' : '')),
            note('Повторно используемых файлов: ' + audit.reused + ' · отсутствующих: ' + audit.missing.length),
        );
        if (!audit.complete) panel.append(note('Часть браузерных записей недоступна. Очистка отключена.'));
        if (audit.duplicates.length) {
            panel.append(heading('Совпадающие профили'));
            for (const group of audit.duplicates) panel.append(note(group.join('\n')));
        }
        if (audit.missing.length) {
            panel.append(heading('Отсутствующие файлы'));
            for (const { ref } of audit.missing) panel.append(note(ref.path));
        }
        const recoverable = Object.entries({ ...audit.legacy, ...audit.entries })
            .filter(([key, value]) => (key.startsWith('profile:') && value != null)
                || key.startsWith('chat-profile:') && value?.overrides && Object.keys(value.overrides).length);
        if (recoverable.length) {
            panel.append(heading('Восстановление привязки'));
            const choice = select('Сохранённый источник', '', [['', 'Выбрать запись'],
                ...recoverable.map(([key, value]) => [key, value?.name || key])], key => {
                owner.recovery = key;
                drawSettings();
            });
            choice.querySelector('select').value = owner.recovery || '';
            panel.append(choice);
            if (owner.recovery) panel.append(note(owner.recovery), B('Привязать к текущему чату', () => {
                const record = recoverable.find(([key]) => key === owner.recovery);
                if (!record || !host.confirm('Применить эту сохранённую раскладку к текущему чату? Исходная запись сохранится.')) return;
                updateStoredProfile(async session => {
                    const [sourceKey, raw] = record;
                    const parent = raw?.parent;
                    const parentRecord = parent && audit.entries[SGProfiles.cardKey(parent)];
                    const base = parentRecord
                        ? SGProfiles.apply(profileSnapshot(globalBaseline()), parentRecord.overrides)
                        : parent ? audit.entries['profile:' + parent] ?? globalBaseline() : cardProfile;
                    const previous = raw?.overrides ? SGProfiles.apply(base, raw.overrides) : raw;
                    const cfgImport = readProfile(previous, 'chat');
                    const staged = await stageLibrary(await imageFiles.convert(cfgImport), true);
                    const backupAppearance = audit.entries[appearanceKey(sourceKey.replace(/^chat-profile:|^profile:/, ''))];
                    if (backupAppearance) staged.appearance = SGLibrary.overrides(backupAppearance);
                    if (!session.active()) return;
                    const destination = SGProfiles.chatKey(chatKey);
                    await writeValues([[destination, staged.profile], [globalLibraryKey, staged.library],
                        [appearanceKey(chatKey), staged.appearance]], true);
                    return { next: staged.profile, key: destination, appearance: staged.appearance,
                        message: 'Привязка восстановлена для текущего чата.' };
                });
            }));
        }
        if (!audit.unused.length) return;
        panel.append(heading('Кандидаты на очистку'), note('У этих файлов нет ссылок в проверенных настройках Story Glass. Перед удалением создаётся резервная копия.'));
        const selected = new Set();
        for (const ref of audit.unused) {
            const size = audit.sizes.get(ref.hash);
            const control = check(ref.hash.slice(0, 12) + '.webp' + (size == null ? '' : ' · ' + bytesLabel(size)), false, value => {
                if (value) selected.add(ref.hash);
                else selected.delete(ref.hash);
            });
            control.title = ref.path;
            if (!audit.complete) control.querySelector('input').disabled = true;
            const preview = E('details');
            preview.append(E('summary', '', 'Предпросмотр'));
            preview.addEventListener('toggle', () => {
                if (!preview.open || preview.querySelector('img')) return;
                const image = E('img', 'sg-storage-preview');
                image.alt = ref.hash;
                image.loading = 'lazy';
                image.src = ref.path;
                preview.append(image);
            });
            panel.append(row(control, preview));
        }
        if (!audit.complete) return;
        panel.append(B('Очистить выбранные файлы', () => {
            const candidates = audit.unused.filter(ref => selected.has(ref.hash));
            if (!candidates.length) return showStatus('Отметьте файлы для очистки.');
            if (!host.confirm('Удалить выбранные файлы (' + candidates.length + ') после создания резервной копии?')) return;
            managerTask(async owner => {
                const archive = await backupArchive({}, {}, candidates);
                await backupLegacy('cleanup', archive);
                const current = await freshSettingsSnapshot();
                const browser = await browserStorageSnapshot();
                if (!browser.complete) throw new Error('Не удалось повторно проверить старые записи.');
                const refs = SGData.refs([current, serverEntries(), browser.originals]);
                if (candidates.some(ref => refs.has(ref.hash))) throw new Error('На один из файлов появилась ссылка. Повторите проверку.');
                if (settings !== owner) return;
                let removed = 0;
                for (const ref of candidates) {
                    await imageFiles.remove(ref);
                    removed++;
                }
                owner.audit = null;
                showStatus('Удалено файлов: ' + removed + '. Резервная копия доступна.');
                drawSettings();
            });
        }));
    }


    function dataSettings(b) {
        b.append(settingHint('JSON содержит настройки и пути к файлам. Для переноса изображений на другой сервер выберите ZIP.'));
        const scopeControl = select('Область профиля', cfg.scope, [['chat', 'Только исключения текущего чата'], ['card', 'Общий профиль карточки']], scope => {
            if (scope === cfg.scope) return;
            storageKey = scope === 'card' ? SGProfiles.cardKey(cardKey) : SGProfiles.chatKey(chatKey);
            cfg = structuredClone(scope === 'card' ? cardProfile : chatProfile);
            const k = keyFor(ctx());
            void (scope === 'card' ? oldCard(k) : oldChat(k)).then(previous => {
                if (keyFor(ctx()).chat !== k.chat || cfg.scope !== scope) return;
                profileFallbackKey = previous?.key || '';
                legacyProfile = cfg.profiles.some(person => person.avatar) && Boolean(profileFallbackKey);
                drawSettings();
            });
            revision++;
            schedule();
            drawSettings();
        });
        if (cfg.scope === 'chat') b.append(B('Сделать текущий профиль общим для карточки', () => {
            if (!host.confirm('Применить текущую раскладку ко всем чатам этой карточки? Их исключения сохранятся.')) return;
            updateStoredProfile(async session => {
                const next = { ...cfg, scope: 'card' };
                const destination = SGProfiles.cardKey(cardKey);
                // The old chat exceptions are retained, even when they match the new card defaults.
                await writeValues([[destination, next]], true);
                return { next, key: destination };
            });
        }));
        else b.append(B('Сохранить оформление как глобальные настройки', () => {
            if (!host.confirm('Сделать текущее оформление и общие переключатели настройками по умолчанию?')) return;
            updateStoredProfile(async session => {
                await writeValues([[SGProfiles.globalKey, SGProfiles.defaults(cfg)]], true);
                return { next: cfg, key: session.key };
            });
        }));
        b.append(scopeControl,
            B('Экспорт настроек JSON', () => {
                const profile = portableProfile();
                for (const person of profile.profiles) delete person.avatar;
                download('Story_Glass_Profile.json', { ...profileEnvelope(profile), playerBinding: appearance.player });
            }),
            B('Экспорт профиля ZIP', exportZip),
            B('Скачать резервную копию переноса', async () => {
                const { value } = await readLegacy('backup:' + (profileFallbackKey || storageKey));
                if (value instanceof host.Blob) download('Story_Glass_Avatar_Backup.zip', value);
                else showStatus('Для этой области пока нет резервной копии.');
            }));
        if (legacyProfile) b.append(B('Перенести старые аватарки', () => {
            if (!host.confirm('Перенести аватарки на сервер? Сначала будет создана резервная копия.')) return;
            updateStoredProfile(async session => {
                const legacyKey = profileFallbackKey;
                const legacy = await readLegacy(legacyKey);
                if (!legacy.source || !session.active()) return;
                const original = typeof legacy.value === 'string' ? JSON.parse(legacy.value) : legacy.value;
                const blob = SGFiles.zip(new Map([['profile.json', jsonBytes(profileEnvelope(original))]]));
                await backupLegacy(legacyKey, blob);
                const next = await imageFiles.convert(structuredClone(cfg));
                const staged = await stageLibrary(next);
                if (!session.active()) return;
                await writeValues([[session.key, staged.profile], [globalLibraryKey, staged.library]], true);
                return { next: staged.profile, key: session.key,
                    message: 'Аватарки перенесены. Старая запись и резервная копия сохранены.' };
            });
        }));

        const fileInput = E('input');
        fileInput.type = 'file';
        fileInput.accept = '.json,.zip,application/json,application/zip';
        fileInput.addEventListener('change', () => {
            const file = fileInput.files?.[0];
            if (!file) return;
            updateStoredProfile(async session => {
                const zip = /\.zip$/i.test(file.name);
                if (file.size > (zip ? SGFiles.maxArchive : 8 * 1024 * 1024)) throw new Error('Файл слишком большой.');
                const entries = zip ? SGFiles.unzip(await file.arrayBuffer()) : null;
                let data;
                try {
                    const text = entries ? new TextDecoder().decode(entries.get('profile.json')) : await file.text();
                    data = JSON.parse(text.replace(/^\uFEFF/, ''));
                } catch {
                    throw new Error('Не удалось прочитать JSON профиля.');
                }
                if (!session.active()) return;
                if (data?.format !== 'storyglass-profile' || data.version !== 1 || !data.profile
                    || typeof data.profile !== 'object' || Array.isArray(data.profile)) throw new Error('Это не профиль Story Glass.');
                const valid = C.validate({ ...data.profile, scope: cfg.scope });
                const acceptedAvatars = new Set(valid.profiles.map(person => person.avatar).filter(Boolean));
                if ((Array.isArray(data.profile.profiles) ? data.profile.profiles : []).some(person =>
                    (person?.avatar && !acceptedAvatars.has(person.avatar))
                    || (person?.avatarFile && !person.avatar && !SGFiles.reference(person.avatarFile)))) {
                    throw new Error('В профиле есть неподдерживаемая аватарка.');
                }
                if (!host.confirm('Заменить настройки текущего профиля и сохранить его аватарки на сервере?')) return;
                const next = await imageFiles.convert(valid, entries);
                const staged = await stageLibrary(next, true, data.playerBinding);
                if (!session.active()) return;
                await writeValues([[session.key, staged.profile], [globalLibraryKey, staged.library],
                    [appearanceKey(chatKey), staged.appearance]], true);
                return { next: staged.profile, key: session.key, appearance: staged.appearance };
            });
        });
        const label = E('label', '', 'Импорт профиля JSON или ZIP');
        label.append(fileInput);
        b.append(label, B('Сбросить текущий профиль', () => {
            if (!host.confirm('Сбросить настройки? История сообщений останется.')) return;
            updateStoredProfile(async session => {
                const next = cfg.scope === 'chat' ? { ...cardProfile, scope: 'chat' } : globalBaseline();
                const empty = SGLibrary.overrides();
                await writeValues([[session.key, next], [appearanceKey(chatKey), empty]], true);
                return { next, key: session.key, appearance: empty };
            });
        }));
    }

    async function updateStoredProfile(operation) {
        const dialog = settings?.dialog;
        if (!dialog || dialog.inert) return;
        const owner = settings;
        const chat = chatKey;
        const key = storageKey;
        const active = () => !stopped && settings === owner && chatKey === chat
            && storageKey === key && keyFor(ctx()).chat === chat;
        if (!storageKey || profileReadFailed) {
            showStatus('Профиль не сохранён. Откройте SillyTavern в обычной вкладке браузера и обновите страницу.');
            drawSettings();
            return;
        }
        const previousStatus = status;
        ++saveSequence;
        dialog.inert = true;
        showStatus('Сохраняю профиль…');
        try {
            const result = await operation({ active, key });
            if (!active()) return;
            if (result) {
                cfg = result.next;
                if (result.appearance) appearance = result.appearance;
                adoptLayer(cfg);
                legacyProfile = cfg.profiles.some(person => person.avatar);
                storageKey = result.key;
                revision++;
                schedule();
            }
            showStatus(result ? result.message || 'Сохранено в настройках SillyTavern.' : previousStatus);
            drawSettings();
        } catch (error) {
            if (active()) {
                showStatus(error?.name === 'Error' ? error.message : storageError(error));
                drawSettings();
            }
        } finally {
            dialog.inert = false;
        }
    }

    function cleanPrompt(data) {
        const c = ctx();
        if (!c || !generation || keyFor(c).chat !== generation.chat)
            return;
        const chatTypes = ['normal', 'continue', 'swipe', 'regenerate', 'append'];
        if (!chatTypes.includes(generation.type) || !chatTypes.includes(data?.type ?? generation.type))
            return;
        try {
            if (!load(c)) return;
            if (!cfg.enabled || !cfg.clean)
                return;
            if (!Array.isArray(data?.messages)) {
                lastClean = 'Нет массива messages — очистка пропущена.';
                return;
            }
            const caughtUp = lastBuild.sync && !syncHistory(c).pending;
            if (!caughtUp) {
                lastClean = 'Индекс обновляется, запрос отправлен целиком.';
                updateDiagnostics();
                return;
            }
            const result = C.cleanMessages(data.messages, cfg, lastBuild.hasInlineMessage);
            if (result.removed)
                data.messages = result.messages;
            lastClean = 'Убрано блоков: ' + result.removed + '. Сохранено подтверждённых: ' + result.kept + '.';
            updateDiagnostics();
        }
        catch (error) {
            lastClean = 'Ошибка: ' + error.message;
            console.warn('[Story Glass cleaner]', error);
        }
    }

    function on(c, name, fn) {
        const event = name.startsWith('/') ? name : (c?.eventTypes ?? c?.event_types)?.[name];
        if (!event || !c.eventSource)
            return;
        c.eventSource.on(event, fn);
        subs.push([c.eventSource, event, fn]);
    }

    function messageChanged(id) {
        const index = typeof id === 'number' || typeof id === 'string' && /^\d+$/.test(id)
            ? Number(id)
            : NaN;
        if (Number.isSafeInteger(index))
            touched.add(index);
        else
            checkOrder = true;
        schedule();
    }

    function orderChanged() {
        checkOrder = true;
        schedule();
    }

    function chatRenamed(event) {
        if (!event || typeof event !== 'object') return;
        const owner = SGProfiles.cardId(event.avatarId, event.groupId);
        const oldName = SGProfiles.fileId(event.oldFileName), newName = SGProfiles.fileId(event.newFileName);
        if (!owner || !oldName || !newName || oldName === newName) return;
        const values = serverEntries() ?? {};
        const card = values['locator:card:' + owner] || owner;
        const from = values[SGProfiles.locator(card, oldName)];
        const current = keyFor(ctx());
        const isCurrent = current.card === card && current.name === newName;
        const id = (!from?.retired && from?.id) || (isCurrent && current.tag ? current.chat : JSON.stringify([card, 'file', oldName]));
        const tag = from?.tag || (isCurrent ? current.tag : '');
        const alias = { id, tag, legacyNames: [...new Set([oldName, ...(from?.legacyNames ?? [])])] };
        writeValues([[SGProfiles.locator(card, newName), alias]], true, true).then(() => {
            if (stopped || keyFor(ctx()).card !== card || keyFor(ctx()).name !== newName) return;
            chatKey = '';
            schedule();
        }).catch(error => console.warn('[Story Glass] Chat rename:', error));
    }

    function chatDeleted(filename, group) {
        const current = keyFor(ctx());
        const event = typeof filename === 'object' && filename !== null ? filename : null;
        const groupId = event?.groupId ?? group;
        const owner = event?.avatarId || groupId != null
            ? SGProfiles.cardId(event?.avatarId, groupId)
            : current.owner;
        const name = SGProfiles.fileId(event?.fileName ?? event?.chatId ?? filename);
        const values = serverEntries() ?? {};
        const card = values['locator:card:' + owner] || owner;
        const location = SGProfiles.locator(card, name);
        if (!owner || !name || !values[location]?.id) return;
        const old = values[location];
        writeValues([[location, { ...old, retired: true, generation: SGLibrary.newId() }]], true, true)
            .catch(error => console.warn('[Story Glass] Chat deletion:', error));
    }

    function chatChanged() {
        generation = null;
        orderChanged();
    }

    function endGeneration() {
        generation = null;
        schedule();
    }

    function esc(event) {
        if (event.key === 'Escape' && !settings?.dialog.inert)
            closeSettings();
    }

    function cleanup() {
        if (stopped)
            return;
        stopped = true;
        if (frame !== null)
            host.cancelAnimationFrame(frame);
        observer?.disconnect();
        avatarObserver?.disconnect();
        nativeObserver?.disconnect();
        personaListObserver?.disconnect();
        for (const [source, event, fn] of subs) {
            if (typeof source.removeListener === 'function')
                source.removeListener(event, fn);
            else
                source.off?.(event, fn);
        }
        clear();
        closeSettings();
        wandThemeObserver?.disconnect();
        wandItem?.remove();
        style?.remove();
        doc.removeEventListener('keydown', esc);
        lifetime.removeEventListener('pagehide', cleanup);
        if (host[SLOT] === cleanup)
            delete host[SLOT];
    }
    cleanup.native = !runnerWindow;
    host[SLOT] = cleanup;
    try {
        const c = ctx();
        if (runnerCss) {
            style = E('style');
            style.id = 'sg-v01-style';
            style.textContent = runnerCss;
            doc.head.append(style);
        }
        for (const name of [
            'MESSAGE_RECEIVED', 'CHARACTER_MESSAGE_RENDERED', 'USER_MESSAGE_RENDERED',
            'MESSAGE_EDITED', 'MESSAGE_UPDATED', 'MESSAGE_SWIPED', 'MESSAGE_SWIPE_DELETED',
        ])
            on(c, name, messageChanged);
        on(c, '/extblocks/generated', ({ messageId } = {}) => messageChanged(messageId));
        on(c, 'MESSAGE_DELETED', orderChanged);
        on(c, 'CHARACTER_FIRST_MESSAGE_SELECTED', () => messageChanged(0));
        initNative(c);
        for (const name of ['APP_READY', 'MORE_MESSAGES_LOADED']) {
            on(c, name, schedule);
        }
        on(c, 'CHAT_CHANGED', chatChanged);
        on(c, 'CHAT_RENAMED', chatRenamed);
        on(c, 'CHAT_DELETED', chatDeleted);
        on(c, 'GROUP_CHAT_DELETED', name => {
            const filename = SGProfiles.fileId(name);
            const groups = (ctx()?.groups ?? []).filter(group => Array.isArray(group.chats)
                && group.chats.some(item => SGProfiles.fileId(item) === filename));
            if (groups.length) return;
            const aliases = Object.keys(serverEntries() ?? {}).filter(key => key.startsWith('locator:chat:["group:'));
            const owners = aliases.flatMap(key => {
                try {
                    const pair = JSON.parse(key.slice('locator:chat:'.length));
                    return Array.isArray(pair) && pair[1] === filename ? [pair] : [];
                } catch { return []; }
            });
            if (owners.length === 1) chatDeleted(name, owners[0][0].slice('group:'.length));
        });
        const events = c.eventTypes ?? c.event_types;
        const startEvent = events?.GENERATION_AFTER_COMMANDS ? 'GENERATION_AFTER_COMMANDS' : 'GENERATION_STARTED';
        on(c, startEvent, (type, _options, dryRun) => {
            generation = dryRun ? null : { type: type || 'normal', chat: keyFor(ctx()).chat };
        });
        on(c, 'GENERATION_ENDED', endGeneration);
        on(c, 'GENERATION_STOPPED', endGeneration);
        on(c, 'CHAT_COMPLETION_SETTINGS_READY', cleanPrompt);
        doc.addEventListener('keydown', esc);
        lifetime.addEventListener('pagehide', cleanup, { once: true });
        schedule();
    }
    catch (error) {
        cleanup();
        throw error;
    }
    return cleanup;
}
export { startStoryGlass };

import { SGCore } from './core.js';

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
        gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>', scene: '<path d="M8 3l4 2 4-2 5 4-3 4-2-1v11H8V10l-2 1-3-4z"/>', cast: '<circle cx="9" cy="7" r="3"/><circle cx="17" cy="10" r="2"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 15a4 4 0 0 1 5 4v1"/>', events: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h7"/>', chat: '<path d="M21 11a8 8 0 0 1-8 8H8l-5 3 1-6a8 8 0 0 1 7-13h2a8 8 0 0 1 8 8Z"/><path d="M8 11h8"/>', more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
    };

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
    const rowIds = new WeakMap();
    let indexedRevision = -1;
    let launcherRevision = -1;
    let indexKey = '';
    let seedKey = '';
    let cfg = C.defaults(), chatKey = '', cardKey = '', storageKey = '', scopeKey = '', lastBuild = { known: new Map(), records: new Map() }, revision = 0, frame = null, stopped = false, settings = null, settingsTab = 'main', status = '', launcher = null, area = null, observer = null, cache = new WeakMap(), parseKey = '', generation = null, lastClean = 'Не запускалась';
    const widgets = new Map(), subs = [];

    function get(key) {
        try {
            return host.localStorage.getItem(PREFIX + key);
        }
        catch {
            return null;
        }
    }

    function put(key, value) {
        try {
            host.localStorage.setItem(PREFIX + key, value);
            return true;
        }
        catch {
            return false;
        }
    }

    function keyFor(c) {
        const ch = c.characters?.[c.characterId];
        const group = c.groupId;
        const card = group != null ? 'group:' + group : 'card:' + (ch?.avatar || c.characterId || c.name2 || 'unknown');
        const id = typeof c.getCurrentChatId === 'function' ? c.getCurrentChatId() : ch?.chat;
        return { card, chat: id != null && id !== '' ? card + '|chat:' + id : card + '|chat:default' };
    }

    function load(c) {
        const k = keyFor(c);
        if (chatKey === k.chat)
            return;
        closeSettings();
        clear();
        chatKey = k.chat;
        cardKey = k.card;
        scopeKey = 'scope:' + chatKey;
        const scope = (get(scopeKey) || get('default-scope:' + cardKey)) === 'card' ? 'card' : 'chat';
        storageKey = 'profile:' + (scope === 'card' ? cardKey : chatKey);
        let raw = {};
        try {
            raw = JSON.parse(get(storageKey) || '{}');
        }
        catch { }
        cfg = C.validate({ ...raw, scope });
        revision++;
        cache = new WeakMap();
        chatData = null;
        checkOrder = true;
        lastBuild = { known: new Map(), records: new Map() };
        lastClean = 'Не запускалась';
    }

    function save() {
        const ok = put(storageKey, JSON.stringify(cfg));
        status = ok ? 'Сохранено в этом браузере.' : 'Не удалось сохранить: хранилище переполнено или недоступно. Экспортируйте профиль.';
        revision++;
        schedule();
        return ok;
    }

    function skin(e) {
        e.dataset.theme = cfg.theme;
        e.dataset.compact = String(cfg.compact);
        e.style.setProperty('--sg-alpha', cfg.opacity / 100);
        e.style.setProperty('--sg-radius', cfg.radius + 'px');
        e.style.setProperty('--sg-blur', cfg.blur + 'px');
        e.style.setProperty('--sg-avatar', cfg.avatarSize + 'px');
        if (cfg.accent !== C.defaults().accent)
            e.style.setProperty('--sg-accent', cfg.accent);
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
            make(char?.name || c.name2, 'main', char?.avatar && char.avatar !== 'none' ? '/characters/' + encodeURIComponent(char.avatar) : '');
        make(c.name1, 'player', typeof c.user_avatar === 'string' && c.user_avatar ? '/User Avatars/' + encodeURIComponent(c.user_avatar) : '');
        return res;
    }

    function profile(id) {
        return lastBuild.known.get(id) || cfg.profiles.find(p => p.id === id);
    }

    function avatar(p) {
        const src = p?.avatar || p?.fallback;
        const n = E(src ? 'img' : 'span', 'sg-avatar', src ? undefined : (p?.name || '?').slice(0, 2).toUpperCase());
        if (src) {
            n.src = src;
            n.alt = p.name;
            n.loading = 'lazy';
            n.addEventListener('error', () => {
                const f = E('span', 'sg-avatar', p.name.slice(0, 2).toUpperCase());
                n.replaceWith(f);
            }, { once: true });
        }
        if (p?.color)
            n.style.setProperty('--sg-pcolor', p.color);
        return n;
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
        root.replaceChildren();
        const top = E('div', 'sg-grow');
        top.append(E('div', 'sg-title', cfg.title));
        const w = C.worldParts(s.scenes.at(-1)?.world);
        const time = ['date', 'time', 'weather'].filter(k => cfg.modules[k]).map(k => w[k]).filter(Boolean).join(' · ');
        if (time)
            top.append(note(time));
        const gear = ib('gear', 'Настройки Story Glass', () => openSettings());
        root.append(row(top, gear));
        const present = new Set(s.scenes.flatMap(x => x.people.map(p => p.id)).filter(Boolean));
        let cast = [...lastBuild.known.values()].filter(p => p.pin || present.has(p.id) || p.role === 'main' && s.last.has(p.id));
        if (cfg.mode === 'solo') {
            const main = cast.find(p => p.role === 'main') || cast.find(p => p.role !== 'player' && p.role !== 'child') || cast[0];
            cast = main ? [main] : [];
        }
        cast = cast.slice(0, 16);
        const toggle = k => {
            v.tab = v.tab === k ? '' : k;
            render(v);
        };
        if (cast.length) {
            const cs = E('div', 'sg-cast');
            for (const p of cast) {
                const b = B('', () => toggle('p:' + p.id), p.name);
                b.classList.add('sg-char');
                b.setAttribute('aria-expanded', String(v.tab === 'p:' + p.id));
                b.append(avatar(p), E('span', 'sg-name', p.name + (present.has(p.id) ? ' ·' : '')));
                if (cfg.modules.stats && !cfg.hideScores && p.role !== 'child' && p.role !== 'player' && cfg.metrics[0] && (p.role === 'main' || p.pin || s.scores.has(p.id + '\u0000' + cfg.metrics[0].id)))
                    b.append(metricBox(s, p, cfg.metrics[0], true));
                cs.append(b);
            }
            root.append(cs);
        }
        const bottom = E('div', 'sg-row'), location = E('div', 'sg-grow sg-note', cfg.modules.place ? w.place : '');
        bottom.append(location);
        const tabs = E('div', 'sg-row sg-tabs');
        for (const [k, t, show] of [['scene', 'Одежда, позы и эмоции', cfg.modules.clothes || cfg.modules.pose || cfg.modules.mood], ['cast', 'Все персонажи', true], ['events', 'События', cfg.modules.events], ['chat', 'Сообщения', cfg.modules.chat], ['more', 'Другие данные', true]])
            if (show) {
                const b = ib(k, t, () => toggle(k));
                b.setAttribute('aria-expanded', String(v.tab === k));
                tabs.append(b);
            }
        bottom.append(tabs);
        root.append(E('div', 'sg-divider'), bottom);
        const panel = E('div', 'sg-panel');
        root.append(panel);
        if (v.tab === 'scene') {
            panel.append(heading('Текущая сцена'));
            for (const sc of s.scenes) {
                if (s.scenes.length > 1)
                    panel.append(note(sc.world));
                for (const p of sc.people)
                    panel.append(personRow(p));
                for (const ex of sc.extra)
                    panel.append(note(ex));
            }
        }
        else if (v.tab === 'cast') {
            panel.append(heading('Персонажи'));
            for (const p of lastBuild.known.values()) {
                if (p.auto && !s.last.has(p.id) && !p.pin && !s.scores.has(p.id + '\u0000' + cfg.metrics[0]?.id))
                    continue;
                const b = B('', () => toggle('p:' + p.id), p.name);
                b.append(row(avatar(p), E('span', '', p.name), note(roleNames[p.role] || '')));
                panel.append(b);
            }
        }
        else if (v.tab === 'events' || v.tab === 'chat') {
            panel.append(heading(v.tab === 'events' ? 'События' : 'Сообщения'));
            const list = s.history.filter(x => x.kind === v.tab || (v.tab === 'chat' && x.kind === 'events' && /чат|сообщен|приглаш|звон|LINE|message|chat/i.test(x.text)));
            for (const e of list.slice(-15).reverse())
                panel.append(E('div', 'sg-box', e.text));
            if (!list.length)
                panel.append(note('Нет записей.'));
        }
        else if (v.tab === 'more') {
            for (const k of ['thoughts', 'inventory', 'money', 'health'])
                if (cfg.modules[k] && s[k].length) {
                    panel.append(heading(C.modules[k]));
                    for (const x of s[k])
                        panel.append(note(x));
                }
            const raw = E('details');
            raw.append(E('summary', '', 'Исходный инфоблок'));
            const rawText = E('pre', 'sg-raw', [...String(s.raw).matchAll(C.blockRegex(cfg.tag))].map(match => match[0]).join('\n\n'));
            raw.append(rawText);
            panel.append(raw);
            if (s.unknown.length) {
                panel.append(heading('Нераспознанные строки'));
                for (const x of s.unknown)
                    panel.append(note(x));
            }
        }
        else if (v.tab.startsWith('p:')) {
            const id = v.tab.slice(2), p = profile(id);
            if (!p)
                return;
            panel.append(heading(p.name));
            if (cfg.modules.stats && !cfg.hideScores && p.role !== 'child' && p.role !== 'player')
                for (const m of cfg.metrics) {
                    panel.append(metricBox(s, p, m));
                    if (cfg.modules.graph)
                        panel.append(graph(s, p, m));
                }
            const current = s.scenes.flatMap(x => x.people).filter(x => x.id === id);
            if (current.length)
                current.forEach(x => panel.append(personRow(x)));
            else if (s.last.has(id))
                panel.append(personRow(s.last.get(id), true));
            else
                panel.append(note('Пока нет данных.'));
        }
    }

    function clear() {
        for (const widget of widgets.values()) {
            widget.root.remove();
            for (const node of widget.hiddenNodes)
                node.classList.remove('sg-source-hidden');
        }
        widgets.clear();
    }

    function readCached(m) {
        const raw = String(m.mes || '');
        const r = cache.get(m);
        if (r && r.raw === raw)
            return r.parsed;
        const p = C.parse(raw, cfg);
        cache.set(m, { raw, parsed: p });
        return p;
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
            const nextIndex = JSON.stringify([parseKey, cfg.profiles, cfg.ignored, cfg.metrics, cfg.autoDetect, nextSeed]);
            if (nextIndex !== indexKey || !lastBuild.sync) {
                indexKey = nextIndex;
                lastBuild = C.createHistory(cfg, readCached, seedProfiles);
            }
            indexedRevision = revision;
            seedKey = nextSeed;
        }
        const last = c.chat.length - 1;
        // Covers continue/regenerate paths when an event has no message ID.
        touched.add(last);
        lastBuild.sync(c.chat, touched, checkOrder || (chatData !== null && chatData !== c.chat));
        chatData = c.chat;
        touched.clear();
        checkOrder = false;
    }

    function apply() {
        frame = null;
        if (stopped)
            return;
        try {
            const c = ctx();
            const chat = doc.getElementById('chat');
            if (!c || !chat || !Array.isArray(c.chat))
                return;
            load(c);
            if (area !== chat) {
                observer?.disconnect();
                area = chat;
                // Host render events handle message content. Observe only added/removed message rows.
                observer = new host.MutationObserver(schedule);
                observer.observe(chat, { childList: true });
            }
            if (!launcher || !launcher.isConnected) {
                launcher = E('div', 'sg-launch');
                launcher.append(row(E('span', 'sg-grow', 'Story Glass'), ib('gear', 'Настройки', openSettings)));
                chat.before(launcher);
                launcherRevision = -1;
            }
            if (launcherRevision !== revision) {
                skin(launcher);
                launcherRevision = revision;
            }
            if (!cfg.enabled) {
                clear();
                launcher.hidden = false;
                checkOrder = true;
                touched.clear();
                return;
            }
            const rows = [...chat.querySelectorAll('.mes[mesid]')];
            let rowsRenumbered = false;
            for (const row of rows) {
                const id = row.getAttribute('mesid');
                if (rowIds.has(row) && rowIds.get(row) !== id)
                    rowsRenumbered = true;
                rowIds.set(row, id);
            }
            if (rowsRenumbered) {
                checkOrder = true;
                clear();
            }
            syncHistory(c);
            const { records, known } = lastBuild;
            const seen = new Set();
            for (const message of rows) {
                const id = Number(message.getAttribute('mesid'));
                const target = message.querySelector('.mes_text');
                const state = records.get(id);
                if (!target || !state || target.querySelector('textarea.edit_textarea, #curEditTextarea'))
                    continue;
                seen.add(id);
                let widget = widgets.get(id);
                if (!widget || widget.target !== target || widget.root.parentElement !== target) {
                    widget?.root.remove();
                    for (const node of widget?.hiddenNodes ?? [])
                        node.classList.remove('sg-source-hidden');
                    widget = { root: E('div', 'sg-root'), target, tab: widget?.tab || '', hiddenNodes: [] };
                    widgets.set(id, widget);
                    target.append(widget.root);
                }
                if (widget.s === state && widget.revision === revision && widget.known === known)
                    continue;
                Object.assign(widget, { s: state, revision, known });
                render(widget);
                for (const node of widget.hiddenNodes)
                    node.classList.remove('sg-source-hidden');
                widget.hiddenNodes = cfg.hideRaw
                    ? Array.from(target.getElementsByTagName(cfg.tag)).filter(node => !widget.root.contains(node))
                    : [];
                for (const node of widget.hiddenNodes)
                    node.classList.add('sg-source-hidden');
            }
            for (const [id, widget] of widgets) {
                if (seen.has(id))
                    continue;
                widget.root.remove();
                for (const node of widget.hiddenNodes)
                    node.classList.remove('sg-source-hidden');
                widgets.delete(id);
            }
            launcher.hidden = widgets.size > 0;
        }
        catch (error) {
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
        i.addEventListener('change', () => onChange(type === 'number' || type === 'range' ? Number(i.value) : i.value));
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

    function range(label, key, min, max) {
        const l = E('label', '', label + ' · ' + cfg[key]), i = E('input');
        i.type = 'range';
        i.min = min;
        i.max = max;
        i.value = cfg[key];
        i.style.width = '100%';
        i.addEventListener('input', () => {
            l.firstChild.nodeValue = label + ' · ' + i.value;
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
            settings.overlay.remove();
            settings = null;
        }
    }

    function openSettings() {
        if (settings) {
            closeSettings();
            return;
        }
        const overlay = E('div', 'sg-overlay'), dialog = E('div', 'sg-dialog');
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-label', 'Story Glass settings');
        overlay.append(dialog);
        doc.body.append(overlay);
        overlay.addEventListener('click', e => {
            if (e.target === overlay)
                closeSettings();
        });
        settings = { overlay, dialog, info: note(''), edit: null };
        drawSettings();
    }

    function drawSettings() {
        if (!settings)
            return;
        const { dialog } = settings;
        skin(dialog);
        dialog.replaceChildren();
        const top = E('div', 'sg-grow');
        top.append(E('div', 'sg-title', 'Story Glass · v0.2'), note('Настройки профиля · ' + (cfg.scope === 'card' ? 'карточка' : 'чат')));
        dialog.append(row(top, B('×', closeSettings, 'Закрыть')));
        const nav = E('div', 'sg-row sg-nav');
        for (const [k, t] of [['main', 'Вид'], ['people', 'Персонажи'], ['modules', 'Модули'], ['metrics', 'Шкалы'], ['prompt', 'Промпт'], ['context', 'Контекст'], ['data', 'Профиль']]) {
            const b = B(t, () => {
                settingsTab = k;
                settings.edit = null;
                drawSettings();
            });
            if (settingsTab === k)
                b.classList.add('sg-active');
            nav.append(b);
        }
        dialog.append(nav);
        const body = E('div');
        dialog.append(body);
        if (settingsTab === 'main')
            mainSettings(body);
        if (settingsTab === 'people')
            peopleSettings(body);
        if (settingsTab === 'modules')
            moduleSettings(body);
        if (settingsTab === 'metrics')
            metricsSettings(body);
        if (settingsTab === 'prompt')
            promptSettings(body);
        if (settingsTab === 'context')
            contextSettings(body);
        if (settingsTab === 'data')
            dataSettings(body);
        settings.info = note(status);
        dialog.append(E('div', 'sg-divider'), settings.info);
    }

    function mainSettings(b) {
        b.append(check('Включить панель для этого профиля', cfg.enabled, v => change('enabled', v)), field('Название', cfg.title, v => change('title', v)), select('Тема', cfg.theme, Object.entries(themeNames), v => change('theme', v, true)), select('Режим', cfg.mode, [['auto', 'Автоматический'], ['solo', 'Один персонаж'], ['multi', 'Несколько персонажей']], v => change('mode', v)), field('Акцент', cfg.accent, v => change('accent', v), 'color'), B('Акцент темы', () => change('accent', C.defaults().accent, true)), range('Размер аватарок', 'avatarSize', 30, 72), range('Непрозрачность', 'opacity', 35, 100), range('Размытие', 'blur', 0, 30), range('Скругление', 'radius', 0, 28), check('Компактный режим', cfg.compact, v => change('compact', v)), check('Скрыть цифры отношений', cfg.hideScores, v => change('hideScores', v)), check('Скрывать исходный тег на экране, если он виден как отдельный элемент', cfg.hideRaw, v => change('hideRaw', v)));
    }

    function moduleSettings(b) {
        b.append(note('Переключатели меняют интерфейс и текст конструктора. Чтобы модель перестала писать выключенные поля, обновите её инструкцию во вкладке «Промпт».'));
        for (const [k, t] of Object.entries(C.modules))
            b.append(check(t, cfg.modules[k], v => {
                cfg.modules[k] = v;
                save();
            }));
    }

    function editProfile(p) {
        settings.edit = { ...p, aliases: [...(p.aliases || [])] };
        drawSettings();
    }

    function peopleSettings(b) {
        b.append(check('Автоматически находить персонажей в инфоблоках', cfg.autoDetect, v => change('autoDetect', v)), note('Имена берутся из истории. Псевдонимы объединяют разные написания. Аватарки хранятся локально.'));
        if (settings.edit) {
            const p = settings.edit, box = E('div', 'sg-box'), name = E('input'), aliases = E('input');
            name.value = p.name || '';
            aliases.value = (p.aliases || []).join(', ');
            name.placeholder = 'Имя';
            aliases.placeholder = 'Другие имена через запятую';
            name.addEventListener('input', () => p.name = name.value);
            aliases.addEventListener('input', () => p.aliases = aliases.value.split(',').map(x => x.trim()).filter(Boolean));
            const photo = row(avatar(p));
            const file = E('input');
            file.type = 'file';
            file.accept = 'image/png,image/jpeg,image/webp,image/gif';
            file.addEventListener('change', async () => {
                if (!file.files?.[0])
                    return;
                try {
                    const f = file.files[0];
                    if (f.size > 20 * 1024 * 1024)
                        throw Error('Максимум 20 МБ');
                    const url = host.URL.createObjectURL(f);
                    try {
                        const img = new host.Image();
                        await new Promise((res, rej) => {
                            img.onload = res;
                            img.onerror = rej;
                            img.src = url;
                        });
                        const canvas = doc.createElement('canvas');
                        canvas.width = canvas.height = 256;
                        const side = Math.min(img.width, img.height);
                        canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
                        p.avatar = canvas.toDataURL('image/webp', .84);
                        if (settings?.edit === p)
                            drawSettings();
                    }
                    finally {
                        host.URL.revokeObjectURL(url);
                    }
                }
                catch (e) {
                    status = 'Ошибка загрузки изображения: ' + e.message;
                    drawSettings();
                }
            });
            photo.append(file);
            box.append(heading('Редактирование персонажа'), photo, B('Убрать аватарку', () => {
                p.avatar = '';
                drawSettings();
            }), E('label', '', 'Имя'), name, E('label', '', 'Псевдонимы и короткие ID'), aliases, select('Роль', p.role, Object.entries(roleNames), v => p.role = v), field('Цвет', p.color || cfg.accent, v => p.color = v, 'color'), check('Закрепить в основной панели', p.pin, v => p.pin = v), row(B('Сохранить', () => {
                if (!p.name.trim()) {
                    status = 'Укажите имя.';
                    drawSettings();
                    return;
                }
                const id = p.id || 'user:' + Date.now().toString(36);
                const old = cfg.profiles.find(x => x.id === id);
                if (old && C.norm(old.name) !== C.norm(p.name))
                    p.aliases.push(old.name);
                cfg.profiles = cfg.profiles.filter(x => x.id !== id);
                cfg.profiles.push({ ...p, id });
                cfg.ignored = cfg.ignored.filter(x => x !== C.norm(p.name));
                cfg = C.validate(cfg);
                settings.edit = null;
                save();
                syncHistory(ctx());
                drawSettings();
            }), B('Отмена', () => {
                settings.edit = null;
                drawSettings();
            })));
            b.append(box);
            return;
        }
        b.append(B('+ Добавить персонажа', () => editProfile({ name: '', aliases: [], role: 'npc', color: cfg.accent, avatar: '', pin: false })));
        for (const p of lastBuild.known.values()) {
            const box = E('div', 'sg-box'), name = E('div', 'sg-grow');
            name.append(E('strong', '', p.name), note(roleNames[p.role] + (p.auto ? ' · обнаружен автоматически' : ' · сохранён') + (p.pin ? ' · закреплён' : '')));
            box.append(row(avatar(p), name, B('Изменить', () => editProfile(p)), B('×', () => {
                if (!host.confirm('Убрать профиль «' + p.name + '»? История сообщений останется.'))
                    return;
                cfg.profiles = cfg.profiles.filter(x => x.id !== p.id);
                cfg.ignored.push(...[p.name, ...p.aliases].map(C.norm));
                save();
                syncHistory(ctx());
                drawSettings();
            }, 'Убрать профиль')));
            b.append(box);
        }
        if (cfg.ignored.length)
            b.append(B('Сбросить список скрытых имён', () => {
                cfg.ignored = [];
                save();
                drawSettings();
            }));
    }

    function metricsSettings(b) {
        b.append(note('Формат: [Р] Имя:affinity:+1; Имя:trust:=25. Число без знака или с = — абсолютное значение. +/− — изменение. Показатели пересчитываются по истории.'));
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
        b.append(note('Classic и Little Hearts Club поддерживаются автоматически. Можно задать другие маркеры. Для нового формата скопируйте инструкцию в Character Note / лорбук. Старую инструкцию инфоблока отключите, чтобы не было двух.'));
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
        b.append(note('По умолчанию модель получает историю согласно настройкам SillyTavern. Параметр ниже сокращает исходящий запрос Chat Completion и может убрать детали старых сцен. Включайте только один способ очистки.'), check('Удалять старые инфоблоки из исходящего промпта', cfg.clean, v => change('clean', v)), select('Сохранять последние блоки', String(cfg.keep), [0, 1, 2, 3, 4, 5, 10].map(n => [String(n), String(n)]), v => change('keep', Number(v))), note('Последняя проверка: ' + lastClean));
    }

    function download(name, data) {
        const blob = new host.Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), url = host.URL.createObjectURL(blob), a = E('a');
        a.href = url;
        a.download = name;
        doc.body.append(a);
        a.click();
        a.remove();
        host.setTimeout(() => host.URL.revokeObjectURL(url), 2000);
    }

    function dataSettings(b) {
        b.append(note('Настройки привязаны к чату или карточке, но хранятся в localStorage этого браузера. Для другого устройства экспортируйте профиль.'), select('Область профиля', cfg.scope, [['chat', 'Только текущий чат'], ['card', 'Все чаты этой карточки']], v => {
            if (v === cfg.scope)
                return;
            const dest = 'profile:' + (v === 'card' ? cardKey : chatKey);
            const existing = get(dest);
            if (existing) {
                if (!host.confirm('Загрузить уже существующий профиль выбранной области?')) {
                    drawSettings();
                    return;
                }
                try {
                    cfg = C.validate(JSON.parse(existing));
                }
                catch { }
            }
            cfg.scope = v;
            storageKey = dest;
            put(scopeKey, v);
            if (v === 'card')
                put('default-scope:' + cardKey, 'card');
            save();
            drawSettings();
        }), B('Экспорт с аватарками', () => download('Story_Glass_Profile.json', { format: 'storyglass-profile', version: 1, profile: cfg })), B('Экспорт без аватарок', () => download('Story_Glass_Profile.json', { format: 'storyglass-profile', version: 1, profile: { ...cfg, profiles: cfg.profiles.map(p => ({ ...p, avatar: '' })) } })));
        const f = E('input');
        f.type = 'file';
        f.accept = '.json,application/json';
        f.addEventListener('change', async () => {
            try {
                const file = f.files?.[0];
                if (!file)
                    return;
                const openedSettings = settings, openedChat = chatKey, openedStorage = storageKey;
                if (file.size > 8 * 1024 * 1024)
                    throw Error('Файл больше 8 МБ');
                const obj = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
                if (settings !== openedSettings || keyFor(ctx()).chat !== openedChat || storageKey !== openedStorage)
                    return;
                if (obj.format !== 'storyglass-profile' || obj.version !== 1 || !obj.profile || typeof obj.profile !== 'object' || Array.isArray(obj.profile))
                    throw Error('Это не профиль Story Glass');
                if (!host.confirm('Заменить настройки текущего профиля?'))
                    return;
                cfg = C.validate({ ...obj.profile, scope: cfg.scope });
                save();
                drawSettings();
            }
            catch (e) {
                status = 'Импорт: ' + e.message;
                drawSettings();
            }
        });
        b.append(E('label', '', 'Импорт профиля'), f, B('Сбросить текущий профиль', () => {
            if (!host.confirm('Сбросить настройки? История сообщений останется.'))
                return;
            cfg = C.validate({ ...C.defaults(), scope: cfg.scope });
            save();
            drawSettings();
        }));
    }

    function cleanPrompt(data) {
        const c = ctx();
        if (!c || !generation || keyFor(c).chat !== generation.chat)
            return;
        const chatTypes = ['normal', 'continue', 'swipe', 'regenerate', 'append'];
        if (!chatTypes.includes(generation.type) || !chatTypes.includes(data?.type ?? generation.type))
            return;
        try {
            load(c);
            if (!cfg.enabled || !cfg.clean)
                return;
            if (!Array.isArray(data?.messages)) {
                lastClean = 'Нет массива messages — очистка пропущена.';
                return;
            }
            const result = C.cleanMessages(data.messages, cfg);
            if (result.removed)
                data.messages = result.messages;
            lastClean = 'Исключено ' + result.removed + ' блоков, лимит ' + cfg.keep + '.';
        }
        catch (error) {
            lastClean = 'Ошибка: ' + error.message;
            console.warn('[Story Glass cleaner]', error);
        }
    }

    function on(c, name, fn) {
        const event = (c?.eventTypes ?? c?.event_types)?.[name];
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

    function chatChanged() {
        generation = null;
        orderChanged();
    }

    function endGeneration() {
        generation = null;
        schedule();
    }

    function esc(event) {
        if (event.key === 'Escape')
            closeSettings();
    }

    function cleanup() {
        if (stopped)
            return;
        stopped = true;
        if (frame !== null)
            host.cancelAnimationFrame(frame);
        observer?.disconnect();
        for (const [source, event, fn] of subs) {
            if (typeof source.removeListener === 'function')
                source.removeListener(event, fn);
            else
                source.off?.(event, fn);
        }
        clear();
        closeSettings();
        launcher?.remove();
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
        on(c, 'MESSAGE_DELETED', orderChanged);
        on(c, 'CHARACTER_FIRST_MESSAGE_SELECTED', () => messageChanged(0));
        for (const name of ['APP_READY', 'MORE_MESSAGES_LOADED', 'PERSONA_CHANGED', 'CHARACTER_EDITED']) {
            on(c, name, schedule);
        }
        on(c, 'CHAT_CHANGED', chatChanged);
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

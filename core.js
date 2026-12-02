import { SGFiles } from './files.js';
import { SGGroups } from './groups.js';
import { SGLibrary } from './library.js';
import { fullPrompt } from './prompt.js';
import { uniqueTransliterated } from './names.js';
import { eventLine, advanceTimeline } from './relationships.js';
import { stateKinds, stateLine, extraInstructions } from './modules.js';
import { eventSnapshot } from './events.js';
import { readWorldMeta, anchorCounts, timelineInstruction } from './story-meta.js';
import { recoveryBlocks, chooseBlockSources, instructionMarker } from './reliability.js';
import { storyDay } from './relationships.js';

const SGCore = (() => {
    const themes = ['dark', 'higanbana', 'otome', 'minimal'];
    const modules = {
        date: 'Дата', time: 'Время', weather: 'Погода', place: 'Место', mood: 'Эмоции', clothes: 'Одежда', pose: 'Позы', stats: 'Показатели', thoughts: 'Мысли NPC', events: 'События', chat: 'Сообщения', inventory: 'Инвентарь', money: 'Деньги', health: 'Здоровье', graph: 'График показателей'
    };
    const sections = { world: 'В', people: 'С', stats: 'Р', thoughts: 'О', events: 'И', chat: 'М', inventory: 'ИНВ', money: 'Д', health: 'З' };
    const aliases = {
        world: ['В', 'W', 'WORLD'], people: ['С', 'C', 'CHARACTERS', 'SCENE'], stats: ['Р', 'R', 'STATS'], thoughts: ['О', 'O', 'THOUGHTS'], events: ['И', 'I', 'EVENTS'], chat: ['М', 'M', 'CHAT'], inventory: ['ИНВ', 'INV', 'INVENTORY'], money: ['Д', 'MONEY'], health: ['З', 'HEALTH'], relationshipEvents: ['REL']
    };
    const norm = s => String(s ?? '').trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
    const cleanName = s => String(s ?? '').replace(/^[\s♂♀️]+/u, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    const str = (v, n = 200) => String(v ?? '').slice(0, n);
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const color = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#bd9daa';
    const defaults = () => ({
        scoreSource: 'auto', relationshipTimeline: true, compactScene: true,
        panelPosition: 'bottom', promptLanguage: 'ru', autoPrompt: true, promptFormat: 'full',
        enabled: true, title: 'Story Glass', theme: 'dark', mode: 'auto', scope: 'chat', avatarSize: 44, opacity: 88, blur: 14, blurEnabled: false, renderDepth: 5, radius: 14, accent: '#d5b5c5', compact: true, hideScores: false, hideRaw: true, autoDetect: true, clean: false, keep: 2, tag: 'infoblock', sections: { ...sections }, modules: Object.fromEntries(Object.keys(modules).map(k => [k, ['date', 'time', 'weather', 'place', 'mood', 'clothes', 'pose', 'stats', 'events', 'chat'].includes(k)])), profiles: [], groups: [], layout: 'standard', ignored: [], metrics: [{ id: 'affinity', name: 'Симпатия', min: -100, max: 100, initial: 0, style: 'hearts', color: '#d5a0ad' }]
    });

    function validate(raw = {}) {
        if (!raw || typeof raw !== 'object')
            raw = {};
        const d = defaults();
        const out = { ...d };
        for (const k of ['enabled', 'compact', 'blurEnabled', 'hideScores', 'hideRaw', 'autoDetect', 'clean', 'autoPrompt', 'relationshipTimeline', 'compactScene'])
            if (typeof raw[k] === 'boolean')
                out[k] = raw[k];
        out.scoreSource = ['auto','love','local'].includes(raw.scoreSource) ? raw.scoreSource : 'auto';
        out.promptLanguage = raw.promptLanguage === 'en' ? 'en' : 'ru';
        out.promptFormat = raw.promptFormat === 'modules' ? 'modules' : 'full';
        out.title = str(raw.title || d.title, 80);
        out.theme = themes.includes(raw.theme) ? raw.theme : d.theme;
        out.mode = ['auto', 'solo', 'multi'].includes(raw.mode) ? raw.mode : 'auto';
        out.scope = raw.scope === 'card' ? 'card' : 'chat';
        out.layout = raw.layout === 'little-hearts' ? 'little-hearts' : 'standard';
        out.panelPosition = raw.panelPosition === 'top' ? 'top' : d.panelPosition;
        for (const [k, min, max] of [['avatarSize', 30, 72], ['opacity', 35, 100], ['blur', 0, 30], ['radius', 0, 28], ['renderDepth', 0, 100]])
            if (raw[k] !== undefined && Number.isFinite(+raw[k]))
                out[k] = clamp(Math.round(+raw[k]), min, max);
        out.accent = color(raw.accent || d.accent);
        out.tag = /^[a-z][a-z0-9_-]{0,30}$/i.test(raw.tag || '') ? raw.tag : d.tag;
        for (const k of Object.keys(sections))
            if (/^[\p{L}\p{N}_-]{1,24}$/u.test(raw.sections?.[k] || ''))
                out.sections[k] = raw.sections[k];
        for (const k of Object.keys(modules))
            if (typeof raw.modules?.[k] === 'boolean')
                out.modules[k] = raw.modules[k];
        const seen = new Set();
        for (const p of Array.isArray(raw.profiles) ? raw.profiles.slice(0, 200) : []) {
            if (!p || !str(p.name).trim())
                continue;
            const id = str(p.id || norm(p.name), 100);
            if (seen.has(id))
                continue;
            seen.add(id);
            out.profiles.push({
                id, name: str(p.name, 100).trim(), aliases: (Array.isArray(p.aliases) ? p.aliases : []).map(x => str(x, 100)).filter(Boolean).slice(0, 30), role: ['main', 'player', 'npc', 'child'].includes(p.role) ? p.role : 'npc', color: color(p.color), avatar: typeof p.avatar === 'string' && /^data:image\/(webp|png|jpeg);base64,[a-z0-9+/=]+$/i.test(p.avatar) && p.avatar.length < 400000 ? p.avatar : '', pin: !!p.pin,
                avatarFile: SGFiles.reference(p.avatarFile),
                display: Object.hasOwn(SGGroups.displays, p.display) ? p.display : p.pin || p.role === 'main' ? 'main' : 'scene',
                groupId: str(p.groupId, 100), order: SGGroups.order(p.order),
                libraryId: SGLibrary.safeId(p.libraryId),
                avatarBinding: SGLibrary.binding(p.avatarBinding)
            });
        }
        if (out.layout === 'little-hearts' && !Array.isArray(raw.groups)) {
            const legacy = SGGroups.legacy(out.profiles, norm);
            return validate({ ...raw, ...legacy, layout: out.layout });
        }
        out.groups = SGGroups.validate(raw.groups, out.profiles);
        out.ignored = (Array.isArray(raw.ignored) ? raw.ignored : []).map(norm).slice(0, 300);
        if (Array.isArray(raw.metrics)) {
            out.metrics = [];
            const used = new Set();
            for (const m of raw.metrics.slice(0, 20)) {
                if (!m || !/^[a-z][a-z0-9_-]{0,31}$/i.test(m.id || '') || used.has(norm(m.id)))
                    continue;
                used.add(norm(m.id));
                let min = Number(m.min), max = Number(m.max), initial = Number(m.initial);
                if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max)
                    continue;
                min = clamp(min, -1000000, 999999);
                max = clamp(max, min + 1, 1000000);
                out.metrics.push({
                    id: norm(m.id), name: str(m.name || m.id, 60), min, max, initial: clamp(Number.isFinite(initial) ? initial : 0, min, max), style: ['bar', 'hearts', 'number'].includes(m.style) ? m.style : 'bar', color: color(m.color)
                });
            }
        }
        return out;
    }

    function blockRegex(tag = 'infoblock') {
        const t = /^[a-z][a-z0-9_-]{0,30}$/i.test(tag) ? tag : 'infoblock';
        return new RegExp('<' + t + '(?=[\\s/>])[^>]*>([\\s\\S]*?)<\\/' + t + '\\s*>', 'gi');
    }

    function sectionId(label, cfg) {
        const n = norm(label);
        return Object.keys(sections).find(k => norm(cfg.sections[k]) === n) || Object.keys(aliases).find(k => aliases[k].some(x => norm(x) === n));
    }

    function stripLabel(s) {
        return s.replace(/^\s*(?:состояние|эмоции|одежда|поза|где|место|mood|state|clothing|outfit|pose|location)\s*:\s*/i, '');
    }

    function parsePerson(line) {
        const f = line.split('|').map(x => x.trim());
        if (f.length < 4 || !f[0])
            return null;
        const original = f.shift(), name = cleanName(original), mood = stripLabel(f.shift()), pose = stripLabel(f.pop()), clothes = stripLabel(f.join(' | '));
        return name ? { name, original, mood, clothes, pose } : null;
    }

    function extraBlocks(message) {
        return typeof message?.extra?.extblocks === 'string' ? message.extra.extblocks : '';
    }

    function parse(raw, cfg = defaults(), extra = '', repair = '') {
        const pattern = blockRegex(cfg.tag);
        const collect = value => {
            const seen=new Set(), blocks=[];
            for(const block of String(value??'').matchAll(pattern)) {
                const key=block[1].replace(/\s+/g,' ').trim();
                if(!seen.has(key)){seen.add(key);blocks.push(block);}
            }
            return blocks;
        };
        const inline=collect(raw), external=collect(extra), recovered=collect(repair);
        const primary=chooseBlockSources([parseSourceGroup(inline,cfg),parseSourceGroup(external,cfg),parseSourceGroup(recovered,cfg)]);
        if(!primary)return null;
        return {...primary,inline:inline.length,external:external.length,rawBlocks:[...new Set([...inline,...external,...recovered].map(x=>x[0]))]};
    }

    function parseSourceGroup(blocks,cfg) {
        const parsed=blocks.map(block=>parseSource([block],cfg)).filter(Boolean);
        if(!parsed.length)return null;
        const chosen=chooseBlockSources(parsed);
        const scenes=[], keys=new Set();
        for(const source of parsed)for(const scene of source.scenes){
            const key=norm(scene.world)+'|'+scene.people.map(p=>norm(p.name)).sort().join(';');
            if(keys.has(key))continue;
            keys.add(key); scenes.push(scene);
        }
        if(scenes.length&&chosen.scenes.length) {
            const complete=scenes.filter(scene=>scene.world&&scene.people.length);
            chosen.scenes=complete.length?complete:scenes;
        }
        return chosen;
    }

    function parseSource(blocks,cfg) {
        if(!blocks.length)return null;
        const result = { scenes: [], updates: [], thoughts: [], events: [], chat: [], inventory: [], money: [], health: [], relationshipEvents: [], worldMeta: [], unknown: [] };
        let section = '', scene = null;
        const newScene = () => {
            scene = { world: '', extra: [], people: [] };
            result.scenes.push(scene);
        };
        for (const block of blocks) {
            section = '';
            scene = null;
            for (const rawline of block[1].split(/\r?\n/)) {
                let line = rawline.trim();
                if (!line)
                    continue;
                const m = line.match(/^\[([\p{L}\p{N}_-]+)\]\s*(.*)$/u);
                if (m) {
                    section = sectionId(m[1], cfg) || 'unknown';
                    if (section === 'world')
                        newScene();
                    line = m[2].trim();
                    if (!line)
                        continue;
                }
                if (section === 'world') {
                    if (!scene)
                        newScene();
                    if (!scene.world)
                        scene.world = line;
                    else {
                        const meta=readWorldMeta(line,scene.world);
                        if(meta)result.worldMeta.push(meta);
                        else scene.extra.push(line);
                    }
                }
                else if (section === 'people') {
                    if (!scene)
                        newScene();
                    const p = parsePerson(line);
                    if (p)
                        scene.people.push(p);
                    else
                        result.unknown.push(line);
                }
                else if (section === 'stats') {
                    for (const piece of line.split(';')) {
                        const mt = piece.trim().match(/^(.+?)\s*:\s*(?:(\w[\w-]*)\s*:\s*)?(=?[+\-−]?\s*\d+(?:\.\d+)?)\s*$/u);
                        if (mt) {
                            const val = mt[3].replace(/\s/g, '').replace('−', '-');
                            result.updates.push({ name: mt[1].trim(), metric: mt[2] || '', value: Number(val.replace(/^=/, '')), absolute: !/^[-+]/.test(val) });
                        }
                        else if (piece.trim())
                            result.unknown.push(piece.trim());
                    }
                }
                else if (Array.isArray(result[section]))
                    result[section].push(line);
                else
                    result.unknown.push(line);
            }
        }
        if (!result.scenes.length && !result.updates.length && !Object.keys(result).some(k => k !== 'unknown' && result[k].length)) return null;
        return { ...result, rawBlocks: blocks.map(block => block[0]) };
    }

    function worldParts(world) {
        const a = String(world || '').split('|').map(x => x.trim());
        const pick = (label) => a.find(x => label.test(x));
        return {
            date: (pick(/^(дата|date)\s*:/i) || a[0] || '').replace(/^(дата|date)\s*:\s*/i, ''), time: (pick(/^(время|time)\s*:/i) || a[1] || '').replace(/^(время|time)\s*:\s*/i, ''), weather: (pick(/^(погода|weather)\s*:/i) || a[2] || '').replace(/^(погода|weather)\s*:\s*/i, ''), place: (pick(/^(место|location|place)\s*:/i) || a.slice(3).join(' | ') || '').replace(/^(место|location|place)\s*:\s*/i, '')
        };
    }

    function upperBound(timeline, index) {
        let low = 0;
        let high = timeline.length;
        while (low < high) {
            const middle = Math.floor((low + high) / 2);
            if (timeline[middle].i <= index)
                low = middle + 1;
            else
                high = middle;
        }
        return low;
    }

    function createHistory(cfg, read, seeds) {
        const known = new Map();
        const names = new Map();
        const ambiguous = new Set();
        const featured = new Set();
        const ignored = new Set(cfg.ignored);
        const metrics = new Map();
        const appearances = new Map();
        const scores = new Map();
        const relationships = new Map();
        const moduleState = new Map(stateKinds.map(k=>[k,new Map()]));
        const history = [];
        const entries = [];
        const records = new Map();
        const posts = [];
        const inlineMessages = new Map();
        let externalBlocks = 0;
        for (const metric of cfg.metrics) {
            for (const name of [metric.id, metric.name]) {
                if (!metrics.has(norm(name)))
                    metrics.set(norm(name), metric);
            }
        }

        function register(profile, entry) {
            known.set(profile.id, profile);
            if (SGGroups.display(profile) === 'main') featured.add(profile.id);
            if (entry) {
                entry.profiles.push(profile.id);
            }
            for (const name of [profile.id, profile.name, ...profile.aliases]) {
                const key = norm(name);
                if (names.has(key)) {
                    if (!entry && names.get(key) !== profile.id) ambiguous.add(key);
                    continue;
                }
                names.set(key, profile.id);
                entry?.names.push(key);
            }
            return profile.id;
        }
        for (const profile of cfg.profiles)
            register(profile);
        const transliterated = name => uniqueTransliterated(name, Array.from(names).filter(([label, id]) => !ambiguous.has(label) && !known.get(id)?.autoDiscovered));
        for (const profile of seeds) {
            const key = norm(profile.name);
            const id = names.get(key) ?? transliterated(key);
            if (ambiguous.has(key)) continue;
            if (id) {
                const saved = known.get(id);
                if (profile.fallback && !saved.avatar && !saved.avatarFile)
                    known.set(id, { ...saved, fallback: profile.fallback });
            }
            else if (!ignored.has(key)) {
                register(profile);
            }
        }

        function resolve(name, entry) {
            const key = norm(cleanName(name));
            if (!key || ignored.has(key) || ambiguous.has(key))
                return null;
            if (names.has(key))
                return names.get(key);
            const equivalent = transliterated(key);
            if (equivalent) return equivalent;
            if (!cfg.autoDetect)
                return null;
            return register({
                id: 'auto:' + key, name: cleanName(name), aliases: [],
                role: 'npc', color: cfg.accent, avatar: '', pin: false, auto: true, autoDiscovered: true,
            }, entry);
        }

        function push(timelines, key, i, value, keys) {
            if (!timelines.has(key))
                timelines.set(key, []);
            timelines.get(key).push({ i, value });
            keys.push(key);
        }

        function at(timelines, i) {
            function get(key) {
                const timeline = timelines.get(key);
                return timeline?.[upperBound(timeline, i) - 1]?.value;
            }
            return { get, has: key => get(key) !== undefined };
        }

        function append(message) {
            const i = entries.length;
            const raw = message?.mes;
            const role = Number(Boolean(message?.is_user)) + 2 * Number(Boolean(message?.is_system));
            const extra = extraBlocks(message);
            const entry = { message, raw, role, extra, repair: recoveryBlocks(message) };
            entries.push(entry);
            if (message && !(role & 2)) posts.push(i);
            const parsed = message && !(role & 2) && (!role || extra) ? read(message) : null;
            if (!parsed) return;
            if (!role && parsed.inline && typeof raw === 'string') {
                entry.inline = raw.trim();
                inlineMessages.set(entry.inline, (inlineMessages.get(entry.inline) ?? 0) + 1);
            }
            entry.external = parsed.external;
            externalBlocks += entry.external;
            Object.assign(entry, { profiles: [], names: [], appearances: [], scores: [], relationships: [], moduleKeys: Object.fromEntries(stateKinds.map(k=>[k,[]])), historyStart: history.length });
            const scenes = parsed.scenes.map(scene => ({
                ...scene,
                people: scene.people.map(person => ({ ...person, id: resolve(person.name, entry) })),
            }));
            for (const scene of scenes) {
                for (const person of scene.people) {
                    if (person.id)
                        push(appearances, person.id, i, { ...person, world: scene.world }, entry.appearances);
                }
            }
            // First dated co-presence is a lower bound, not a fictional first meeting.
            for(const scene of scenes) {
                if(!scene.people.some(p=>known.get(p.id)?.role==='player'))continue;
                const date=worldParts(scene.world).date.match(/^\d{2}\.\d{2}\.\d{4}/)?.[0];
                if(storyDay(date)===null)continue;
                for(const person of scene.people) {
                    const prof=known.get(person.id);
                    if(!prof || prof.role==='child'||prof.role==='player'||!(prof.role==='main'||prof.pin||SGGroups.display(prof)==='main'))continue;
                    const previous=relationships.get(person.id)?.at(-1)?.value??{};
                    if(!previous.met&&!previous.observedSince)push(relationships,person.id,i,{...previous,observedSince:date},entry.relationships);
                }
            }
            for (const line of parsed.relationshipEvents ?? []) {
                const event = eventLine(line);
                if (!event) continue;
                const id = resolve(event.name, entry), person = known.get(id);
                if (!id || !person || person.role === 'player' || person.role === 'child') continue;
                const previous = relationships.get(id)?.at(-1)?.value ?? {};
                push(relationships, id, i, advanceTimeline(previous,event), entry.relationships);
            }
            // The model supplies initial durations using the card/backstory, then snapshots.
            for(const meta of parsed.worldMeta??[]){
                const date=worldParts(meta.world).date;
                const scene=scenes.find(s=>s.world===meta.world)??scenes.at(-1);
                const candidates=(scene?.people??[]).map(p=>known.get(p.id)).filter(p=>p&&p.role!=='player'&&p.role!=='child'&&(p.role==='main'||p.pin||SGGroups.display(p)==='main'));
                const main=[...known.values()].filter(p=>p.role==='main'||p.pin&&p.role!=='player'&&p.role!=='child');
                const unique=[...new Set(candidates.map(p=>p.id))];
                const id=meta.name?resolve(meta.name,entry):unique.length===1?unique[0]:main.length===1?main[0].id:null;
                const person=known.get(id);
                if(person&&person.role!=='player'&&person.role!=='child'&&Object.keys(meta.counters).length){
                    const previous=relationships.get(id)?.at(-1)?.value??{};
                    push(relationships,id,i,anchorCounts(previous,meta.counters,date),entry.relationships);
                }
                if(meta.event)history.push({kind:'turningPoint',text:meta.event.title,event:{...meta.event,date},i});
            }
            for (const update of parsed.updates) {
                const id = resolve(update.name, entry);
                const metric = update.metric ? metrics.get(norm(update.metric)) : cfg.metrics[0];
                if (!id || !metric || !Number.isFinite(update.value))
                    continue;
                const key = id + '\u0000' + metric.id;
                const previous = scores.get(key)?.at(-1)?.value ?? metric.initial;
                const score = clamp(update.absolute ? update.value : previous + update.value, metric.min, metric.max);
                push(scores, key, i, score, entry.scores);
            }
            for (const kind of stateKinds) {
                for (const line of parsed[kind] ?? []) {
                    const state = stateLine(line);
                    if (!state) continue;
                    const id = resolve(state.owner, entry);
                    const key = id || norm(state.owner);
                    if (!key) continue;
                    push(moduleState.get(kind),key,i,{owner:known.get(id)?.name || state.owner,value:state.value},entry.moduleKeys[kind]);
                }
            }
            for (const kind of ['events', 'chat', 'inventory', 'money', 'health']) {
                for (const text of parsed[kind]) {
                    if (kind === 'events' || !history.slice(-5).some(item => item.kind === kind && item.text === text)) {
                        history.push({ kind, text, i });
                    }
                }
            }
            records.set(i, {
                ...parsed, scenes, last: at(appearances, i), scores: at(scores, i), relationships: at(relationships,i),
                series: {
                    get(key) {
                        const timeline = scores.get(key);
                        if (!timeline)
                            return undefined;
                        const end = upperBound(timeline, i);
                        return timeline.slice(Math.max(0, end - 80), end).map(point => point.value);
                    },
                },
                moduleState(kind) {
                    const map=moduleState.get(kind);
                    if(!map)return [];
                    const rows=[];
                    for(const timeline of map.values()){
                        const atIndex=upperBound(timeline,i)-1;
                        if(atIndex>=0)rows.push({...timeline[atIndex].value,i:timeline[atIndex].i});
                    }
                    return rows;
                },
                get turningPoint() {
                    const end=upperBound(history,i);
                    for(let k=end-1;k>=0;k--)if(history[k].kind==='turningPoint')return history[k].event;
                    return null;
                },
                eventSnapshot() {
                    return eventSnapshot(history.slice(0,upperBound(history,i)));
                },
                get history() {
                    const end = upperBound(history, i);
                    return history.slice(Math.max(0, end - 80), end);
                },
            });
        }

        function truncate(length) {
            while (entries.length > length) {
                const entry = entries.pop();
                if (posts.at(-1) === entries.length) posts.pop();
                if (!entry.profiles) continue;
                externalBlocks -= entry.external;
                if (entry.inline) {
                    const count = inlineMessages.get(entry.inline);
                    if (count === 1) inlineMessages.delete(entry.inline);
                    else inlineMessages.set(entry.inline, count - 1);
                }
                records.delete(entries.length);
                history.length = entry.historyStart;
                for (const id of entry.profiles) {
                    known.delete(id);
                    featured.delete(id);
                }
                for (const key of entry.names)
                    names.delete(key);
                for (const [timelines, keys] of [[appearances, entry.appearances], [scores, entry.scores], [relationships, entry.relationships], ...stateKinds.map(k=>[moduleState.get(k),entry.moduleKeys[k]])]) {
                    for (const key of keys) {
                        const timeline = timelines.get(key);
                        timeline.pop();
                        if (!timeline.length)
                            timelines.delete(key);
                    }
                }
            }
        }

        function matches(i, message) {
            const before = entries[i];
            return before?.message === message && before?.raw === message?.mes && before?.extra === extraBlocks(message) && before?.repair === recoveryBlocks(message)
                && before?.role === Number(Boolean(message?.is_user)) + 2 * Number(Boolean(message?.is_system));
        }

        function sync(chat, touched, checkOrder, shouldYield = () => false) {
            let start = Math.min(entries.length, chat.length);
            let checked = 0;
            if (checkOrder) {
                let i = 0;
                while (i < start) {
                    checked++;
                    if (!matches(i, chat[i])) break;
                    i++;
                }
                start = i;
            } else {
                for (const i of touched) {
                    if (i < 0 || i >= start) continue;
                    checked++;
                    if (!matches(i, chat[i])) start = i;
                }
            }
            const rewound = entries.length - start;
            truncate(start);
            let end = start;
            while (end < chat.length) {
                append(chat[end++]);
                if (shouldYield(end - start)) break;
            }
            return { checked, rewound, processed: end - start, pending: end < chat.length };
        }

        return {
            known, records, sync, matches,
            latestRecord() { for(let i=posts.length-1;i>=0;i--) if(records.has(posts[i]))return records.get(posts[i]); return null; },
            castFor() {
                return SGGroups.sorted([...featured].map(id => known.get(id)));
            },
            get indexed() { return entries.length; },
            get externalBlocks() { return externalBlocks; },
            oldestPost(depth) { return depth ? (posts.at(-depth) ?? posts[0] ?? 0) : 0; },
            hasInlineMessage(text) { return inlineMessages.has(text.trim()); },
        };
    }

    function cleanMessages(messages, cfg, isInlineMessage) {
        if (!Array.isArray(messages)) return { messages, removed: 0, kept: 0 };

        // Skip code samples and malformed/nested tags. Match only standalone blocks.
        const tag = /^[a-z][a-z0-9_-]{0,30}$/i.test(cfg.tag) ? cfg.tag : 'infoblock';
        const tagTokens = new RegExp('</?' + tag + '(?=[\\s/>])', 'gi');
        const pattern = blockRegex(tag);
        let remaining = 2;
        let removed = 0;
        let kept = 0;
        let copy = messages;
        for (let i = messages.length - 1; i >= 0; i--) {
            const message = messages[i];
            const text = message?.content;
            if (!(message?.role === 'assistant' || message?.role === 2) || typeof text !== 'string'
                || !isInlineMessage(text) || /```|~~~|<!--/.test(text)) continue;
            const hits = [...text.matchAll(pattern)];
            if (!hits.length) continue;
            const safe = [...text.matchAll(tagTokens)].length === hits.length * 2
                && hits.every(hit => {
                    const end = hit.index + hit[0].length;
                    const before = text.slice(text.lastIndexOf('\n', hit.index - 1) + 1, hit.index);
                    const after = text.slice(end).split('\n', 1)[0];
                    const opening = hit[0].slice(0, hit[0].indexOf('>'));
                    return !before.trim() && !after.trim() && !opening.endsWith('/')
                        && [...hit[0].matchAll(tagTokens)].length === 2;
                });
            if (!safe) continue;
            const drop = Math.max(0, hits.length - remaining);
            remaining = Math.max(0, remaining - hits.length);
            let content = text;
            if (drop) {
                let index = 0;
                content = text.replace(pattern, match => index++ < drop ? '' : match);
            }
            if (!drop || !content.trim()) {
                kept += hits.length;
                continue;
            }
            if (copy === messages) copy = messages.slice();
            copy[i] = { ...message, content };
            kept += hits.length - drop;
            removed += drop;
        }
        return { messages: copy, removed, kept };
    }

    function prompt(cfg) {
        if (cfg.promptFormat !== 'modules') return fullPrompt(cfg);
        // Module mode retains its original sections; append optional milestone instructions below.
        const s = cfg.sections, m = cfg.modules, lines = [cfg.layout==='little-hearts'?'After each narrative reply append <'+cfg.tag+'>.':'Start each generated narrative reply with exactly one <'+cfg.tag+'>; plan the final visual state first, then write the block, close it and continue the story. For a continuation of an already started reply, append updated metadata only if needed.','Use '+(cfg.promptLanguage==='en'?'English':'Russian')+' content and the exact section markers. Keep proper names in original spelling; story language is unchanged. Anchor time to the latest established scene; no invented skips. Do not output interface markup.'];
        const w = [m.date ? 'DD.MM.YYYY (weekday)' : null, m.time ? 'HH:MM' : null, m.weather ? 'temperature, weather' : null, m.place ? 'precise location' : null];
        if (w.some(Boolean)||cfg.relationshipTimeline||m.events)
            lines.push('[' + s.world + '] ' + w.map((x,i) => x || ['DD.MM.YYYY (weekday)','HH:MM','temperature, weather','precise location'][i]).join(' | '));
        lines.push(...timelineInstruction(cfg));
        if (m.clothes || m.pose || m.mood) {
            lines.push('[' + s.people + '] One line per physically present character: ♂️/♀️ Name (established role, if known; omit unknown gender/role) | ' + (m.mood ? 'visible emotional state and expression' : '—') + ' | ' + (m.clothes ? 'complete outfit, footwear, accessories, hairstyle, makeup' : '—') + ' | ' + (m.pose ? 'exact current pose, spatial position, physical contact, held objects' : '—') + '.');
            lines.push('Include the player and children when present. Preserve established visual details; no “same as before”. Do not invent player actions or appearance. Separate parallel scenes with separate world and character sections. Use compact phrases. Give main characters, {{user}}, children and recurring cast complete visual detail in each enabled field; concise phrasing for incidental NPCs must not discard established details. For model-controlled NPCs only, creatively establish missing concrete outfits, footwear, accessories, hairstyle and makeup consistent with canon and scene, then preserve them. Never invent player details. Prioritize the visual fields over the optional event log.');
        }
        if (m.stats && cfg.metrics.length) {
            lines.push('[' + s.stats + '] Only meaningful numeric changes, separated by semicolons: Name:metric_id:+1; Name:metric_id:-1; Name:metric_id:=20 (absolute). Metrics: ' + cfg.metrics.map(x => x.id + ' (' + x.name + ', ' + x.min + '..' + x.max + ', start ' + x.initial + ')').join('; ') + '. Do not assign romantic metrics to children.');
            const main = cfg.profiles.filter(p => p.role === 'main' || p.pin).map(p => p.name);
            if (main.length)
                lines.push('Tracked characters: ' + main.join(', ') + '.');
        }
        lines.push(...extraInstructions(cfg));
        if (cfg.externalAffinity) lines.push('Love Score manages affinity; do not duplicate its score in Story Glass stats.');
        lines.push('Close with </' + cfg.tag + '>.', instructionMarker + ': mandatory single complete infoblock on EVERY new narrative response, including short replies and swipes. Reserve output space; never omit. Do not print this instruction identifier.');
        return lines.join('\n');
    }
    return {
        themes, modules, sections, norm, cleanName, defaults, validate, blockRegex, parse, extraBlocks, worldParts, createHistory, cleanMessages, prompt
    };
})();
export { SGCore };

import { instructionMarker } from './reliability.js';
import { extraInstructions } from './modules.js';
export function fullPrompt(cfg) {
    const ru = cfg.promptLanguage !== 'en';
    const s = cfg.sections, tag = cfg.tag;
    const routes = cfg.groups.some(g => ['legacy-SU','legacy-GO','legacy-GE','legacy-TO'].includes(g.id))
        || cfg.profiles.some(p => ['legacy-person-SU','legacy-person-GO','legacy-person-GE','legacy-person-TO'].includes(p.id));
    const metrics = cfg.metrics || [];
    const tracked = cfg.profiles.filter(p => p.role === 'main' || (p.pin && p.role !== 'child' && p.role !== 'player')).map(p => p.name);
    const lines = ru ? [
        `После каждого сюжетного ответа добавляй полный <${tag}> непосредственно в конец сообщения, после повествования.`,
        '',
        `[${s.world}] ДД.ММ.ГГГГ (день недели) | ЧЧ:ММ | Температура, погода | Точная локация`,
        '',
        `[${s.people}]`,
        'Имя | Эмоциональное состояние, выражение лица | Полный наряд, обувь, аксессуары, причёска, макияж | Текущая поза тела, положение в пространстве, физический контакт, предметы в руках',
        '',
        'Включай ВСЕХ физически присутствующих персонажей, включая {{user}}, детей и значимых NPC. Описывай детей с той же полнотой визуальных деталей, что и взрослых.',
        `В [${s.people}] используй компактные описательные фразы, а не художественную прозу. Сохраняй каждую установленную визуальную деталь, исключая лишние слова.`,
        'Сохраняй установленные цвета одежды, ткани, узоры, слои, аксессуары, обувь, причёску и макияж. Не сокращай установленные описания нарядов. Отслеживай снятые вещи, пятна, мокрую ткань, складки, повреждения одежды и другие видимые изменения.',
        'Описывай точные позы, ориентацию тела, расстояние, жесты, положение конечностей и физические взаимодействия. Фиксируй итоговое визуальное состояние сцены.',
        `Включай только присутствующих персонажей. Для параллельных сцен используй отдельные [${s.world}] и [${s.people}] для каждой локации. Не смешивай персонажей разных сцен.`,
        'Не выдумывай неустановленную одежду, чувства или действия {{user}}. Для неизвестных деталей игрока пиши «не указано». Для управляемых моделью NPC, включая эпизодических, творчески выбирай конкретные недостающие визуальные детали, если они не противоречат канону, эпохе, погоде, характеру и месту. Для каждого присутствующего NPC обязательно укажи конкретную одежду, обувь, аксессуары (или их отсутствие), причёску и макияж (или его отсутствие), даже если в повествовании они ещё не описаны. Сохраняй эти детали в следующих ответах; не переодевай персонажа без сюжетной причины. Если внешний вид скрыт или действительно недоступен наблюдению, укажи это. Не применяй творческое дополнение к игроку.',
        'Сохраняй точное установленное написание имён персонажей, включая исходный алфавит; не переводи и не транслитерируй имена.',
        'Главных персонажей, {{user}}, детей и постоянных участников описывай особенно полно: не пропускай ни одного установленного визуального элемента. Для эпизодических NPC используй более короткие фразы, но сохраняй все установленные детали и четыре поля формата. Не сокращай главный состав ради длины блока.',
    ] : [
        `Append a complete <${tag}> after every narrative response, at the end of the message, after the narrative.`,
        '',
        `[${s.world}] DD.MM.YYYY (weekday) | HH:MM | Temperature, weather | Precise location`,
        '',
        `[${s.people}]`,
        'Name | Emotional state, facial expression | Complete outfit, footwear, accessories, hairstyle, makeup | Current body pose, spatial position, physical contact, held objects',
        '',
        'Include EVERY physically present character, including {{user}}, children and relevant NPCs. Children require the same visual detail as adults.',
        `Use compact descriptive phrases rather than literary prose in [${s.people}]. Preserve every established visual detail while minimizing filler words.`,
        'Preserve established clothing colors, fabrics, patterns, layers, accessories, footwear, hairstyle and makeup. Never shorten established outfit descriptions. Track removed garments, stains, wet fabric, wrinkles, damaged clothing and other visible changes.',
        'Describe exact poses, orientation, proximity, gestures, limb placement and physical interactions. Record the final visual state of the scene.',
        `Include only present characters. For parallel scenes, use separate [${s.world}] and [${s.people}] sections for each location. Never mix characters from different scenes.`,
        'Do not invent unestablished clothing, feelings or actions for {{user}}. Use "not specified" for unknown player details. For model-controlled NPCs, including incidental ones, creatively establish concrete missing visual details consistent with canon, era, weather, personality and location. Every present NPC needs concrete clothing, footwear, accessories (or their absence), hairstyle and makeup (or its absence), even if not previously described in the narrative. Preserve these details in later replies; never change outfits without a story reason. Explicitly mark genuinely concealed or unobservable details. Never apply creative completion to the player.',
        'Keep character names in their exact established spelling and original alphabet; do not translate or transliterate names.',
        'Give main characters, {{user}}, children and recurring cast especially complete visual descriptions without losing any established detail. Use more concise phrasing for incidental NPCs, while retaining every established visual detail and all four fields. Never shorten the main cast to save space.',
    ];
    if (cfg.modules.stats && metrics.length) {
        lines.push('', ru ? `[${s.stats}] Только изменившиеся показатели отношений взрослых персонажей.` : `[${s.stats}] Changed adult relationship scores only.`);
        if (routes && !cfg.externalAffinity) lines.push(ru ? 'Формат: SU:+1; GO:-2; GE:+1; TO:+2 (Сукуна, Сатору, Сугуру, Тодзи соответственно).' : 'Format: SU:+1; GO:-2; GE:+1; TO:+2 (Sukuna, Gojo, Geto, Toji respectively).');
        else {
            lines.push(ru ? 'Формат: Имя:metric_id:+1; Имя:metric_id:-2. Используй точное имя или установленный псевдоним.' : 'Format: Name:metric_id:+1; Name:metric_id:-2. Use the exact name or an established alias.');
            lines.push((ru ? 'Показатели: ' : 'Metrics: ') + metrics.map(m => `${m.id} (${m.name}, ${m.min}..${m.max})`).join('; '));
            if (tracked.length) lines.push((ru ? 'Отслеживаемые персонажи: ' : 'Tracked characters: ') + tracked.join(', '));
        }
        lines.push(ru ? 'Не включай неизменившиеся показатели и весь раздел, если ничего не изменилось. Не начисляй романтические баллы детям.' : 'Omit unchanged routes and the entire section if nothing changed. Never assign romantic scores to children.');
    }
    if (cfg.externalAffinity) lines.push(ru ? 'Симпатию считает Love Score. Не выводи её повторно в разделе показателей Story Glass.' : 'Love Score manages affinity. Do not duplicate its score in Story Glass stat updates.');
    if (cfg.relationshipTimeline) lines.push('', ru ? '[REL] Автоматически укажи новые подтверждённые этапы отношений с {{user}} и ранее установленные, но ещё не записанные этапы, включая известные даты из предыстории: Имя | met/together/engaged/married/breakup/unengaged/divorced | ДД.ММ.ГГГГ. met — первая встреча; together — взаимное начало отношений; engaged — помолвка; married — свадьба; breakup — расставание; unengaged — отмена помолвки; divorced — развод. Не выводи длительность, не определяй отношения по баллам, не выдумывай даты, пропусти при отсутствии изменений.' : '[REL] Automatically report newly confirmed milestones with {{user}} and previously established milestones not yet recorded, including known dates from earlier story context: Name | met/together/engaged/married/breakup/unengaged/divorced | DD.MM.YYYY. met = first meeting, together = mutually established relationship, engaged = engagement, married = wedding, breakup = separation, unengaged = cancelled engagement, divorced = divorce. Never infer romance from scores or invent dates. Omit when unchanged.');
    lines.push('', ...extraInstructions(cfg),
        '',
        ru ? `Всегда выводи полные [${s.world}] и [${s.people}] для внешней генерации изображений. Не используй частичные обновления нарядов, ссылки вроде «как раньше», статические описания внешности, историю отношений, вычисленные длительности или разметку интерфейса. В визуальных разделах не пиши внутренние мысли. Дополнительные секции выводи только если они включены.` : `Always output complete [${s.world}] and [${s.people}] for external image generation. Do not use partial outfit updates, references such as "same as before", static physical descriptions, relationship histories, calculated durations or interface markup. No internal thoughts in the visual sections. Output optional sections only when enabled.`,
        ru ? `Пиши содержимое инфоблока на русском. Закрывай блок тегом </${tag}>.` : `Write infoblock content in English. Close with </${tag}>.`);
    lines.push(ru ? instructionMarker + ': обязательный ОДИН полный инфоблок после КАЖДОГО сюжетного ответа, включая короткие ответы, продолжения и свайпы. Оставь место в лимите вывода. Приоритет — полные визуальные разделы, прежде всего одежда и позы всех присутствующих; сокращай или пропускай необязательный журнал событий, а не визуальные данные. Не выводи идентификатор инструкции.' : instructionMarker + ': exactly ONE complete infoblock is mandatory after EVERY narrative response, including short replies, continuations and swipes. Reserve output space. Prioritize complete visual sections, especially clothing and poses of all present characters; shorten or omit the optional event log instead of visual data. Do not print the instruction identifier.');
    return lines.join('\n');
}

export function injectPrompt(context, value) {
    if (typeof context?.setExtensionPrompt !== 'function') return false;
    context.setExtensionPrompt('story-glass-infoblock', value, 1, 0, false, 0);
    return true;
}

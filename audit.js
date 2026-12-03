import { instructionMarker, visualComplete } from './reliability.js';
export const auditVersion = '0.8.2';
const normalized=s=>String(s??'').replace(/\s+/g,' ').trim();
const contentOf=m=>typeof m?.content==='string'?m.content:Array.isArray(m?.content)?m.content.filter(p=>p?.type==='text').map(p=>p.text??'').join('\n'):'';
export function inspectPrompt(data,expected,player='') {
    const messages=Array.isArray(data?.messages)?data.messages:Array.isArray(data?.chat)?data.chat:null;
    const source=messages?messages.filter(m=>m.role!=='assistant'&&m.role!==2&&m.role!=='tool').map(contentOf).join('\n'):typeof data?.prompt==='string'?data.prompt:null;
    if(source===null)return {state:'unavailable',kind:'unknown'};
    const value=normalized(source);
    const variants=[expected,player?expected.replace(/\{\{user\}\}/gi,player):expected].map(normalized).filter(Boolean);
    const count=source.split(instructionMarker).length-1;
    return {state:variants.some(p=>value.includes(p))?'complete':count?'partial':'missing',kind:messages?'chat':'text',count,old:source.includes('SG_REQUIRED_INFOBLOCK_V2')};
}
export function ensurePrompt(data,expected,player='') {
    const before=inspectPrompt(data,expected,player);
    if(before.state!=='missing'||!expected)return {...before,added:false};
    const messages=Array.isArray(data?.messages)?data.messages:Array.isArray(data?.chat)?data.chat:null;
    if(messages){
        // Put it in an existing system instruction; don't insert an invalid final system turn.
        const system=messages.find(m=>m.role==='system'&&typeof m.content==='string');
        const user=messages.find(m=>m.role==='user'&&typeof m.content==='string');
        if(system)system.content+='\n\n'+expected;
        else if(user)user.content=expected+'\n\n'+user.content;
        else messages.unshift({role:'system',content:expected});
    }else if(typeof data?.prompt==='string'){
        // Keep the original text-completion assistant cue intact at the end.
        data.prompt=expected+'\n\n'+data.prompt;
    }else return {...before,added:false};
    return {...inspectPrompt(data,expected,player),added:true};
}
export function inspectReply(parsed,cfg,player='') {
    const meta=parsed?.worldMeta??[];
    const people=parsed?.scenes?.flatMap(s=>s.people??[])??[];
    const norm=s=>String(s??'').trim().toLowerCase();
    const npcs=people.filter(p=>norm(p.name)!==norm(player));
    const unknown=s=>!String(s??'').trim()||/^(?:—|-|не указано|неизвестно|unknown|not specified)$/i.test(String(s).trim());
    const counters=meta.filter(m=>Object.hasOwn(m.counters,'met')&&Object.hasOwn(m.counters,'together'));
    const fields=[
        {key:'visual',label:'Сцена и персонажи',enabled:true,ok:visualComplete(parsed)},
        {key:'clothes',label:'Одежда NPC',enabled:cfg.promptFormat!=='modules'||cfg.modules.clothes,ok:visualComplete(parsed)&&npcs.every(p=>!unknown(p.clothes))},
        {key:'timeline',label:'Знакомы / вместе',enabled:cfg.relationshipTimeline,ok:counters.length>0,detail:counters.length?counters.some(m=>m.counters.met.days===null||m.counters.together.days===null)?'есть — (неизвестно / нет отношений)':'числа получены':''},
        {key:'event',label:'Важное событие',enabled:cfg.modules.events,ok:meta.some(m=>m.eventSpecified||m.event),detail:meta.some(m=>m.event)?'событие получено':'— (нет установленного события)'},
        {key:'thoughts',label:'Мысли NPC',enabled:cfg.modules.thoughts,ok:visualComplete(parsed)&&(!npcs.length||Boolean(parsed?.thoughts?.length))},
    ];
    return {hasBlock:Boolean(parsed),fields,complete:fields.every(f=>!f.enabled||f.ok)};
}

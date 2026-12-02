import { uniqueTransliterated } from './names.js';
export const instructionMarker = 'SG_REQUIRED_INFOBLOCK_V2';
export function messageFingerprint(message) {
    const raw=String(message?.mes??'');
    let hash=2166136261;
    for(let i=0;i<raw.length;i++)hash=Math.imul(hash^raw.charCodeAt(i),16777619);
    return [message?.swipe_id??0,raw.length,(hash>>>0).toString(36)].join(':');
}
export function recoveryBlocks(message) {
    const record=message?.extra?.storyGlassRecovery;
    return record?.fingerprint===messageFingerprint(message)&&typeof record.block==='string'?record.block:'';
}
export function visualComplete(parsed) {
    return Boolean(parsed?.scenes?.length && parsed.scenes.every(s=>s.world?.split('|').length>=4 && s.people?.length));
}
const normName=v=>String(v??'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
const sameName=(a,b)=>Boolean(normName(a)&&normName(b)&&(normName(a)===normName(b)||uniqueTransliterated(normName(a),[[normName(b),'match']])==='match'));
const thoughtParts=line=>{
    const value=String(line??'').trim();
    const directed=/^(.+?)\s*⤳\s*([^:]+):\s*(.+)$/.exec(value);
    if(directed)return {owner:directed[1].trim(),recipient:directed[2].trim(),value:directed[3].trim()};
    const i=value.indexOf('|');
    return i>0?{owner:value.slice(0,i).trim(),recipient:'',value:value.slice(i+1).trim()}:{owner:'',recipient:'',value};
};
const ownerOf=line=>thoughtParts(line).owner;
export function missingParts(parsed,cfg,playerName='',mainProfiles=[]) {
    const missing=[];
    if(!visualComplete(parsed))missing.push('visual');
    if(cfg.modules?.thoughts) {
        const npcs=parsed?.scenes?.flatMap(s=>s.people??[]).filter(p=>!sameName(p.name,playerName))??[];
        const main=npcs.filter(p=>mainProfiles.some(profile=>[profile.name,...(profile.aliases??[])].some(n=>sameName(p.name,n))));
        const thoughts=(parsed?.thoughts??[]).filter(line=>String(line).trim());
        const incompleteMain=main.some(p=>!thoughts.some(line=>sameName(ownerOf(line),p.name)&&thoughtParts(line).value));
        if((!visualComplete(parsed)||npcs.length)&&(!thoughts.length||incompleteMain))missing.push('thoughts');
    }
    return missing;
}
export function chooseBlockSources(sources) {
    const valid=sources.filter(Boolean);
    if(!valid.length)return null;
    const primary=valid.find(visualComplete)??valid[0];
    const out={...primary,rawBlocks:[...new Set(valid.flatMap(x=>x.rawBlocks))]};
    for(const key of ['thoughts','events','chat','inventory','money','health','relationshipEvents','worldMeta','updates','unknown']){
        if(!out[key]?.length)out[key]=valid.find(x=>x[key]?.length)?.[key]??[];
    }
    // Supplement missing NPC thoughts by character, never duplicate an existing thought.
    const thoughts=[...(out.thoughts??[])];
    for(const source of valid)for(const line of source.thoughts??[]){
        const owner=ownerOf(line);
        if(owner&&!thoughts.some(old=>sameName(ownerOf(old),owner)))thoughts.push(line);
    }
    out.thoughts=thoughts;
    return out;
}
export function removeDuplicateRoots(target,keep) {
    for(const node of target.querySelectorAll('.sg-root')){
        if(node!==keep&&!keep?.contains(node))node.remove();
    }
}

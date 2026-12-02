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
export function missingParts(parsed,cfg,playerName='') {
    const missing=[];
    if(!visualComplete(parsed))missing.push('visual');
    if(cfg.modules?.thoughts) {
        const norm=v=>String(v??'').trim().toLowerCase();
        const npcs=parsed?.scenes?.flatMap(s=>s.people??[]).filter(p=>norm(p.name)!==norm(playerName))??[];
        if((!visualComplete(parsed)||npcs.length)&&!parsed?.thoughts?.length)missing.push('thoughts');
    }
    return missing;
}
export function chooseBlockSources(sources) {
    const valid=sources.filter(Boolean);
    if(!valid.length)return null;
    const primary=valid.find(visualComplete)??valid[0];
    const out={...primary,rawBlocks:[...new Set(valid.flatMap(x=>x.rawBlocks))]};
    for(const key of ['thoughts','events','chat','inventory','money','health','relationshipEvents','updates','unknown']){
        if(!out[key]?.length)out[key]=valid.find(x=>x[key]?.length)?.[key]??[];
    }
    return out;
}
export function removeDuplicateRoots(target,keep) {
    for(const node of target.querySelectorAll('.sg-root')){
        if(node!==keep&&!keep?.contains(node))node.remove();
    }
}

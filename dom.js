// Display-only hiding. Stored message strings and swipe history are never changed.
const marker = 'sg-source-hidden';
const fragment = 'data-sg-raw-fragment';
const ignoredChar = /[\s\u200B-\u200D\uFEFF]/u;
const compact = value => String(value ?? '').replace(/[\s\u200B-\u200D\uFEFF]/gu, '');
const separator = '\u0000';

function flatten(target, root, tag) {
    const positions = [], chunks = [];
    let length = 0;
    function boundary() {
        chunks.push(separator);
        positions.push(null);
        length++;
    }
    function visit(node) {
        if (node.nodeType === 3) {
            const value = node.data;
            for (let i=0;i<value.length;i++) {
                if (ignoredChar.test(value[i])) continue;
                chunks.push(value[i]); positions.push({node, offset:i}); length++;
            }
            return;
        }
        if (node.nodeType !== 1) return;
        if (node === root || node.classList.contains('sg-root') || node.localName === tag ||
            node.matches('script,style,textarea,input,button,select,img,video,audio,iframe,canvas,svg,hr,pre,code')) {
            boundary(); return;
        }
        for (const child of node.childNodes) visit(child);
    }
    for (const child of target.childNodes) visit(child);
    return {text:chunks.join(''),positions,length};
}

function confirmedRanges(widget, tag, rawBlocks, native) {
    const {text,positions} = flatten(widget.target,widget.root,tag);
    const ranges = new Map(), claimed = new Set();
    const counts = new Map();
    for (const node of native) {
        const key=compact(node.textContent);
        counts.set(key,(counts.get(key)??0)+1);
    }
    for (const raw of rawBlocks ?? []) {
        const start=raw.indexOf('>'), end=raw.lastIndexOf('</');
        if (start<0 || end<=start) continue;
        const body=raw.slice(start+1,end);
        const key=compact(body);
        if (!key || key.length<12 || !/\[[\p{L}\p{N}_-]+\]/u.test(body)) continue;
        if ((counts.get(key)??0)>0) { counts.set(key,counts.get(key)-1); continue; }
        // Prefer visible literal opening/closing tags if the formatter escaped them.
        let match=compact(raw);
        let at=text.indexOf(match);
        if (at<0) { match=key; at=text.indexOf(match); }
        if (at<0 || text.indexOf(match,at+1)>=0) continue; // ambiguous: leave text visible
        if (Array.from({length:match.length},(_,i)=>at+i).some(i=>claimed.has(i)||!positions[i])) continue;
        for (let i=at;i<at+match.length;i++) {
            claimed.add(i);
            const {node,offset}=positions[i];
            const list=ranges.get(node)??[];
            const last=list.at(-1);
            // Whitespace between adjacent matched characters belongs to the same fragment.
            if (last && last.run===at) last.end=offset+1;
            else list.push({start:offset,end:offset+1,run:at});
            ranges.set(node,list);
        }
    }
    return ranges;
}

// Collapse only ancestors consisting entirely of confirmed source nodes and
// formatting whitespace. Never hide a narrative, image, control or foreign widget.
export function sourceOnlyWrappers(target, confirmed) {
    const allowed = new Set(['p','div','section','article','span','blockquote','b','strong','i','em','u','s','small','mark']);
    const safe = node => {
        if (confirmed.has(node)) return true;
        if (node.nodeType === 3) return !compact(node.data);
        if (node.nodeType === 8) return true;
        if (node.nodeType !== 1) return false;
        if (node.localName === 'br' || node.localName === 'wbr') return true;
        if (!allowed.has(node.localName) || node.matches('.sg-root,[role],[tabindex],[contenteditable],[data-sg-raw-fragment]')) return false;
        return Array.from(node.childNodes).every(safe);
    };
    const wrappers = new Set();
    for (const node of confirmed) {
        for (let parent=node.parentElement; parent && parent!==target && target.contains(parent); parent=parent.parentElement) {
            if (!allowed.has(parent.localName) || !safe(parent)) break;
            wrappers.add(parent);
        }
    }
    return wrappers;
}

function unwrap(node) {
    node.classList.remove(marker);
    if (node.hasAttribute(fragment)) node.replaceWith(...node.childNodes);
}

function restore(widget) {
    for (const node of widget.hiddenNodes ?? []) node.classList.remove(marker);
    for (const node of widget.rawFragments ?? []) unwrap(node);
    widget.hiddenNodes=[];
    widget.rawFragments=[];
}

export function reconcileRaw(widget, hide, tag, rawBlocks=[]) {
    if (!hide) { restore(widget); return; }
    tag=tag.toLowerCase();
    const target=widget.target;
    const native=Array.from(target.getElementsByTagName(tag)).filter(node=>!widget.root.contains(node));
    let ranges=confirmedRanges(widget,tag,rawBlocks,native);
    // Keep already-wrapped matches intact. Unwrap stale fragments before remapping.
    const fragments=new Set();
    let remap=false;
    for (const old of widget.rawFragments??[]) {
        const child=old.firstChild, list=ranges.get(child);
        if (target.contains(old) && old.childNodes.length===1 && child.nodeType===3 &&
            list?.length===1 && list[0].start===0 && list[0].end===child.length) fragments.add(old);
        else { unwrap(old); remap=true; }
    }
    if(remap) ranges=confirmedRanges(widget,tag,rawBlocks,native);
    for (const [node,parts] of ranges) {
        if (fragments.has(node.parentElement)) continue;
        for (const part of parts.slice().reverse()) {
            const piece=part.start===0?node:node.splitText(part.start);
            if(part.end-part.start<piece.length) piece.splitText(part.end-part.start);
            const span=target.ownerDocument.createElement('span');
            span.setAttribute(fragment,'');
            piece.before(span); span.append(piece);
            fragments.add(span);
        }
    }
    const next=new Set([...native,...fragments]);
    // Hiding only the innermost tag leaves padding/min-height on host wrappers.
    // Re-evaluate on every pass so wrappers containing newly rendered story text recover.
    for (const wrapper of sourceOnlyWrappers(target,next)) next.add(wrapper);
    for(const node of widget.hiddenNodes??[]) if(!next.has(node)) node.classList.remove(marker);
    for(const node of next) if(!node.classList.contains(marker)) node.classList.add(marker);
    widget.hiddenNodes=[...next];
    widget.rawFragments=[...fragments];
}

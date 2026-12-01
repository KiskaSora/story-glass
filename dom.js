// Display-only reconciliation. Never changes the stored chat or source text.
export function reconcileRaw(widget, hide, tag) {
    const next = new Set(hide
        ? Array.from(widget.target.getElementsByTagName(tag.toLowerCase()))
            .filter(node => !widget.root.contains(node))
        : []);
    for (const node of widget.hiddenNodes ?? []) {
        if (!next.has(node)) node.classList.remove('sg-source-hidden');
    }
    for (const node of next) {
        if (!node.classList.contains('sg-source-hidden')) node.classList.add('sg-source-hidden');
    }
    widget.hiddenNodes = [...next];
}

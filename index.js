import { startStoryGlass } from './renderer.js';
let stop = null;

export function activate() {
    if (!stop && window.SillyTavern?.getContext)
        stop = startStoryGlass(window);
}

export function deactivate() {
    stop?.();
    stop = null;
}
// Older SillyTavern releases load the module without manifest hooks.
activate();

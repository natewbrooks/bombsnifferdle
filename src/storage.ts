import { type DailyResults, type Settings } from "./types.ts";

const PREFIX = 'bombsnifferdle-'; // other projects share this site's storage

const DEFAULT_SETTINGS: Settings = {
    mode: 'daily',
    difficulty: 'easy',
    custom: {x: 12, y: 12, bombs: 20},
    music: true,
    sounds: true,
    volume: 0.7,
}

// private windows can block localStorage, the game still works without it
const load = <T extends object>(key: string, fallback: T): T => {
    try {
        return {...fallback, ...JSON.parse(localStorage.getItem(PREFIX + key) ?? '{}')};
    } catch {
        return fallback;
    }
}

const save = (key: string, value: object) => {
    try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
        // nothing to do, it just won't be remembered
    }
}

export const loadSettings = () => load('settings', DEFAULT_SETTINGS);
export const saveSettings = (settings: Settings) => save('settings', settings);
export const loadResults = () => load<DailyResults>('dailies', {});
export const saveResults = (results: DailyResults) => save('dailies', results);

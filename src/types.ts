// x, y postiton for a tile
export interface Position {
    x: number;
    y: number;

}

// 1-7 for number of bombs touched by the tile
export type ThreatLevel = {
    level: number;
}

export interface Dimensions {
    x: number;
    y: number;
    bombs: number;
} 

export type GameState = 'idle' | 'in_game' | 'won' | 'game_over'

export class TileState {
    pos: Position = {x: 0, y: 0};
    threat: ThreatLevel = {level: 0};
    isRevealed: boolean = false;
    isBomb: boolean = false;
    isFlagged: boolean = false;
    isExploding: boolean = false;

    toString() {
        return `${this.pos.x},${this.pos.y}`
    }
}

// tiles by their coords, like "1,1"
export type BoardState = Record<string, TileState>;

// rows, columns and bombs from the original Bombsniffer
export const DIFFICULTIES = {
    easy: {x: 10, y: 10, bombs: 10},
    medium: {x: 16, y: 16, bombs: 40},
    hard: {x: 30, y: 16, bombs: 99},
}

export type Difficulty = keyof typeof DIFFICULTIES | 'custom';

// what the player had open, remembered between visits
export interface Settings {
    mode: 'daily' | 'free';
    difficulty: Difficulty;
    custom: Dimensions;
    music: boolean;
    sounds: boolean;
    volume: number; // 0 to 1
}

export interface DailyResult {
    onTime: boolean; // played on its own day, so it counts for the streak
    startedAt: number;
    revealed: string[];
    flagged: string[];
    done?: {
        won: boolean;
        seconds: number;
        score: number;
    };
}

export type DailyResults = Record<string, DailyResult>;

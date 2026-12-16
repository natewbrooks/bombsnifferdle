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
} 

// rows, columns and bombs from the original Bombsniffer
export const DIFFICULTIES = {
    easy: {x: 10, y: 10, bombs: 10},
    medium: {x: 16, y: 16, bombs: 40},
    hard: {x: 30, y: 16, bombs: 99},
}

export type Difficulty = keyof typeof DIFFICULTIES;

export type GameState = 'idle' | 'init' | 'in_game' | 'won' | 'game_over'

export class TileState {
    pos: Position = {x: 0, y: 0};
    threat: ThreatLevel = {level: 0};
    isRevealed: boolean = false;
    isBomb: boolean = false;
    isFlagged: boolean = false;

    toString() {
        return `${this.pos.x},${this.pos.y}`
    }
}

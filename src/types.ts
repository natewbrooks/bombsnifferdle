// x, y postiton for a tile
export interface Position {
    x: number;
    y: number;

}

// 1-7 for number of bombs touched by the tile
export type ThreatLevel = {
    level: number | null;
}

export interface Dimensions {
    x: number;
    y: number;
} 

export type GameState = 'idle' | 'init' | 'in_game' | 'ended'

export class TileState {
    pos: Position = {x: 0, y: 0};
    threat: ThreatLevel = {level: 0};
    isDestroyed: boolean = false;
    isBomb: boolean = false;
    isFlagged: boolean = false;
}

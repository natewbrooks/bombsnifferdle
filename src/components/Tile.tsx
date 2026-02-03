import { TileState } from "../types";

interface TileProps {
    tile: TileState;
    onReveal: (e: any, tile: TileState) => void;
    onFlag: (e: any, tile: TileState) => void;
}

export default function Tile({ tile, onReveal, onFlag }: TileProps) {

    const tileColor = () => {
        if (tile.isBomb) return "bg-red-400";
        if (tile.isFlagged) return "bg-orange-400";
        if (tile.isRevealed) return "bg-white";
        return "bg-blue-400"
    }

    return (
        <button className={`${tileColor()} w-16 h-16 flex-col relative`} onContextMenu={(e) => onFlag(e, tile)} onClick={(e) => onReveal(e, tile)} >
            <div className="absolute text-[10px] top-0 right-1 text-white">({tile.pos.x + "," + tile.pos.y})</div>
            <div>{tile.isBomb ? "bomb": ''}</div>
            <div>{tile.isFlagged ? "flag" : ''}</div>
            <div>{(!tile.isBomb && tile.threat) ? tile.threat.level : ''}</div>
        </button>
    )
}
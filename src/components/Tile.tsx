import { useGameState } from "../context/GameStateContext";
import { TileState } from "../types";
import bobomb from "../../public/images/bobomb.png"

interface TileProps {
    tile: TileState;
    onReveal: (e: any, tile: TileState) => void;
    onFlag: (e: any, tile: TileState) => void;
}

export default function Tile({ tile, onReveal, onFlag }: TileProps) {
    const { debugMode } = useGameState();
    
    const tileColor = () => {
        if (tile.isFlagged) return "bg-orange-400";
        if (debugMode && tile.isBomb) return "bg-red-400";
        if (tile.isRevealed) return "bg-transparent";

        return "bg-blue-400"
    }

    return (
        <button className={`${tileColor()} rounded-sm w-16 h-16 flex-col relative hover:opacity-90 hover:cursor-pointer active:scale-95 outline-none`} onContextMenu={(e) => onFlag(e, tile)} onClick={(e) => onReveal(e, tile)} >
            {debugMode && (
                <>
                    <div className={`absolute text-[10px] top-0 right-1 text-white`}>({tile.pos.x + "," + tile.pos.y})</div>
                    <div>{tile.isBomb ? "bomb": ''}</div>
                </>
            )}
            <div>{tile.isFlagged ? "flag" : ''}</div>
            {tile.isBomb && tile.isRevealed ? (
                <>
                    <img src={bobomb} className={`scale-50`}></img>
                </>
            ) : tile.isRevealed ? (
                <>{tile.threat.level}</>
            ) : (
                <></>
            )}
        </button>
    )
}
import { memo } from "react";
import { TileState } from "../types";
import bobomb from "../../public/images/bobomb.png"
import flag from "../../public/images/flag.webp"
import misplacedFlag from "../../public/images/misplaced-flag.webp"
import cloud from "../../public/images/cloud.webp"

interface TileProps {
    tile: TileState;
    isGameOver: boolean;
    onReveal: (coords: string) => void;
    onFlag: (coords: string) => void;
}

export default memo(function Tile({ tile, isGameOver, onReveal, onFlag }: TileProps) {
    const isMisplaced = isGameOver && !tile.isBomb;

    return (
        <button
            className={`${tile.isRevealed ? 'bg-white' : 'tile-hidden'} ${tile.isExploding ? 'z-10' : ''} tile flex items-center justify-center relative font-bold hover:opacity-90 hover:cursor-pointer active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-inset`}
            onContextMenu={(e) => { e.preventDefault(); onFlag(tile.toString()) }}
            onClick={() => onReveal(tile.toString())}
        >
            {tile.isExploding && <span className="explosion"><img src={cloud} alt="" /></span>}
            {tile.isFlagged && !tile.isRevealed && (
                <img src={isMisplaced ? misplacedFlag : flag} alt={isMisplaced ? "misplaced flag" : "flag"} className="w-3/4" />
            )}
            {tile.isRevealed && (tile.isBomb
                ? <img src={bobomb} alt="bomb" className={`w-3/4 ${tile.isExploding ? 'bomb-pop' : ''}`} />
                : tile.threat.level || ''
            )}
        </button>
    )
})

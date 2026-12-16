import { useGameState } from "../context/GameStateContext";
import { TileState } from "../types";
import bobomb from "../../public/images/bobomb.png"
import flag from "../../public/images/flag.webp"
import misplacedFlag from "../../public/images/misplaced-flag.webp"
import cloud from "../../public/images/cloud.webp"

interface TileProps {
    tile: TileState;
    onReveal: (e: any, tile: TileState) => void;
    onFlag: (e: any, tile: TileState) => void;
}

export default function Tile({ tile, onReveal, onFlag }: TileProps) {
    const { debugMode, gameState } = useGameState();
    const isExploding = gameState === 'game_over' && tile.isBomb && tile.isRevealed;
    
    const tileColor = () => {
        if (debugMode && tile.isBomb) return "bg-red-400";
        if (tile.isRevealed) return "bg-white";

        return "tile-hidden"
    }

    return (
        <button className={`${tileColor()} ${isExploding ? 'z-10' : ''} tile flex items-center justify-center relative font-bold hover:opacity-90 hover:cursor-pointer active:scale-95 outline-none`} onContextMenu={(e) => onFlag(e, tile)} onClick={(e) => onReveal(e, tile)} >
            {debugMode && (
                <>
                    <div className={`absolute text-[10px] top-0 right-1 text-white`}>({tile.pos.x + "," + tile.pos.y})</div>
                    <div>{tile.isBomb ? "bomb": ''}</div>
                </>
            )}
            {isExploding && <span className="explosion"><img src={cloud} alt="" /></span>}
            {tile.isFlagged && !tile.isRevealed && (
                <img src={gameState === 'game_over' && !tile.isBomb ? misplacedFlag : flag} alt={gameState === 'game_over' && !tile.isBomb ? "misplaced flag" : "flag"} className="w-3/4" />
            )}
            {tile.isBomb && tile.isRevealed ? (
                <>
                    <img src={bobomb} alt="bomb" className={`w-3/4 ${isExploding ? 'bomb-pop' : ''}`}></img>
                </>
            ) : tile.isRevealed ? (
                <>{tile.threat.level || ''}</>
            ) : (
                <></>
            )}
        </button>
    )
}
import { useState } from "react"
import { type Position, type ThreatLevel } from "../types";

interface TileProps {
    pos: Position;
    threat: ThreatLevel;
    isBomb: boolean;
}

export default function Tile({
    pos,
    threat,
    isBomb
}: TileProps) {
    const [isFlagged, setIsFlagged] = useState<boolean>(false);

    const handleFlagToggle = (e: any) => {
        e.preventDefault();
        setIsFlagged(!isFlagged);
    }
    
    return (
        <button className={`bg-blue-400 w-16 h-16 flex-col relative`} onContextMenu={handleFlagToggle}>
            <div className="absolute text-[10px] top-0 right-1 text-white">({pos.x + "," + pos.y})</div>
            <div>{isBomb ? "bomb": ''}</div>
            <div>{isFlagged ? "flag" : ''}</div>
            <div>{(!isBomb && threat) ? threat.level : ''}</div>
        </button>
    )
}
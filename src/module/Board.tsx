import { useCallback, useEffect, useMemo, useState } from "react"
import { TileState, type Dimensions, type GameState } from "../types";
import Tile from "../components/Tile";

export default function Board() {
    const debugMode = true;
    const [gameState, setGameState] = useState<GameState>('idle');
    const [dimensions, setDimensions] = useState<Dimensions>({x: 8, y: 8});
    const [numBombs, setNumBombs] = useState<number>(14); 
    // const [initBoardState, setInitBoardState] = memo()
    const [activeBoardState, setActiveBoardState] = useState<TileState[]>([]); // 1 arr, mod dimensions.x for new y
    const [bombsPlanted, setBombsPlanted] = useState<number>(0);

    // add bombs first O(N)
    // for each bomb (starting top left and going to closest uncalc'd bomb), add 1 to the count of the tiles around it 

    const initBoard = useCallback(() => {
        const total = (dimensions.x * dimensions.y);
        const tiles: TileState[] = [];
        let planted = 0;

        for (let i = 0; i < total; i++) {
            const x = i % dimensions.y + 1;
            const y = Math.floor(i / dimensions.y) + 1;

            const tile = new TileState();
            tile.pos = {x, y};
            tile.isBomb = (Math.random() > 0.8) && planted < numBombs;
            if (tile.isBomb) planted++;

            tiles.push(tile);
        }

        // ensure all bombs are planted
        let i = 0;
        while(planted < numBombs) {
             const targetTile = tiles[i % total];
            if (targetTile.isBomb) {
                i++;
                continue;
            }; 
            targetTile.isBomb = (Math.random() > 0.9);
            if(targetTile.isBomb) planted++;
            i++;
        }

        setBombsPlanted(planted);
        setActiveBoardState(tiles);
    }, [])
    
    useEffect(() => {
        initBoard();
    }, [])
    
    return (
        <div className={`grid grid-cols-8 w-fit gap-0.5 border-2 border-red-400 place-items-center justify-items-center bg-red-400`}>
            {activeBoardState.map((tile) => (
                <Tile key={tile.pos.x+","+tile.pos.y} pos={tile.pos} threat={tile.threat} isBomb={tile.isBomb}/>
            ))}
        </div>
    )
}
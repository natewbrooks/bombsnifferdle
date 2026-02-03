import { useCallback, useEffect, useMemo, useState } from "react"
import { TileState, type Dimensions, type GameState, type Position } from "../types";
import Tile from "../components/Tile";

export default function Board() {
    const [gameState, setGameState] = useState<GameState>('idle');
    const [dimensions, setDimensions] = useState<Dimensions>({x: 12, y: 10});
    const [numBombs, setNumBombs] = useState<number>(42); 
    const [activeBoardState, setActiveBoardState] = useState<Record<string, TileState>>({})
    
    const debugMode = true;
    let initBoardState: Record<string, TileState> = {};
    let bombPositions: string[] = [];

    // add bombs first O(N)
    // for each bomb (starting top left and going to closest uncalc'd bomb), add 1 to the count of the tiles around it 
    const initBoard = () => {
        const total = (dimensions.x * dimensions.y);
        const tiles: Record<string, TileState> = {};
        const bombs: string[] = []; // list of bomb coords
        let planted = 0;

        for (let i = 0; i < total; i++) {
            const x = (i % dimensions.x) +1; // 1 index
            const y = (Math.floor(i / dimensions.x)) + 1; // 1 index
            let coords = String(x+","+y);

            const tile = new TileState();
            tile.pos = {x, y};
            tile.isBomb = (Math.random() > 0.8) && planted < numBombs;
            if (tile.isBomb) {
                planted++;
                bombs.push(coords)
            }

            tiles[coords] = tile;
        }

        // ensure all bombs are planted
        let i = 0;
        while(planted < numBombs) {
            const targetTile = Object.values(tiles)[i % total];
            if (targetTile.isBomb) {
                i++;
                continue;
            }; 
            targetTile.isBomb = (Math.random() > 0.9);
            if (targetTile.isBomb) {
                const coords = String(targetTile.pos.x+","+targetTile.pos.y)
                bombs.push(coords);
                planted++;
            }
            i++;
        }

        initBoardState = tiles;
        bombPositions = bombs;
    }

    const detectThreatLevels = () => {
        bombPositions.forEach(bombPos => {
            const bomb = initBoardState[bombPos]
            let x = bomb.pos.x;
            let y = bomb.pos.y;

            for (let i = -1; i <= 1; i++) {
                for (let j = -1; j <= 1; j++) {
                    const newX = (x+i);
                    const newY = (y+j);
                    if (newX <= 0 || newX > dimensions.x) continue
                    if (newY <= 0 || newY > dimensions.y) continue
                    if ((bomb.pos.x == newX) && (bomb.pos.y == newY)) continue;

                    const targetCoords = String(newX+","+newY);
                    if(initBoardState[targetCoords]) initBoardState[targetCoords].threat.level += 1;
                }
            }

        });
    }
    
    initBoard();
    detectThreatLevels();
    console.log(bombPositions.length)

    useEffect(() => {
        setActiveBoardState(initBoardState);
    }, [])


    return (
        <div 
        style={{grid: "grid-template", gridTemplateColumns: `repeat(${dimensions.x}, minmax(0, 1fr))`}}
        className={`grid w-fit gap-0.5 border-2 border-red-400 place-items-center justify-items-center bg-red-400`}>
            {Object.values(activeBoardState).map((tile) => (
                <Tile key={tile.pos.x+","+tile.pos.y} pos={tile.pos} threat={tile.threat} isBomb={tile.isBomb}/>
            ))}
        </div>
    )
}
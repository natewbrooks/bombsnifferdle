import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { TileState, type Dimensions, type GameState, type Position } from "../types";
import Tile from "../components/Tile";

export default function Board() {
    const [gameState, setGameState] = useState<GameState>('idle');
    const [dimensions, setDimensions] = useState<Dimensions>({x: 4, y: 4});
    const [numBombs, setNumBombs] = useState<number>(2); 
    const [activeBoardState, setActiveBoardState] = useState<Record<string, TileState>>({})
    const [flagsUsed, setFlagsUsed] = useState<number>(0);
    const [tilesRevealed, setTilesRevealed] = useState<number>(0);

    const cloneBoard = (board: Record<string, TileState>) => structuredClone(board);
    const initBoardStateRef = useRef<Record<string, TileState>>({});
    const bombPositionsRef = useRef<string[]>([]);
    
    const debugMode = true;

    // add bombs first O(N)
    // for each bomb (starting top left and going to closest uncalc'd bomb), add 1 to the count of the tiles around it 
    const initBoard = useCallback(() => {
        const total = (dimensions.x * dimensions.y);
        const tiles: Record<string, TileState> = {};
        const bombs: string[] = []; // list of bomb coords
        let planted = 0;

        for (let i = 0; i < total; i++) {
            const x = (i % dimensions.x) +1; // 1 index
            const y = (Math.floor(i / dimensions.x)) + 1; // 1 index
            let coords = `${x},${y}`;

            const tile = new TileState();
            tile.pos = {x, y};
            tile.isBomb = (Math.random() > 0.9) && planted < numBombs;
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

        initBoardStateRef.current = tiles;
        bombPositionsRef.current = bombs;
    }, [])

    const detectThreatLevels = useCallback(() => {
        bombPositionsRef.current.forEach(bombPos => {
            const bomb = initBoardStateRef.current[bombPos]
            let x = bomb.pos.x;
            let y = bomb.pos.y;

            for (let i = -1; i <= 1; i++) {
                for (let j = -1; j <= 1; j++) {
                    const newX = (x+i);
                    const newY = (y+j);
                    if (newX <= 0 || newX > dimensions.x) continue
                    if (newY <= 0 || newY > dimensions.y) continue
                    if ((bomb.pos.x == newX) && (bomb.pos.y == newY)) continue;

                    const targetCoords = `${newX},${newY}`;
                    if(initBoardStateRef.current[targetCoords]) initBoardStateRef.current[targetCoords].threat.level += 1;
                }
            }

        });
    }, [])
    

    const setupNewGame = () => {
        setGameState('init')
        initBoard();
        detectThreatLevels();
        setActiveBoardState(cloneBoard(initBoardStateRef.current));
        setFlagsUsed(0);
        setTilesRevealed(0);
        setGameState('in_game')
    }

    useEffect(() => {
        setupNewGame();
    }, [])

    // reveal
    const handleReveal = (e: any, tile: TileState) => {
        e.preventDefault();
        if (tile.isRevealed) return;
        if (tile.isFlagged) return; // no accidentally reevaling flagged tiles
        
        // game over
        if (tile.isBomb) {
            console.log("GAME OVER")
            setGameState("game_over")
        }
        
        updateTile(tile);
        tile.isRevealed = true;
        setTilesRevealed(prev => {
            const next = prev + 1;
            if (next === (dimensions.x * dimensions.y) - numBombs) {
                setGameState("won");
            }
            return next;
        });

    }
    
    // flag
    const handleFlag = (e: any, tile: TileState) => {
        e.preventDefault();
        if (tile.isRevealed) return;
        // if tile isnt already flagged, ensure it dont exceed bomb count
        if (!tile.isFlagged) {
            if ((flagsUsed+1) > numBombs) {
                console.log("MAX FLAGS EXCEEDED. UNFLAG ONE TO FLAG THIS")
                return;
            }
        }

        tile.isFlagged = !tile.isFlagged;
        updateTile(tile);
        setFlagsUsed(prev => prev+ (tile.isFlagged ? 1 : -1));
    }
    
    // update active board state to reflect new tile
    const updateTile = (tile: TileState) => {
        const coords = `${tile.pos.x},${tile.pos.y}`;
        setActiveBoardState(prev => ({
            ...prev,
            [coords]: tile
        }))
    }

    // restart board to initial state
    const restartGame = () => {
        setActiveBoardState(cloneBoard(initBoardStateRef.current));
        setFlagsUsed(0);
        setTilesRevealed(0);
        setGameState("in_game");
    }

    return (
        <div>
            <div>state: {gameState}</div>
            <button onClick={restartGame}>Restart game</button>
            <button onClick={setupNewGame}>New game</button>
            <div 
            style={{grid: "grid-template", gridTemplateColumns: `repeat(${dimensions.x}, minmax(0, 1fr))`}}
            className={`grid w-fit gap-0.5 border-2 border-red-400 place-items-center justify-items-center bg-red-400`}>
                {Object.values(activeBoardState).map((tile) => (
                    <Tile key={tile.pos.x+","+tile.pos.y} tile={tile} onFlag={handleFlag} onReveal={handleReveal}/>
                ))}
            </div>
        </div>
    )
}
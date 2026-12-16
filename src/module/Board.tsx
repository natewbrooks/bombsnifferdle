import { useCallback, useEffect, useRef, useState } from "react"
import { TileState, type Dimensions } from "../types";
import Tile from "../components/Tile";
import { useGameState } from "../context/GameStateContext";

export default function Board() {
    const { gameState, setGameState } = useGameState();
    const [dimensions] = useState<Dimensions>({x: 8, y: 8});
    const [numBombs] = useState<number>(20); 
    const [activeBoardState, setActiveBoardState] = useState<Record<string, TileState>>({})
    const [flagsUsed, setFlagsUsed] = useState<number>(0);
    const [tilesRevealed, setTilesRevealed] = useState<number>(0);

    const cloneBoard = (board: Record<string, TileState>) => structuredClone(board);
    const initBoardStateRef = useRef<Record<string, TileState>>({});
    const bombPositionsRef = useRef<string[]>([]);
    const firstRevealRef = useRef(true); // the first reveal on a new board is never a bomb
    const activeBoardStateRef = useRef<Record<string, TileState>>({});
    
    useEffect(() => {
        activeBoardStateRef.current = activeBoardState;
    }, [activeBoardState]);

    // add bombs first O(N)
    // for each bomb (starting top left and going to closest uncalc'd bomb), add 1 to the count of the tiles around it 
    const initBoard = useCallback(() => {
        const total = (dimensions.x * dimensions.y);
        const tiles: Record<string, TileState> = {};
        const bombs: string[] = []; // list of bomb coords

        for (let i = 0; i < total; i++) {
            const x = (i % dimensions.x) +1; // 1 index
            const y = (Math.floor(i / dimensions.x)) + 1; // 1 index
            let coords = `${x},${y}`;

            const tile = new TileState();
            tile.pos = {x, y};
            tiles[coords] = tile;
        }

        // plant bombs on random tiles, every tile is equally likely
        const coordsList = Object.keys(tiles);
        while (bombs.length < numBombs) {
            const coords = coordsList[Math.floor(Math.random() * total)];
            if (tiles[coords].isBomb) continue;
            tiles[coords].isBomb = true;
            bombs.push(coords);
        }

        initBoardStateRef.current = tiles;
        bombPositionsRef.current = bombs;
    }, [dimensions.x, dimensions.y, numBombs])

    /**
     * For each valid neighbor tile provide a callback
     * @param tile 
     * @param cb 
     */
    const checkNeighbors = (
        board: Record<string, TileState>,
        tile: TileState,
        cb: (tile: TileState) => void
    ) => {
        let x = tile.pos.x;
        let y = tile.pos.y;

        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                const newX = (x+i);
                const newY = (y+j);
                if (newX <= 0 || newX > dimensions.x) continue
                if (newY <= 0 || newY > dimensions.y) continue
                if ((x == newX) && (y == newY)) continue;

                const targetCoords = `${newX},${newY}`;
                const target = board[targetCoords];
                if (target) {
                    cb?.(target)
                }
            }
        }
    }

    const detectThreatLevels = useCallback(() => {
        const board = initBoardStateRef.current;

        bombPositionsRef.current.forEach(bombPos => {
            const bomb = board[bombPos]
            checkNeighbors(board, bomb, (neighbor) => {
                neighbor.threat.level += 1;
            })
        });
    }, [checkNeighbors])
    
    const setupNewGame = () => {
        revealRunIdRef.current++;
        setGameState('init')
        initBoard();
        detectThreatLevels();
        setActiveBoardState(cloneBoard(initBoardStateRef.current));
        setFlagsUsed(0);
        setTilesRevealed(0);
        firstRevealRef.current = true;
        setGameState('in_game')
    }

    useEffect(() => {
        setupNewGame();
    }, [])

    // update active board state to reflect new tile
    const updateTile = useCallback((tile: TileState) => {
        const coords = `${tile.pos.x},${tile.pos.y}`;
        setActiveBoardState(prev => ({
            ...prev,
            [coords]: tile
        }))
    }, [])

    /**
     * Reveal everything around a 0 threat tile, and keep going from any other 0 threat tile
     */
    const boomExplode = (board: Record<string, TileState>, tile: TileState) => {
        checkNeighbors(board, tile, (neighbor) => {
            if (neighbor.isRevealed || neighbor.isFlagged) return;
            neighbor.isRevealed = true;
            updateTile(neighbor);
            bumpRevealed();
            if (neighbor.threat.level == 0) boomExplode(board, neighbor);
        })
    }

    const bumpRevealed = () => setTilesRevealed(prev => prev + 1);

    // win once every tile without a bomb is revealed
    useEffect(() => {
        if (gameState === 'in_game' && tilesRevealed === (dimensions.x * dimensions.y) - numBombs) {
            setGameState('won');
        }
    }, [gameState, tilesRevealed, dimensions.x, dimensions.y, numBombs, setGameState])

    // reveal
    const handleReveal = (e: any, tile: TileState) => {
        e.preventDefault();
        if (gameState !== 'in_game') return;
        if (tile.isRevealed) return;
        if (tile.isFlagged) return; // no accidentally reevaling flagged tiles

        // make new boards until this tile is safe, keeping any flags
        let board = activeBoardStateRef.current;
        if (firstRevealRef.current && tile.isBomb) {
            const coords = `${tile.pos.x},${tile.pos.y}`;
            while (initBoardStateRef.current[coords].isBomb) initBoard();
            detectThreatLevels();
            const flagged = Object.keys(board).filter((key) => board[key].isFlagged);
            board = cloneBoard(initBoardStateRef.current);
            flagged.forEach((key) => { board[key].isFlagged = true });
            setActiveBoardState(board);
            tile = board[coords];
        }
        firstRevealRef.current = false;
        
        // game over
        if (tile.isBomb) {
            console.log("GAME OVER")
            setGameState("game_over")
            tile.isRevealed = true;
            updateTile(tile);
            return;
        }
        
        tile.isRevealed = true;
        updateTile(tile);
        bumpRevealed();
        
        if (tile.threat.level == 0) boomExplode(board, tile);
    }
    
    // flag
    const handleFlag = (e: any, tile: TileState) => {
        e.preventDefault();
        if (gameState !== 'in_game') return;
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

    // restart board to initial state
    const restartGame = () => {
        revealRunIdRef.current++;
        setActiveBoardState(cloneBoard(initBoardStateRef.current));
        setFlagsUsed(0);
        setTilesRevealed(0);
        setGameState("in_game");
    }

    const revealRunIdRef = useRef(0);

    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    const finishGame = useCallback(async () => {
    const runId = ++revealRunIdRef.current;
    const bombs = bombPositionsRef.current;

    for (const pos of bombs) {
        if (runId !== revealRunIdRef.current) return;

        const t = activeBoardStateRef.current[pos];
        if (!t) continue;
        if (t.isRevealed) continue;

        t.isRevealed = true;
        updateTile(t);

        await sleep(60);
    }
    }, [updateTile]);

    useEffect(() => {
        if (gameState === "game_over" || gameState === "won") {
            finishGame();
        }
    }, [gameState, finishGame]);

    return (
        <div className="text-2xl">
            <div>state: {gameState}</div>
            <div className="flex justify-between">
                <button onClick={restartGame} className="cursor-pointer">Restart game</button>
                <button onClick={setupNewGame} className="cursor-pointer">New game</button>
            </div>
            <div 
            style={{grid: "grid-template", gridTemplateColumns: `repeat(${dimensions.x}, minmax(0, 1fr))`}}
            className={`relative grid w-fit gap-0.5 place-items-center justify-items-center`}>
                {Object.values(activeBoardState).map((tile) => (
                    <Tile key={tile.pos.x+","+tile.pos.y} tile={tile} onFlag={handleFlag} onReveal={handleReveal}/>
                ))}
                {(gameState === 'won' || gameState === 'game_over') && (
                    <div role="status" className="end-overlay absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 rounded-sm bg-white/80">
                        <div className="text-6xl font-bold">{gameState === 'won' ? 'You win!' : 'Boom! You lose'}</div>
                        <button onClick={setupNewGame} className="cursor-pointer rounded-sm bg-blue-400 px-8 py-4 text-3xl font-bold hover:opacity-90 active:scale-95">New game</button>
                    </div>
                )}
            </div>
        </div>
    )
}

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react"
import { DIFFICULTIES, type BoardState, type DailyResult, type GameState, type Settings, type TileState } from "../types";
import { createBoard, createDailyBoard, formatTime, getCleared, getCountdown, getDailyDimensions, getOpened, getScore, getStreak, getToday, plantBombs } from "../game";
import { loadResults, loadSettings, saveResults, saveSettings } from "../storage";
import { playBoom, playFlag, playReveal, playWin, setAudio, startAudio } from "../sound";
import Tile from "../components/Tile";
import Results from "../components/Results";
import BoardOptions from "../components/BoardOptions";
import AudioControls from "../components/AudioControls";
import flag from "../../public/images/flag.webp"
import hourglass from "../../public/images/hourglass.webp"

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const shakeScreen = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const shift = () => `translate(${Math.random() * 10 - 5}px, ${Math.random() * 10 - 5}px)`;
    document.getElementById('game')?.animate({transform: [shift(), shift(), shift(), 'none']}, 220);
}

export default function Board() {
    const [settings, setSettings] = useState(loadSettings);
    const [results, setResults] = useState(loadResults);
    const [now, setNow] = useState(() => new Date());
    const today = getToday(now);
    const [lastToday, setLastToday] = useState(today);
    const [date, setDate] = useState(today);
    const { mode, difficulty, custom } = settings;
    const isDaily = mode === 'daily';
    const dimensions = isDaily ? getDailyDimensions(date) : difficulty === 'custom' ? custom : DIFFICULTIES[difficulty];

    const [gameState, setGameState] = useState<GameState>('idle');
    const [board, setBoard] = useState<BoardState>({});
    const [start, setStart] = useState(''); // the marked tile a daily opens from
    const [startedAt, setStartedAt] = useState(0);
    const [seconds, setSeconds] = useState(0);
    const [flagMode, setFlagMode] = useState(false); // taps place flags, for phones
    const [showResults, setShowResults] = useState(false);
    const [isReplay, setIsReplay] = useState(false); // replays of old dailies aren't saved
    const [lastBoard, setLastBoard] = useState('');
    const runIdRef = useRef(0); // stops an old chain of explosions once a new game starts

    const flagsUsed = Object.values(board).filter((tile) => tile.isFlagged).length;
    const hasBombs = Object.values(board).some((tile) => tile.isBomb);
    const saved = isDaily && !isReplay ? results[date] : undefined;
    const done = saved?.done;
    const isUnopened = isDaily && !startedAt;
    const streak = getStreak(results, today);

    const setupNewGame = () => {
        setBoard(createBoard(dimensions));
        setGameState(isDaily ? 'idle' : 'in_game');
        setStartedAt(0);
        setSeconds(0);
        setShowResults(false);
    }

    /** Pick up a daily where it was left, with the clock still running */
    const openDaily = ({startedAt, revealed, flagged, done}: DailyResult) => {
        const { board } = createDailyBoard(date);
        revealed.forEach((coords) => { board[coords].isRevealed = true });
        flagged.forEach((coords) => { board[coords].isFlagged = true });
        if (done) Object.values(board).forEach((tile) => { tile.isRevealed ||= tile.isBomb && !tile.isFlagged });
        setBoard(board);
        setStartedAt(startedAt);
        setSeconds(done?.seconds ?? 0); // the clock catches up by itself
        setGameState(!done ? 'in_game' : done.won ? 'won' : 'game_over');
        setShowResults(!!done);
    }

    // move on to the new board at midnight, unless a game is still going
    if (today !== lastToday) {
        setLastToday(today);
        if (date === lastToday && gameState !== 'in_game') setDate(today);
    }

    // a new board whenever the mode, day or size changes
    const boardName = isDaily ? date : `${dimensions.x},${dimensions.y},${dimensions.bombs}`;
    if (boardName !== lastBoard) {
        setLastBoard(boardName);
        setIsReplay(false);
        if (isDaily && results[date]) openDaily(results[date]);
        else setupNewGame();
    }

    useEffect(() => { runIdRef.current++ }, [boardName]);

    useEffect(() => {
        saveSettings(settings);
        setAudio(settings.music, settings.sounds, settings.volume);
    }, [settings]);

    useEffect(() => saveResults(results), [results]);

    useEffect(() => {
        startAudio();
        const events = ['pointerdown', 'pointerup', 'keydown'];
        events.forEach((event) => window.addEventListener(event, startAudio));
        return () => events.forEach((event) => window.removeEventListener(event, startAudio));
    }, []);

    useEffect(() => {
        const interval = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (gameState !== 'in_game' || !startedAt) return;
        const interval = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
        return () => clearInterval(interval);
    }, [gameState, startedAt]);

    const saveDaily = (next: BoardState, result: Partial<DailyResult> = {}) => {
        if (!isDaily || isReplay) return;
        const tiles = Object.values(next);
        setResults((prev) => ({...prev, [date]: {
            ...prev[date],
            revealed: tiles.filter((tile) => tile.isRevealed).map(String),
            flagged: tiles.filter((tile) => tile.isFlagged).map(String),
            ...result,
        }}));
    }

    const changeTiles = (prev: BoardState, tiles: TileState[], change: Partial<TileState>) => {
        const next = {...prev};
        tiles.forEach((tile) => {
            next[tile.toString()] = Object.assign(Object.create(Object.getPrototypeOf(tile)), tile, change);
        });
        return next;
    }

    // everyone opens a daily from the same tile, so it never needs a guess
    const startDaily = () => {
        const { board, start } = createDailyBoard(date);
        setBoard(board);
        setStart(start.toString());
        setGameState('in_game');
    }

    const handleReveal = (coords: string) => {
        if (isUnopened && coords !== start) return;
        if (flagMode && !isUnopened && !board[coords].isRevealed) return handleFlag(coords);
        if (gameState !== 'in_game') return;
        if (board[coords].isRevealed || board[coords].isFlagged) return; // no accidentally revealing flagged tiles

        // the first reveal always opens an area, so the bombs go down after it
        let current = board;
        if (!hasBombs) {
            current = copyBoard(board);
            plantBombs(current, dimensions.bombs, current[coords].pos);
        }
        const started = startedAt || Date.now();
        setStartedAt(started);
        const firstSave = startedAt ? {} : {onTime: date === getToday(), startedAt: started};

        const tile = current[coords];
        const opened = getOpened(current, tile);
        const next = changeTiles(current, opened, {isRevealed: true, isExploding: tile.isBomb});
        const cleared = getCleared(next);
        setBoard(next);

        if (!tile.isBomb && cleared < 1) {
            playReveal(tile.threat.level, opened.length);
            saveDaily(next, firstSave);
            return;
        }

        const won = !tile.isBomb;
        const time = Math.floor((Date.now() - started) / 1000);
        setSeconds(time);
        setGameState(won ? 'won' : 'game_over');
        saveDaily(next, {...firstSave, done: {won, seconds: time, score: getScore(won, time, cleared)}});
        finishGame(next, tile, won);
    }

    /** Reveal the bombs one at a time, spreading out from the last revealed tile. Flagged bombs stay flagged. */
    const finishGame = async (board: BoardState, start: TileState, won: boolean) => {
        const runId = ++runIdRef.current;
        const distance = (tile: TileState) => Math.hypot(tile.pos.x - start.pos.x, tile.pos.y - start.pos.y);
        const bombs = Object.values(board)
            .filter((tile) => tile.isBomb && !tile.isRevealed && !tile.isFlagged)
            .sort((a, b) => distance(a) - distance(b));

        if (won) {
            playWin();
        } else {
            playBoom();
            shakeScreen();
        }
        for (const bomb of bombs) {
            await sleep(Math.min(180, 3000 / bombs.length));
            if (runId !== runIdRef.current) return;
            setBoard((prev) => changeTiles(prev, [prev[bomb.toString()]], {isRevealed: true, isExploding: !won}));
            if (!won) {
                playBoom();
                shakeScreen();
            }
        }

        await sleep(900);
        if (runId === runIdRef.current) setShowResults(true);
    }

    const handleFlag = (coords: string) => {
        const tile = board[coords];
        if (gameState !== 'in_game' || isUnopened || tile.isRevealed) return;
        // never more flags than bombs
        if (!tile.isFlagged && flagsUsed >= dimensions.bombs) return;

        const next = changeTiles(board, [tile], {isFlagged: !tile.isFlagged});
        setBoard(next);
        saveDaily(next);
        playFlag(!tile.isFlagged);
    }

    // tiles only redraw when they change, so they need handlers that stay the same
    const handlersRef = useRef({handleReveal, handleFlag});
    useEffect(() => { handlersRef.current = {handleReveal, handleFlag} });
    const onReveal = useCallback((coords: string) => handlersRef.current.handleReveal(coords), []);
    const onFlag = useCallback((coords: string) => handlersRef.current.handleFlag(coords), []);

    const newGame = () => {
        runIdRef.current++;
        setupNewGame();
    }

    // the same board again
    const restartGame = () => {
        runIdRef.current++;
        setBoard(changeTiles(board, Object.values(board), {isRevealed: false, isFlagged: false, isExploding: false}));
        setStartedAt(0);
        setSeconds(0);
        setShowResults(false);
        setGameState('in_game');
    }

    const replayDaily = () => {
        newGame();
        setIsReplay(true);
    }

    const changeSettings = (change: Partial<Settings>) => setSettings((prev) => ({...prev, ...change}));

    const isOver = gameState === 'won' || gameState === 'game_over';
    const isToday = date === today;
    const isWide = dimensions.x * 29 + 40 > window.innerWidth;
    const playAgain = !isDaily ? {label: 'New game', action: newGame}
        : isToday ? {label: 'Free play', action: () => changeSettings({mode: 'free'})}
        : {label: 'Play again', action: replayDaily};
    const linkClass = "cursor-pointer disabled:cursor-default disabled:opacity-30";

    return (
        <div className="text-2xl flex w-full flex-col items-center gap-4">
            <AudioControls settings={settings} onChange={changeSettings} />
            <BoardOptions settings={settings} onChange={changeSettings} date={date} today={today} onDate={setDate} streak={streak} />
            <div className="board-area" style={{'--columns': dimensions.x, '--rows': dimensions.y} as CSSProperties}>
                <div className="flex items-center justify-between gap-4 pb-2 text-3xl tabular-nums">
                    <div className="flex items-center gap-2">
                        <img src={hourglass} alt="time" className="h-8" />
                        {formatTime(seconds)}
                    </div>
                    <button onClick={() => setFlagMode(!flagMode)} aria-pressed={flagMode} title="Tap to place flags" className={`flex cursor-pointer items-center gap-2 rounded-sm px-3 py-1 ${flagMode ? 'bg-amber-300' : 'bg-neutral-200'}`}>
                        <img src={flag} alt="flags left" className="h-8" />
                        {dimensions.bombs - flagsUsed}
                    </button>
                </div>
                <div className="board-scroll">
                    <div className={`board ${isWide ? 'is-wide' : ''} relative grid w-fit gap-px rounded-lg border-4 border-black`}>
                        {Object.values(board).map((tile) => (
                            <Tile key={tile.toString()} tile={tile} isStart={isUnopened && gameState === 'in_game' && tile.toString() === start} isGameOver={gameState === 'game_over'} onReveal={onReveal} onFlag={onFlag} />
                        ))}
                        {gameState === 'idle' && (
                            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-white/85 p-4 text-center">
                                <div className="text-3xl font-bold">{isToday ? "Today's board" : `Board from ${date}`}</div>
                                <div className="text-lg">{isToday ? 'Same board for everyone. One try. Open the green tile to start the clock, no guessing needed.' : 'Old boards do not count for your streak.'}</div>
                                <button onClick={startDaily} className="cursor-pointer rounded-sm bg-[#558062] px-8 py-3 text-3xl font-bold text-white hover:opacity-90 active:scale-95">Start</button>
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex justify-between gap-4 pt-2">
                    {isDaily ? (
                        <span className="text-lg tabular-nums">Next board in {getCountdown(now)}</span>
                    ) : (
                        <>
                            <button onClick={restartGame} disabled={!startedAt} className={linkClass}>Restart game</button>
                            <button onClick={newGame} className={linkClass}>New game</button>
                        </>
                    )}
                    {isOver && isDaily && <button onClick={() => setShowResults(true)} className={linkClass}>Results</button>}
                </div>
            </div>
            {showResults && isOver && (
                <Results
                    won={gameState === 'won'} seconds={seconds} cleared={getCleared(board)} streak={streak}
                    daily={done && {date, done}}
                    playAgainLabel={playAgain.label} onPlayAgain={playAgain.action} onClose={() => setShowResults(false)}
                />
            )}
        </div>
    )
}

/** `structuredClone` drops the tile methods, so copy each tile instead */
function copyBoard(board: BoardState): BoardState {
    return Object.fromEntries(Object.entries(board).map(([coords, tile]) => [
        coords, Object.assign(Object.create(Object.getPrototypeOf(tile)), tile, {threat: {...tile.threat}}),
    ]));
}

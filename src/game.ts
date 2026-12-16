import { TileState, type BoardState, type DailyResult, type DailyResults, type Dimensions, type Position } from "./types.ts";

export const DAILY_DIMENSIONS: Dimensions = {x: 12, y: 12, bombs: 24};
export const FIRST_DAY = '2026-02-02';
export const MIN_SIZE = 5;
export const MAX_SIZE = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

// best rank first, every score gets one
export const RANKS = [
    {score: 900, name: 'Bomb Whisperer', emoji: '👑'},
    {score: 800, name: 'Master Sniffer', emoji: '🏆'},
    {score: 700, name: 'Bloodhound', emoji: '🐕'},
    {score: 600, name: 'Sharp Nose', emoji: '👃'},
    {score: 500, name: 'Defuser', emoji: '✂️'},
    {score: 250, name: 'Singed', emoji: '🔥'},
    {score: 0, name: 'Stuffy Nose', emoji: '🤧'},
];

export const getRank = (score: number) => RANKS.find((rank) => score >= rank.score)!;

/** Opening part of the board is worth up to 499. Clearing it is worth 500 to 1000, minus 2 for every second. */
export const getScore = (won: boolean, seconds: number, cleared: number) =>
    won ? Math.max(500, 1000 - 2 * seconds) : Math.floor(499 * cleared);

/** Today's date where the player is, like 2026-12-16 */
export const getToday = (now = new Date()) =>
    [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');

export const addDays = (date: string, days: number) =>
    new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

/** Time left until the next board, like 08:05:09 */
export const getCountdown = (now: Date) => {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const seconds = Math.ceil((midnight.getTime() - now.getTime()) / 1000);
    return `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${formatTime(seconds % 3600)}`;
}

export const getDayNumber = (date: string) => (Date.parse(date) - Date.parse(FIRST_DAY)) / DAY_MS + 1;

/** Days in a row with a win, up to today or yesterday if today isn't finished */
export const getStreak = (results: DailyResults, today: string) => {
    const isWin = (date: string) => results[date]?.onTime && results[date].done?.won;
    let date = results[today]?.done ? today : addDays(today, -1);
    let streak = 0;
    for (; isWin(date); date = addDays(date, -1)) streak++;
    return streak;
}

export const formatTime = (seconds: number) =>
    `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export const getCleared = (board: BoardState) => {
    const safe = Object.values(board).filter((tile) => !tile.isBomb);
    return safe.filter((tile) => tile.isRevealed).length / safe.length;
}

export const getShareText = (date: string, done: NonNullable<DailyResult['done']>, cleared: number, streak: number) => {
    const rank = getRank(done.score);
    const squares = Math.floor(cleared * 10);
    return [
        `Bombsnifferdle #${getDayNumber(date)}`,
        `${rank.emoji} ${rank.name} - ${done.score}/1000`,
        '🟩'.repeat(squares) + (done.won ? '' : '💥' + '⬜'.repeat(Math.max(0, 9 - squares))),
        `⏱️ ${formatTime(done.seconds)}${streak > 0 ? ` 🔥 ${streak}` : ''}`,
        'https://natewbrooks.github.io/bombsnifferdle/',
    ].join('\n');
}

/** Random numbers that repeat for the same seed (mulberry32) */
export const seededRandom = (seed: number) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The tiles around a tile */
export const getNeighbors = (board: BoardState, {x, y}: Position) => {
    const neighbors: TileState[] = [];
    for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
            const neighbor = board[`${x + i},${y + j}`];
            if (neighbor && (i !== 0 || j !== 0)) neighbors.push(neighbor);
        }
    }
    return neighbors;
}

export const createBoard = (dimensions: Dimensions) => {
    const board: BoardState = {};
    for (let y = 1; y <= dimensions.y; y++) {
        for (let x = 1; x <= dimensions.x; x++) {
            const tile = new TileState();
            tile.pos = {x, y};
            board[`${x},${y}`] = tile;
        }
    }
    return board;
}

/**
 * Plant bombs on random tiles and count the threat levels around them.
 * @param start stays clear of bombs, along with the tiles around it
 */
export const plantBombs = (board: BoardState, bombs: number, start: Position, random = Math.random) => {
    const clear = [board[`${start.x},${start.y}`], ...getNeighbors(board, start)];
    const open = Object.values(board).filter((tile) => !clear.includes(tile));
    for (let i = 0; i < bombs && open.length > 0; i++) {
        const [bomb] = open.splice(Math.floor(random() * open.length), 1);
        bomb.isBomb = true;
        getNeighbors(board, bomb.pos).forEach((neighbor) => { neighbor.threat.level += 1 });
    }
}

/** Every tile that opens along with this one. A 0 threat tile opens everything around it. */
export const getOpened = (board: BoardState, start: TileState) => {
    const opened = new Set([start]);
    for (const tile of opened) {
        if (tile.isBomb || tile.threat.level > 0) continue;
        getNeighbors(board, tile.pos)
            .filter((neighbor) => !neighbor.isRevealed && !neighbor.isFlagged)
            .forEach((neighbor) => opened.add(neighbor));
    }
    return [...opened];
}

/** Whether the board can be cleared from this tile without ever guessing */
export const isSolvable = (board: BoardState, start: TileState) => {
    const revealed = new Set(getOpened(board, start));
    const bombs = new Set<TileState>();
    const safeCount = Object.values(board).filter((tile) => !tile.isBomb).length;

    for (let progress = true; progress;) {
        progress = false;

        // each number says how many bombs are left in the hidden tiles around it
        const clues: {hidden: TileState[], left: number}[] = [];
        for (const tile of revealed) {
            const around = getNeighbors(board, tile.pos);
            const hidden = around.filter((neighbor) => !revealed.has(neighbor) && !bombs.has(neighbor));
            if (hidden.length > 0) clues.push({hidden, left: tile.threat.level - around.filter((neighbor) => bombs.has(neighbor)).length});
        }

        const solve = (hidden: TileState[], left: number) => {
            if (hidden.length === 0 || (left !== 0 && left !== hidden.length)) return;
            progress = true;
            if (left > 0) hidden.forEach((tile) => bombs.add(tile));
            else hidden.forEach((tile) => getOpened(board, tile).forEach((opened) => revealed.add(opened)));
        }

        clues.forEach(({hidden, left}) => solve(hidden, left));
        if (progress) continue;

        // when one clue's tiles are all inside another's, the rest must hold the difference
        for (const a of clues) {
            for (const b of clues) {
                if (progress || a === b || !a.hidden.every((tile) => b.hidden.includes(tile))) continue;
                solve(b.hidden.filter((tile) => !a.hidden.includes(tile)), b.left - a.left);
            }
        }
    }
    return revealed.size === safeCount;
}

/** Every day has its own number of bombs, from 18 to 32. Days before 2026-12-17 keep 24, so saved boards still match. */
export const getDailyDimensions = (date: string): Dimensions => {
    if (date < '2026-12-17') return DAILY_DIMENSIONS;
    return {...DAILY_DIMENSIONS, bombs: 18 + Math.floor(seededRandom(getDayNumber(date) * 104729)() * 15)};
}

/** The same board for everyone on a date, with the tile it opens from. It never needs a guess. */
export const createDailyBoard = (date: string) => {
    const { bombs } = getDailyDimensions(date);
    const random = seededRandom(getDayNumber(date) * 7919);
    while (true) {
        const board = createBoard(DAILY_DIMENSIONS);
        const start = {
            x: 2 + Math.floor(random() * (DAILY_DIMENSIONS.x - 2)),
            y: 2 + Math.floor(random() * (DAILY_DIMENSIONS.y - 2)),
        };
        plantBombs(board, bombs, start, random);
        const tile = board[`${start.x},${start.y}`];
        if (isSolvable(board, tile)) return {board, start: tile};
    }
}

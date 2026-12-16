import { addDays, FIRST_DAY, getDayNumber, MAX_SIZE, MIN_SIZE } from "../game";
import { DIFFICULTIES, type Difficulty, type Dimensions, type Settings } from "../types";

interface BoardOptionsProps {
    settings: Settings;
    onChange: (change: Partial<Settings>) => void;
    date: string;
    today: string;
    onDate: (date: string) => void;
    streak: number;
}

const tabClass = (active: boolean) =>
    `cursor-pointer rounded-sm px-2.5 py-1 text-lg capitalize sm:px-4 sm:text-xl text-white hover:opacity-90 active:scale-95 ${active ? 'bg-black' : 'bg-neutral-500'}`;

/** There has to be room for the first tile and everything around it */
const maxBombs = ({x, y}: Dimensions) => x * y - 9;

export default function BoardOptions({ settings, onChange, date, today, onDate, streak }: BoardOptionsProps) {
    const { mode, difficulty, custom } = settings;

    const setCustom = (change: Partial<Dimensions>) => {
        const next = {...custom, ...change};
        onChange({custom: {...next, bombs: Math.min(next.bombs, maxBombs(next))}});
    }

    const sliders = [
        {label: 'Width', name: 'x', min: MIN_SIZE, max: MAX_SIZE},
        {label: 'Height', name: 'y', min: MIN_SIZE, max: MAX_SIZE},
        {label: 'Bombs', name: 'bombs', min: 1, max: maxBombs(custom)},
    ] as const;

    return (
        <div className="flex flex-col items-center gap-3 text-xl">
            <div className="flex flex-wrap justify-center gap-2">
                <button className={tabClass(mode === 'daily')} aria-pressed={mode === 'daily'} onClick={() => onChange({mode: 'daily'})}>Daily</button>
                <button className={tabClass(mode === 'free')} aria-pressed={mode === 'free'} onClick={() => onChange({mode: 'free'})}>Free play</button>
                <button className={tabClass(settings.music)} aria-pressed={settings.music} onClick={() => onChange({music: !settings.music})}>Music</button>
                <button className={tabClass(settings.sounds)} aria-pressed={settings.sounds} onClick={() => onChange({sounds: !settings.sounds})}>Sounds</button>
            </div>
            {mode === 'daily' ? (
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                    <div className="flex items-center gap-2">
                        <button aria-label="Previous day" disabled={date <= FIRST_DAY} onClick={() => onDate(addDays(date, -1))} className="cursor-pointer px-2 text-3xl disabled:opacity-20">‹</button>
                        <span>#{getDayNumber(date)}</span>
                        <input
                            type="date" aria-label="Day" value={date} min={FIRST_DAY} max={today}
                            onChange={(e) => { if (e.target.value >= FIRST_DAY && e.target.value <= today) onDate(e.target.value) }}
                            className="rounded-sm bg-neutral-200 px-2"
                        />
                        <button aria-label="Next day" disabled={date >= today} onClick={() => onDate(addDays(date, 1))} className="cursor-pointer px-2 text-3xl disabled:opacity-20">›</button>
                    </div>
                    <span title="Daily wins in a row">🔥 {streak} day streak</span>
                </div>
            ) : (
                <div className="flex flex-wrap justify-center gap-2">
                    {([...Object.keys(DIFFICULTIES), 'custom'] as Difficulty[]).map((name) => (
                        <button key={name} className={tabClass(name === difficulty)} aria-pressed={name === difficulty} onClick={() => onChange({difficulty: name})}>{name}</button>
                    ))}
                </div>
            )}
            {mode === 'free' && difficulty === 'custom' && (
                <div className="flex w-full max-w-xs flex-col gap-1">
                    {sliders.map(({label, name, min, max}) => (
                        <label key={name} className="flex items-center gap-3">
                            <span className="w-20 text-left">{label}</span>
                            <input type="range" min={min} max={max} value={custom[name]} onChange={(e) => setCustom({[name]: Number(e.target.value)})} className="h-8 min-w-0 flex-1 accent-black" />
                            <span className="w-10 text-right tabular-nums">{custom[name]}</span>
                        </label>
                    ))}
                </div>
            )}
        </div>
    )
}

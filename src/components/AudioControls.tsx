import { type Settings } from "../types";

interface AudioControlsProps {
    settings: Settings;
    onChange: (change: Partial<Settings>) => void;
}

const NOTE = <path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />;
const SPEAKER = <path fill="currentColor" d="M11 5 6 9H2v6h4l5 4V5Z" />;
const WAVES = <path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" />;
const CROSS = <path d="m16 9 6 6m0-6-6 6" />;
const SLASH = <path d="M3 3l18 18" />;

export default function AudioControls({ settings, onChange }: AudioControlsProps) {
    const { music, sounds, volume } = settings;

    const buttons = [
        {label: 'Music', on: music, toggle: () => onChange({music: !music}), icon: <>{NOTE}{!music && SLASH}</>},
        {label: 'Sounds', on: sounds, toggle: () => onChange({sounds: !sounds}), icon: <>{SPEAKER}{sounds ? WAVES : CROSS}</>},
    ];

    return (
        <div className="flex items-center gap-2 md:absolute md:right-6 md:top-6 md:flex-col md:items-end">
            <div className="flex gap-2">
                {buttons.map(({label, on, toggle, icon}) => (
                    <button key={label} onClick={toggle} aria-label={label} aria-pressed={on} title={`${label} ${on ? 'on' : 'off'}`} className={`cursor-pointer rounded-sm p-2 text-white hover:opacity-90 active:scale-95 ${on ? 'bg-black' : 'bg-neutral-500'}`}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">{icon}</svg>
                    </button>
                ))}
            </div>
            <input type="range" aria-label="Volume" min={0} max={1} step={0.05} value={volume} onChange={(e) => onChange({volume: Number(e.target.value)})} className="h-8 w-22 accent-black" />
        </div>
    )
}

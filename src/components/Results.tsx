import { useState } from "react";
import { formatTime, getRank, getShareText, RANKS } from "../game";
import { type DailyResult } from "../types";
import smile from "../../public/images/smile.webp"
import cloud from "../../public/images/cloud.webp"

interface ResultsProps {
    won: boolean;
    seconds: number;
    cleared: number;
    streak: number;
    daily?: {date: string, done: NonNullable<DailyResult['done']>};
    playAgainLabel: string;
    onPlayAgain: () => void;
    onClose: () => void;
}

const buttonClass = "cursor-pointer rounded-sm px-5 py-3 text-xl font-bold text-white hover:opacity-90 active:scale-95";

export default function Results({ won, seconds, cleared, streak, daily, playAgainLabel, onPlayAgain, onClose }: ResultsProps) {
    const [shareLabel, setShareLabel] = useState('Share');
    const rank = daily && getRank(daily.done.score);
    const nextRank = rank && RANKS[RANKS.indexOf(rank) - 1];

    const share = async () => {
        if (!daily) return;
        const text = getShareText(daily.date, daily.done, cleared, streak);
        try {
            // phones get their share menu, everything else copies
            if (navigator.share && matchMedia('(pointer: coarse)').matches) {
                await navigator.share({text});
            } else {
                await navigator.clipboard.writeText(text);
                setShareLabel('Copied!');
            }
        } catch (error) {
            if ((error as Error).name !== 'AbortError') setShareLabel('Could not share');
        }
    }

    return (
        <div role="dialog" aria-label="Results" className="end-overlay fixed inset-0 z-30 flex overflow-auto bg-white/70 p-4">
            <div className="relative m-auto flex w-full max-w-sm flex-col items-center gap-3 rounded-lg border-4 border-black bg-white p-6 text-center">
                <button onClick={onClose} aria-label="Close" className="absolute right-3 top-1 cursor-pointer text-3xl">×</button>
                <img src={won ? smile : cloud} alt="" className="h-24" />
                <div className="text-4xl font-bold">{won ? 'You win!' : 'Boom! You lose'}</div>
                {daily && rank && (
                    <>
                        <div className="text-2xl">{rank.emoji} {rank.name}</div>
                        <div className="text-5xl font-bold tabular-nums">{daily.done.score}<span className="text-2xl text-neutral-500"> / 1000</span></div>
                        {nextRank && <div className="text-base text-neutral-600">{nextRank.name} starts at {nextRank.score}</div>}
                    </>
                )}
                <div className="flex gap-6 text-xl tabular-nums">
                    <div>⏱️ {formatTime(seconds)}</div>
                    <div>{Math.floor(cleared * 100)}% cleared</div>
                    {daily && <div>🔥 {streak}</div>}
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                    {daily && <button onClick={share} className={`${buttonClass} bg-[#558062]`}>{shareLabel}</button>}
                    <button onClick={onPlayAgain} className={`${buttonClass} ${daily ? 'bg-neutral-600' : 'bg-[#558062]'}`}>{playAgainLabel}</button>
                </div>
            </div>
        </div>
    )
}

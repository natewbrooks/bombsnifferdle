import React, { createContext, useContext, useMemo, useState } from "react"
import { type GameState } from "../types";

type GameStateContextValue = {
    gameState: GameState;
    setGameState: React.Dispatch<React.SetStateAction<GameState>>;
    debugMode: boolean;
}

const GameStateContext = createContext<GameStateContextValue | null>(null);

export function GameStateProvider({ children }: { children: React.ReactNode }) {
    const [gameState, setGameState] = useState<GameState>('idle');
    const debugMode = false;

    const value = useMemo(() => ({
        gameState,
        setGameState,
        debugMode
    }), [gameState]);

    return (
        <GameStateContext.Provider value={value}>
            {children}
        </GameStateContext.Provider>
    )
}

export function useGameState() {
    const ctx = useContext(GameStateContext);
    if (!ctx) throw new Error("useGameState must be used within GameStateProvider");
    return ctx;
}

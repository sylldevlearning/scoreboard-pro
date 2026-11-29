import { useState, useEffect, useCallback, useRef } from "react";
import { AppState } from "react-native";

const PENALTY_TICK_MS = 250;

export type Card = {
  id: string;
  team: "A" | "B";
  cardType: string;
  timestamp: number;
  penaltySeconds?: number;
  remainingSeconds?: number;
  expired: boolean;
};

export type CardTypeConfig = {
  type: string;
  label: string;
  emoji: string;
  color: string;
  penaltySeconds?: number;
};

type UseCardManager = {
  cards: Card[];
  addCard: (team: "A" | "B", cardType: string, penaltySeconds?: number) => void;
  removeCard: (id: string) => void;
  resetCards: () => void;
  /** Puts back saved cards; their penalty timers go on from what was left. */
  restoreCards: (cards: Card[]) => void;
  getCardCount: (team: "A" | "B", cardType: string) => number;
  getActivePenalties: (team: "A" | "B") => Card[];
  getPlayersOnField: (team: "A" | "B", maxPlayers: number) => number;
};

export function useCardManager(isMatchRunning: boolean = true): UseCardManager {
  const [cards, setCards] = useState<Card[]>([]);

  // Fraction of a second not yet taken off the penalties (kept across pauses).
  const carryMsRef = useRef(0);

  // Penalty timers run only while the match clock runs. Like the match clock
  // they follow the wall clock: every tick takes off the whole seconds really
  // elapsed since the previous one, so background / screen lock don't slow them.
  useEffect(() => {
    if (!isMatchRunning) return;
    let last = Date.now();
    const advance = () => {
      const now = Date.now();
      carryMsRef.current += now - last;
      last = now;
      const seconds = Math.floor(carryMsRef.current / 1000);
      if (seconds === 0) return;
      carryMsRef.current -= seconds * 1000;
      setCards((prev) => {
        const hasActive = prev.some(
          (c) => !c.expired && c.remainingSeconds !== undefined && c.remainingSeconds > 0
        );
        if (!hasActive) return prev;
        return prev.map((card) => {
          if (card.expired || card.remainingSeconds === undefined || card.remainingSeconds <= 0)
            return card;
          const next = card.remainingSeconds - seconds;
          return { ...card, remainingSeconds: Math.max(0, next), expired: next <= 0 };
        });
      });
    };
    const interval = setInterval(advance, PENALTY_TICK_MS);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") advance();
    });
    return () => {
      advance();
      clearInterval(interval);
      sub.remove();
    };
  }, [isMatchRunning]);

  const addCard = useCallback(
    (team: "A" | "B", cardType: string, penaltySeconds?: number) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setCards((prev) => [
        ...prev,
        {
          id,
          team,
          cardType,
          timestamp: Date.now(),
          penaltySeconds,
          remainingSeconds: penaltySeconds,
          expired: false,
        },
      ]);
    },
    []
  );

  const removeCard = useCallback(
    (id: string) => setCards((prev) => prev.filter((c) => c.id !== id)),
    []
  );

  const resetCards = useCallback(() => {
    carryMsRef.current = 0;
    setCards([]);
  }, []);

  const restoreCards = useCallback((saved: Card[]) => {
    carryMsRef.current = 0;
    setCards(Array.isArray(saved) ? saved : []);
  }, []);

  const getCardCount = useCallback(
    (team: "A" | "B", cardType: string) =>
      cards.filter((c) => c.team === team && c.cardType === cardType).length,
    [cards]
  );

  const getActivePenalties = useCallback(
    (team: "A" | "B") =>
      cards.filter((c) => c.team === team && !c.expired && c.remainingSeconds !== undefined),
    [cards]
  );

  const getPlayersOnField = useCallback(
    (team: "A" | "B", maxPlayers: number) => {
      const inPrison = cards.filter(
        (c) => c.team === team && !c.expired && c.remainingSeconds !== undefined
      ).length;
      const expelled = cards.filter((c) => c.team === team && c.cardType === "red").length;
      return Math.max(0, maxPlayers - inPrison - expelled);
    },
    [cards]
  );

  return {
    cards,
    addCard,
    removeCard,
    resetCards,
    restoreCards,
    getCardCount,
    getActivePenalties,
    getPlayersOnField,
  };
}

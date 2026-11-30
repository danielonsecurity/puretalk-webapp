// src/components/ArcadeCasino.tsx

import { useState, useEffect } from "react";
import { X, Play, Loader2, Sparkles, Coins, Zap } from "lucide-react";

interface ArcadeCasinoProps {
  onClose: () => void;
  sendWsEvent?: (payload: any) => void;
  userCoins: number;
}

const ARCADE_GAMES = [
  {
    id: "dice",
    name: "Classic Dice 🎲",
    cost: 2,
    icon: "🎲",
    desc: "Roll a 4, 5, or 6 to multiply your wager.",
  },
  {
    id: "darts",
    name: "High-Yield Darts 🎯",
    cost: 2,
    icon: "🎯",
    desc: "Hit a bullseye to secure an 8x jackpot!",
  },
  {
    id: "bowling",
    name: "Strike Bowling 🎳",
    cost: 4,
    icon: "🎳",
    desc: "Perform a clean strike for a 15x payoff.",
  },
  {
    id: "slots",
    name: "Retro Slots 🎰",
    cost: 6,
    icon: "🎰",
    desc: "Match Fruit emojis for a high-roller jackpot.",
  },
];

const SLOT_EMOJIS = ["🍒", "🍋", "🍊", "🔔"];

export default function ArcadeCasino({
  onClose,
  sendWsEvent,
  userCoins,
}: ArcadeCasinoProps) {
  const [selectedGame, setSelectedGame] = useState("dice");
  const [multiplier, setMultiplier] = useState<number>(1);
  const [spinning, setSpinning] = useState(false);

  // Game Outcomes
  const [rollValue, setRollValue] = useState<number | null>(null);
  const [winMessage, setWinMessage] = useState<string | null>(null);

  // Slots Specific Visual Reels state
  const [reels, setReels] = useState(["🍒", "🍒", "🍒"]);

  // Calculate scaled cost
  const gameDef =
    ARCADE_GAMES.find((g) => g.id === selectedGame) || ARCADE_GAMES[0];
  const scaledCost = gameDef.cost * multiplier;

  // Listen to WebSocket broadcasts
  useEffect(() => {
    const handleWsGameMessage = (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data);
        if (
          payload.type === "game_arcade_roll" &&
          payload.gameId === selectedGame
        ) {
          executeGameAnimation(payload);
        }
      } catch (e) {}
    };

    window.addEventListener("message", handleWsGameMessage);
    return () => window.removeEventListener("message", handleWsGameMessage);
  }, [selectedGame, multiplier]);

  const executeGameAnimation = (payload: any) => {
    setSpinning(true);
    setWinMessage(null);
    setRollValue(payload.rollValue);

    // 🎰 Case A: Slots machine spin loop
    if (payload.gameId === "slots") {
      let duration = 0;
      const interval = setInterval(() => {
        setReels([
          SLOT_EMOJIS[Math.floor(Math.random() * 4)],
          SLOT_EMOJIS[Math.floor(Math.random() * 4)],
          SLOT_EMOJIS[Math.floor(Math.random() * 4)],
        ]);
        duration += 100;
        if (duration >= 1800) {
          clearInterval(interval);

          // Map exact bitwise results matching database formulas [10]
          const val0 = (payload.rollValue - 1) & 3;
          const val1 = ((payload.rollValue - 1) >> 2) & 3;
          const val2 = ((payload.rollValue - 1) >> 4) & 3;

          setReels([SLOT_EMOJIS[val0], SLOT_EMOJIS[val1], SLOT_EMOJIS[val2]]);
          setSpinning(false);
          displayWinNotice(payload);
        }
      }, 100);
    }
    // 🎲 Case B: Dice, Darts, or Bowling shake loops
    else {
      let count = 0;
      const interval = setInterval(() => {
        setRollValue(Math.floor(Math.random() * 6) + 1);
        count++;
        if (count >= 12) {
          clearInterval(interval);
          setRollValue(payload.rollValue);
          setSpinning(false);
          displayWinNotice(payload);
        }
      }, 120);
    }
  };

  const displayWinNotice = (payload: any) => {
    if (payload.scaledPrize > 0) {
      setWinMessage(
        `🎉 WIN! You scored +${payload.scaledPrize} 🪙 (Profit: +${payload.net} 🪙)`,
      );
    } else {
      setWinMessage(`💸 Lost! Wager of -${payload.scaledCost} 🪙 deducted.`);
    }
  };

  const handlePlaceWager = () => {
    if (userCoins < 100 + scaledCost) {
      alert(`❌ You must maintain at least 100 🪙 in your wallet to gamble.`);
      return;
    }

    if (sendWsEvent) {
      setSpinning(true);
      setWinMessage(null);

      // Update local multiplier state on the server before rolling
      sendWsEvent({
        type: "action",
        data: `arcade_mult_${multiplier}`,
      });

      // Dispatch roll action callback
      setTimeout(() => {
        sendWsEvent({
          type: "action",
          data: `throw_dice_${selectedGame}`,
        });
      }, 150);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm select-none">
      <div className="bg-slate-950 border-2 border-indigo-500/50 rounded-3xl max-w-xl w-full overflow-hidden shadow-[0_0_50px_rgba(99,102,241,0.3)] flex flex-col text-white">
        {/* Neon Header */}
        <header className="px-6 py-4 border-b border-indigo-500/20 bg-indigo-950/20 flex justify-between items-center shadow-lg">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-widest font-mono text-indigo-300">
              Arcade Casino
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="p-6 space-y-6 flex-1">
          {/* Coins balance HUD */}
          <div className="flex items-center justify-between p-4 bg-slate-900/80 border border-indigo-500/20 rounded-2xl">
            <div className="flex items-center gap-2 text-indigo-300 text-sm font-bold">
              <Zap className="w-4 h-4 text-indigo-400" />
              <span>Personal Wallet</span>
            </div>
            <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 px-4 py-1.5 rounded-xl font-bold">
              <Coins className="w-4 h-4 text-amber-500" />
              <span>{userCoins} 🪙</span>
            </div>
          </div>

          {/* Visual Gaming Display Board */}
          <div className="h-44 bg-slate-900 rounded-2xl border-2 border-indigo-500/20 flex flex-col items-center justify-center relative overflow-hidden shadow-inner bg-linear-to-b from-indigo-950/20 to-transparent">
            {selectedGame === "slots" ? (
              <div className="flex gap-4 text-6xl">
                {reels.map((emoji, i) => (
                  <div
                    key={i}
                    className={`p-4 bg-slate-950 rounded-xl border border-indigo-500/10 ${spinning ? "animate-bounce" : ""}`}
                    style={{ animationDelay: `${i * 150}ms` }}
                  >
                    {emoji}
                  </div>
                ))}
              </div>
            ) : (
              <div
                className={`text-7xl ${spinning ? "animate-spin-slow" : ""}`}
              >
                {rollValue !== null
                  ? gameDef.id === "dice"
                    ? ["🎲", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][rollValue] || "🎲"
                    : gameDef.icon
                  : gameDef.icon}
              </div>
            )}

            {/* Results feedback banner */}
            {winMessage && (
              <div className="absolute inset-x-0 bottom-0 py-2.5 bg-indigo-500/20 border-t border-indigo-500/20 text-center text-xs font-bold font-mono tracking-wide">
                {winMessage}
              </div>
            )}
            {!winMessage && rollValue !== null && !spinning && (
              <div className="absolute inset-x-0 bottom-0 py-2.5 bg-slate-950/50 text-center text-xs font-mono text-slate-400">
                Score value: {rollValue}
              </div>
            )}
          </div>

          {/* Games Selection Carousel */}
          <div className="grid grid-cols-4 gap-2">
            {ARCADE_GAMES.map((game) => (
              <button
                key={game.id}
                disabled={spinning}
                onClick={() => {
                  setSelectedGame(game.id);
                  setRollValue(null);
                  setWinMessage(null);
                }}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-50 ${
                  selectedGame === game.id
                    ? "bg-indigo-500/20 border-indigo-500 text-indigo-300"
                    : "border-slate-800 bg-slate-900/50 hover:bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                <span className="text-xl">{game.icon}</span>
                <span className="text-[10px] font-black uppercase font-mono tracking-wider truncate max-w-full">
                  {game.id}
                </span>
              </button>
            ))}
          </div>

          {/* Selector Description */}
          <p className="text-xs text-slate-400 leading-normal italic text-center px-4">
            "{gameDef.desc}"
          </p>

          {/* Multiplier Selector HUD */}
          <div className="flex items-center justify-between p-3.5 bg-slate-900/40 border border-slate-800 rounded-2xl">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
              Wager Multiplier
            </span>
            <div className="flex gap-1.5">
              {[1, 2, 5, 10].map((mult) => (
                <button
                  key={mult}
                  disabled={spinning}
                  onClick={() => {
                    setMultiplier(mult);
                    setRollValue(null);
                    setWinMessage(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    multiplier === mult
                      ? "bg-indigo-500 border-indigo-400 text-white"
                      : "border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900"
                  }`}
                >
                  {mult}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="p-6 border-t border-slate-900 bg-slate-950 flex items-center justify-between">
          <div className="text-left">
            <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider font-mono">
              Wager Cost
            </span>
            <span className="text-lg font-black text-indigo-400">
              {scaledCost} 🪙
            </span>
          </div>

          <button
            onClick={handlePlaceWager}
            disabled={spinning}
            className="inline-flex items-center justify-center gap-2 py-3.5 px-8 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm tracking-wide shadow-lg transition-all disabled:opacity-50 cursor-pointer"
          >
            {spinning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Rolling...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Spin reels / Roll dice</span>
              </>
            )}
          </button>
        </footer>
      </div>
    </div>
  );
}

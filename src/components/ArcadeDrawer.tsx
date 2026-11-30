import { Coins, ShieldAlert, Users } from "lucide-react";

interface ArcadeDrawerProps {
  multiplier: number;
  setMultiplier: (mult: number) => void;
  allowSingleplayer: boolean;
  handlePlayArcadeGame: (gameId: string) => void;
  activeRoom: string | null; // 🎯 NEW: Room ID context
  sendWsEvent?: (payload: any) => void; // 🎯 NEW: Action dispatcher
}

const SINGLEPLAYER_GAMES = [
  { id: "dice", name: "Classic Dice", cost: 2, icon: "🎲" },
  { id: "darts", name: "High Darts", cost: 2, icon: "🎯" },
  { id: "hoops", name: "Basketball", cost: 4, icon: "🏀" },
  { id: "goal", name: "Penalty Kick", cost: 4, icon: "⚽" },
  { id: "bowling", name: "Bowling Strike", cost: 4, icon: "🎳" },
  { id: "slots", name: "Retro Slots", cost: 6, icon: "🎰" },
];

export default function ArcadeDrawer({
  multiplier,
  setMultiplier,
  allowSingleplayer,
  handlePlayArcadeGame,
  activeRoom,
  sendWsEvent,
}: ArcadeDrawerProps) {
  const isGroup = activeRoom !== null;
  const isNsfw = activeRoom?.includes("nsfw");

  // Room actions without a room suffix (spin the bottle, polls).
  const handleRoomAction = (data: string) => {
    if (!sendWsEvent || !activeRoom) return;
    sendWsEvent({ type: "action", data, callbackId: "0" });
  };

  // Dispatch multiplayer lobby inits to the server natively
  const handleHostMultiplayer = (gamePrefix: string) => {
    if (!sendWsEvent || !activeRoom) return;

    sendWsEvent({
      type: "action",
      data: `${gamePrefix}_${activeRoom}`,
      callbackId: "0",
    });
  };

  return (
    <div className="bg-slate-900 border-b border-indigo-500/20 text-white p-6 shadow-xl flex-shrink-0 z-20 transition-all duration-300 relative space-y-6">
      <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-6 items-center justify-between">
        {/* Multiplier Setup */}
        <div className="w-full md:w-56 space-y-3.5 flex-shrink-0">
          <div>
            <h3 className="font-bold text-sm text-indigo-300 flex items-center gap-2">
              <Coins className="w-4 h-4 text-indigo-400" />
              Arcade Multiplier
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Scales the bet cost and the payout proportional.
            </p>
          </div>

          <div className="flex gap-1.5 w-full">
            {[1, 2, 5, 10].map((mult) => (
              <button
                key={mult}
                onClick={() => setMultiplier(mult)}
                className="flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800"
                style={
                  multiplier === mult
                    ? {
                        backgroundColor: "#f59e0b",
                        borderColor: "#fbbf24",
                        color: "#ffffff",
                      }
                    : {}
                }
              >
                {mult}x
              </button>
            ))}
          </div>
        </div>

        {/* Game Grid with Safety Gate */}
        <div className="flex-1 w-full relative">
          {!allowSingleplayer && (
            <div className="absolute inset-0 bg-slate-950/85 z-10 rounded-2xl flex flex-col items-center justify-center p-4 text-center border border-red-500/20 shadow-inner">
              <ShieldAlert className="w-8 h-8 text-red-500 mb-1 animate-pulse" />
              <h4 className="font-bold text-red-400 text-xs uppercase tracking-wider">
                Singleplayer Disabled
              </h4>
              <p className="text-[10px] text-slate-400 mt-1 max-w-xs leading-normal">
                This room is moderated. Lobbies only allow gambling in 🎰{" "}
                <b>Casino Lobbies</b>!
              </p>
            </div>
          )}

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {SINGLEPLAYER_GAMES.map((game) => (
              <button
                key={game.id}
                disabled={!allowSingleplayer}
                onClick={() => handlePlayArcadeGame(game.id)}
                className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex flex-col items-center justify-center text-center gap-1 cursor-pointer transition-all duration-200 hover:scale-[1.03] hover:border-indigo-500/50 hover:bg-slate-900 group disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <span className="text-2xl group-hover:animate-bounce">
                  {game.icon}
                </span>
                <span className="text-[10px] font-black uppercase font-mono tracking-wider truncate max-w-full text-indigo-300">
                  {game.name.split(" ")[0]}
                </span>
                <span className="text-[9px] text-slate-400 font-semibold font-mono">
                  Cost: {game.cost * multiplier}🪙
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* With the room: spin the bottle, polls, the betting vault */}
      {isGroup && (
        <div className="max-w-4xl mx-auto pt-4 border-t border-slate-800 space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-widest font-mono text-indigo-300">🎉 With the room</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { title: "Spin the bottle 🍾", text: "Truth or dare for whoever it lands on (2 🪙)", data: "game_spin" },
              { title: "Create a poll 📊", text: "Ask the room; results update live", data: "poll_init" },
              { title: "Betting vault 🏆", text: "Open a pool or place a bet on what's open", data: `bet_init_${activeRoom}` },
            ].map((a) => (
              <div key={a.data} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between gap-3 shadow-md">
                <div className="space-y-0.5 min-w-0">
                  <h4 className="text-sm font-bold text-slate-200">{a.title}</h4>
                  <p className="text-[10px] text-slate-500">{a.text}</p>
                </div>
                <button
                  onClick={() => handleRoomAction(a.data)}
                  className="py-1.5 px-3.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md flex-shrink-0"
                >
                  {a.data === "game_spin" ? "Spin" : "Open"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 👥 NEW: Multiplayer Host Panel (Visible in Group Rooms) */}
      {isGroup && (
        <div className="max-w-4xl mx-auto pt-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-indigo-300">
            <Users className="w-4 h-4 text-indigo-400" />
            <h3 className="font-bold text-xs uppercase tracking-widest font-mono">
              👥 Host Multiplayer Party Games
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Werewolf Module */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between shadow-md">
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-slate-200">
                  Host Werewolf 🐺
                </h4>
                <p className="text-[10px] text-slate-500">
                  Deception and deduction party game (4+ players)
                </p>
              </div>
              <button
                onClick={() =>
                  handleHostMultiplayer(isNsfw ? "ww_init_nsfw" : "ww_init_sfw")
                }
                className="py-1.5 px-3.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md"
              >
                Host
              </button>
            </div>

            {/* Poker Module */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between shadow-md">
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-slate-200">
                  Texas Hold'em 🃏
                </h4>
                <p className="text-[10px] text-slate-500">
                  Classic multiplayer poker stacks (2-6 players)
                </p>
              </div>
              <button
                onClick={() => handleHostMultiplayer("poker_init")}
                className="py-1.5 px-3.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md"
              >
                Host
              </button>
            </div>

            {/* Masquerade Module */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between shadow-md">
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-slate-200">
                  The Masquerade 🎭
                </h4>
                <p className="text-[10px] text-slate-500">
                  Identity-swapping guessing game (3-6 players)
                </p>
              </div>
              <button
                onClick={() => handleHostMultiplayer("masq_init")}
                className="py-1.5 px-3.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md"
              >
                Host
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

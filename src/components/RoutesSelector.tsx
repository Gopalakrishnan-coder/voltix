import React from 'react';
import { BusRoute } from '../types';
import { BUS_STOPS } from '../utils/gameData';
import { Compass, Play, ShieldAlert, Navigation, Landmark } from 'lucide-react';

interface RoutesSelectorProps {
  routes: BusRoute[];
  cash: number;
  onUnlockRoute: (routeId: string, cost: number) => void;
  onSelectRouteToDrive: (route: BusRoute) => void;
}

export default function RoutesSelector({
  routes,
  cash,
  onUnlockRoute,
  onSelectRouteToDrive,
}: RoutesSelectorProps) {

  // Get difficulty color style
  const getDifficultyPill = (difficulty: 'Easy' | 'Medium' | 'Hard') => {
    switch (difficulty) {
      case 'Easy':
        return 'bg-green-500/10 border-green-500/30 text-green-400';
      case 'Medium':
        return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
      case 'Hard':
        return 'bg-rose-500/10 border-rose-500/30 text-rose-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Upper summary banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">Transit Grid & Dispatch Boards</h2>
          <p className="text-xs text-slate-400 mt-1">
            Dispatch routes to pilot vehicles yourself and unlock larger cross-city loops.
          </p>
        </div>
        <div className="bg-slate-950/60 px-4 py-2 rounded-xl border border-slate-800 font-mono text-xs text-slate-400">
          Corporate Budget: <strong className="text-green-400 font-bold font-mono">${cash.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
        </div>
      </div>

      {/* Grid of routes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {routes.map(route => {
          const isUnlocked = route.unlocked;
          const canAfford = cash >= route.unlockCost;
          
          return (
            <div
              key={route.id}
              className={`rounded-2xl border p-5 transition flex flex-col justify-between ${
                isUnlocked
                  ? 'bg-slate-900 border-slate-800 hover:border-slate-700/80 shadow'
                  : 'bg-slate-900/60 border-slate-950/60 saturate-75 opacity-90'
              }`}
            >
              <div>
                {/* Header: Route Name & Difficulty */}
                <div className="flex items-start justify-between border-b border-slate-800/60 pb-3 mb-4">
                  <div>
                    <h4 className="font-extrabold text-white text-base tracking-tight">{route.name}</h4>
                    <span className="text-[10px] font-semibold text-slate-500 font-mono uppercase tracking-wider block mt-0.5">
                      {route.stopIds.length} stops scheduled
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${getDifficultyPill(route.difficulty)}`}>
                    {route.difficulty}
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-400 leading-relaxed mb-4 min-h-[40px]">
                  {route.description}
                </p>

                {/* Stops visual Timeline */}
                <div className="space-y-2 mb-6">
                  <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-widest block mb-1">
                    Route Waypoints
                  </span>
                  
                  <div className="relative pl-5 space-y-3">
                    {/* Visual dashed vertical connector line */}
                    <div className="absolute top-1.5 left-2 bottom-1.5 w-0.5 border-l border-dashed border-slate-800" />

                    {route.stopIds.map((stopId, idx) => {
                      const stopDetail = BUS_STOPS.find(s => s.id === stopId);
                      const isLast = idx === route.stopIds.length - 1;
                      const isFirst = idx === 0;

                      return (
                        <div key={stopId} className="flex items-center gap-2.5 text-xs">
                          {/* Circle indicator */}
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 z-10`}
                            style={{
                              borderColor: stopDetail?.color || '#3B82F6',
                              backgroundColor: '#0F172A',
                            }}
                          >
                            <span className="text-[7px] font-bold text-white">{idx + 1}</span>
                          </div>
                          
                          {/* Name */}
                          <div className="text-slate-300 font-medium">
                            {stopDetail?.name || 'Unknown stop'}{' '}
                            {isFirst && <span className="text-[9px] text-amber-500 font-bold font-mono">(START)</span>}
                            {isLast && <span className="text-[9px] text-emerald-500 font-bold font-mono">(TERMINUS)</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Action: Select or Purchase */}
              <div className="pt-4 border-t border-slate-850/60 mt-4">
                {isUnlocked ? (
                  <button
                    onClick={() => onSelectRouteToDrive(route)}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 hover:scale-[1.02] text-white font-extrabold text-xs tracking-wider transition-all shadow flex items-center justify-center gap-1.5 select-none cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-white text-white" /> PILOT CABIN & DRIVE
                  </button>
                ) : (
                  <button
                    onClick={() => onUnlockRoute(route.id, route.unlockCost)}
                    disabled={!canAfford}
                    className={`w-full py-2.5 rounded-xl text-xs font-black font-mono transition-all shadow flex items-center justify-center gap-1.5 cursor-pointer ${
                      canAfford
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 hover:scale-[1.02]'
                        : 'bg-slate-850 text-slate-500 border border-slate-800/40 cursor-not-allowed'
                    }`}
                  >
                    🔐 Unlock Transit Permit (${route.unlockCost.toLocaleString()})
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

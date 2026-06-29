import React from 'react';
import { GameStats, Driver, Bus } from '../types';
import { TrendingUp, Users, ShieldAlert, Award, FileText, Landmark, RotateCcw, Flame, CheckCircle, Zap } from 'lucide-react';

interface OfficeProps {
  cash: number;
  stats: GameStats;
  drivers: Driver[];
  fleet: Bus[];
  driverLogs: string[];
  onClearProgress: () => void;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  metric: (cash: number, stats: GameStats, fleetSize: number, driversCount: number) => boolean;
  reward: string;
  category: 'fleet' | 'cash' | 'passengers';
}

const MILESTONES: Achievement[] = [
  {
    id: 'ach_1',
    title: 'Transit Entrepreneur',
    description: 'Amass over $5,000 in corporate cash reserves',
    metric: (cash) => cash >= 5000,
    reward: 'Unlocked Electric chargers discount',
    category: 'cash'
  },
  {
    id: 'ach_2',
    title: 'Fleet Commander',
    description: 'Own 3 or more buses in your corporate fleet',
    metric: (_, __, fleetSize) => fleetSize >= 3,
    reward: 'Garage mechanics fee reduced by 15%',
    category: 'fleet'
  },
  {
    id: 'ach_3',
    title: 'City Lifeline',
    description: 'Safely deliver 50 passengers to their destinations',
    metric: (_, stats) => stats.totalPassengersDelivered >= 50,
    reward: 'Base ticket fares increased by 10%',
    category: 'passengers'
  },
  {
    id: 'ach_4',
    title: 'Job Creator',
    description: 'Hire 3 or more expert drivers for autonomous routes',
    metric: (_, __, ___, driversCount) => driversCount >= 3,
    reward: 'Hired driver speed penalty reduced',
    category: 'fleet'
  }
];

export default function Office({ cash, stats, drivers, fleet, driverLogs, onClearProgress }: OfficeProps) {
  const hiredCount = drivers.filter(d => d.assignedBusId !== null).length;
  
  return (
    <div className="space-y-6">
      {/* Upper Bento Stats Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Cash Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">Corporate Cash</div>
            <div className="text-3xl font-black text-green-400 font-mono tracking-tight mt-1.5">
              ${cash.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Active cashflow stream
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center text-2xl text-green-400">
            💵
          </div>
        </div>

        {/* Passengers Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">Total Passengers</div>
            <div className="text-3xl font-black text-sky-400 font-mono tracking-tight mt-1.5">
              {stats.totalPassengersDelivered}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              Safely boarded & deboarded
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-2xl text-sky-400">
            👥
          </div>
        </div>

        {/* Fleet Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">Fleet Size</div>
            <div className="text-3xl font-black text-amber-400 font-mono tracking-tight mt-1.5">
              {fleet.filter(b => b.unlocked).length} <span className="text-xs text-slate-500 font-normal">buses</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              {fleet.filter(b => !b.unlocked).length} models locked
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-2xl text-amber-400">
            🚌
          </div>
        </div>

        {/* Efficiency/CO2 Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">CO₂ Reductions</div>
            <div className="text-3xl font-black text-emerald-400 font-mono tracking-tight mt-1.5">
              {Math.round(stats.totalPassengersDelivered * 2.4)} <span className="text-xs font-normal text-slate-500">kg</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-emerald-400" /> Green transport multiplier
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-2xl text-emerald-400">
            🌱
          </div>
        </div>
      </div>

      {/* Main Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Achievements list (2 columns) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md">
          <h3 className="text-base font-bold text-white flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-amber-500 animate-pulse" /> Corporate Milestones & Achievements
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MILESTONES.map(ach => {
              const completed = ach.metric(cash, stats, fleet.filter(b => b.unlocked).length, drivers.filter(d => d.assignedBusId !== null).length);
              return (
                <div
                  key={ach.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between transition ${
                    completed
                      ? 'bg-emerald-500/5 border-emerald-500/30 text-emerald-100'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold font-mono text-slate-500 uppercase">
                        Category: {ach.category}
                      </span>
                      {completed && <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </div>
                    <h4 className={`font-bold mt-1 ${completed ? 'text-emerald-300' : 'text-white'}`}>
                      {ach.title}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {ach.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-2.5 border-t border-slate-800/40 text-[10px] font-mono text-slate-400">
                    <span className="font-semibold text-amber-400">Perk:</span> {ach.reward}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live background logs column */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md flex flex-col">
          <h3 className="text-base font-bold text-white flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-sky-500" /> Automated Driver Activity Logs
          </h3>
          <div className="flex-1 bg-slate-950 border border-slate-850 rounded-xl p-4 overflow-y-auto max-h-[350px] font-mono text-xs space-y-2.5">
            {driverLogs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center text-[11px] py-12">
                <span>📋 Logs Empty</span>
                <p className="max-w-[200px] mt-1.5 text-slate-600">Assign hired drivers to routes in the "Drivers" tab to start automated route runs!</p>
              </div>
            ) : (
              driverLogs.map((log, idx) => (
                <div key={idx} className="border-l-2 border-sky-500 pl-2 py-0.5 text-slate-300 leading-relaxed text-[11px]">
                  {log}
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Corporate Settings Footer */}
      <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-slate-500 font-mono">
          🚨 WARNING: Resetting will erase all cash, buses, hired drivers, and statistics.
        </div>
        <button
          onClick={() => {
            if (confirm("Are you absolutely sure you want to wipe corporate records? All money and fleet purchases will be lost.")) {
              onClearProgress();
            }
          }}
          className="px-4 py-2 rounded-lg bg-red-950 hover:bg-red-900 text-red-300 font-semibold border border-red-900/40 text-xs transition flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Game Records
        </button>
      </div>

    </div>
  );
}

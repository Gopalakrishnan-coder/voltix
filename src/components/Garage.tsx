import React from 'react';
import { Bus } from '../types';
import { Shield, Sparkles, BatteryCharging, Wrench, Circle, Check } from 'lucide-react';

interface GarageProps {
  fleet: Bus[];
  activeBusId: string;
  cash: number;
  onBuyBus: (busId: string, price: number) => void;
  onSelectBus: (busId: string) => void;
  onQuickRepair: (busId: string) => void;
  onQuickRefuel: (busId: string) => void;
  onPaintBus: (busId: string, color: string) => void;
}

const PAINT_PALETTE = [
  { name: 'Classic Gold', hex: '#EAB308' }, // Yellow 500
  { name: 'Eco Emerald', hex: '#22C55E' }, // Green 500
  { name: 'Metro Crimson', hex: '#EF4444' }, // Red 500
  { name: 'Skyline Azure', hex: '#3B82F6' }, // Blue 500
  { name: 'Cyber Magenta', hex: '#EC4899' }, // Pink 500
  { name: 'Tangerine Dream', hex: '#F97316' }, // Orange 500
  { name: 'Nightshade Purple', hex: '#8B5CF6' }, // Violet 500
  { name: 'Asphalt Slate', hex: '#475569' }, // Slate 500
];

export default function Garage({
  fleet,
  activeBusId,
  cash,
  onBuyBus,
  onSelectBus,
  onQuickRepair,
  onQuickRefuel,
  onPaintBus,
}: GarageProps) {
  
  const activeBus = fleet.find(b => b.id === activeBusId) || fleet[0];

  return (
    <div className="space-y-6">
      {/* Intro Header banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 border border-slate-800 rounded-2xl p-6 shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">Garage & Fleet Maintenance Center</h2>
          <p className="text-xs text-slate-400 mt-1">
            Purchase cutting-edge heavy transit vehicles, paint your active bus, or perform routine maintenance.
          </p>
        </div>
        <div className="bg-slate-950/60 px-4 py-2 rounded-xl border border-slate-800 font-mono text-sm text-green-400 font-bold">
          Cash Reserves: ${cash.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </div>
      </div>

      {/* Main split: Bus catalog and Quick paint customizer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Fleet Catalog (2 columns) */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-slate-400 mb-2">
            Heavy Vehicle Catalog
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fleet.map(bus => {
              const isSelected = bus.id === activeBusId;
              const canAfford = cash >= bus.price;
              
              return (
                <div
                  key={bus.id}
                  className={`rounded-2xl border p-5 transition flex flex-col justify-between ${
                    isSelected
                      ? 'bg-slate-900/60 border-sky-500 shadow-sky-500/5 shadow-md'
                      : 'bg-slate-900 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div>
                    {/* Header: Name and Type pill */}
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-extrabold text-white text-base">{bus.name}</h4>
                        <span className="text-[10px] font-semibold text-slate-500 uppercase font-mono tracking-wider">
                          Type: {bus.type.replace('_', ' ')}
                        </span>
                      </div>
                      <div
                        className="w-8 h-8 rounded-full border border-slate-700 flex items-center justify-center text-lg"
                        style={{ backgroundColor: `${bus.color}20`, color: bus.color }}
                      >
                        🚌
                      </div>
                    </div>

                    {/* Stats comparison progress bars */}
                    <div className="mt-4 space-y-2 font-mono text-[11px]">
                      {/* Passenger capacity */}
                      <div>
                        <div className="flex justify-between text-slate-400 mb-0.5">
                          <span>Passenger Capacity</span>
                          <span className="text-white font-bold">{bus.capacity} riders</span>
                        </div>
                        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-sky-500 h-full rounded-full" style={{ width: `${(bus.capacity / 90) * 100}%` }} />
                        </div>
                      </div>

                      {/* Engine Speed */}
                      <div>
                        <div className="flex justify-between text-slate-400 mb-0.5">
                          <span>Engine Power (Speed)</span>
                          <span className="text-white font-bold">{Math.round(bus.speed * 15)} mph</span>
                        </div>
                        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-amber-500 h-full rounded-full" style={{ width: `${(bus.speed / 4.5) * 100}%` }} />
                        </div>
                      </div>

                      {/* Handling */}
                      <div>
                        <div className="flex justify-between text-slate-400 mb-0.5">
                          <span>Braking / Steering handling</span>
                          <span className="text-white font-bold">{Math.round(bus.handling * 1000)} pt</span>
                        </div>
                        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-pink-500 h-full rounded-full" style={{ width: `${(bus.handling / 0.08) * 100}%` }} />
                        </div>
                      </div>

                      {/* Efficiency */}
                      <div>
                        <div className="flex justify-between text-slate-400 mb-0.5">
                          <span>Fuel Consumption Rate</span>
                          <span className="text-white font-bold">{(bus.efficiency * 100).toFixed(1)}L/tick</span>
                        </div>
                        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          {/* Invert percentage since lower efficiency value is better */}
                          <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${Math.max(15, 100 - (bus.efficiency / 0.3) * 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Buttons controls */}
                  <div className="mt-5 pt-4 border-t border-slate-800/60 flex items-center gap-2">
                    {bus.unlocked ? (
                      <>
                        <button
                          onClick={() => onSelectBus(bus.id)}
                          disabled={isSelected}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold font-mono transition shadow select-none cursor-pointer ${
                            isSelected
                              ? 'bg-sky-500/10 border border-sky-500 text-sky-400'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                          }`}
                        >
                          {isSelected ? '✓ Active Cabin selected' : 'Steer Active Bus'}
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => onBuyBus(bus.id, bus.price)}
                        disabled={!canAfford}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-black font-mono transition shadow flex items-center justify-center gap-1.5 cursor-pointer ${
                          canAfford
                            ? 'bg-green-500 hover:bg-green-400 text-slate-950'
                            : 'bg-slate-850 text-slate-500 border border-slate-800/40 cursor-not-allowed'
                        }`}
                      >
                        🛒 Unlock Model (${bus.price.toLocaleString()})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Customization Paint Booth & Maintenance */}
        <div className="space-y-6 flex flex-col justify-between">
          
          {/* Paint customized colors */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
            <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-slate-400 border-b border-slate-800 pb-2 mb-3.5 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" /> Paint Booth Color Customizer
            </h3>

            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Apply a glossy enamel coat to your currently active vehicle (<strong className="text-white">{activeBus.name}</strong>).
            </p>

            <div className="grid grid-cols-4 gap-2.5">
              {PAINT_PALETTE.map(paint => {
                const isActiveColor = activeBus.color === paint.hex;
                return (
                  <button
                    key={paint.name}
                    onClick={() => onPaintBus(activeBus.id, paint.hex)}
                    title={paint.name}
                    className={`h-11 rounded-xl border relative flex items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95`}
                    style={{
                      backgroundColor: paint.hex,
                      borderColor: isActiveColor ? '#FFFFFF' : 'transparent',
                    }}
                  >
                    {isActiveColor && (
                      <div className="absolute inset-0 bg-slate-950/25 rounded-xl flex items-center justify-center">
                        <Check className="w-4 h-4 text-white drop-shadow-md stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 p-3 rounded-xl bg-slate-950 text-slate-400 font-mono text-[10px] text-center border border-slate-850">
              Active Enamel Hex: <span className="text-sky-400 font-bold">{activeBus.color}</span>
            </div>
          </div>

          {/* Maintenance Deck */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md flex-1 flex flex-col justify-between mt-0">
            <div>
              <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-slate-400 border-b border-slate-800 pb-2 mb-3.5 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-emerald-400" /> Garage Maintenance Deck
              </h3>

              <div className="space-y-4">
                {/* Active Bus Condition */}
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-400">Current Durability</span>
                    <span className="text-emerald-400">{activeBus.condition}%</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${activeBus.condition}%` }} />
                  </div>
                </div>

                {/* Active Bus Fuel */}
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-400">Tank Fuel / Battery Capacity</span>
                    <span className="text-amber-400">{Math.round(activeBus.fuel)}%</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full" style={{ width: `${activeBus.fuel}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Service buttons */}
            <div className="grid grid-cols-2 gap-3 mt-6">
              <button
                onClick={() => onQuickRepair(activeBus.id)}
                disabled={activeBus.condition >= 100 || cash < activeBus.repairCost}
                className={`py-2 rounded-xl text-xs font-bold font-mono border transition flex flex-col items-center justify-center gap-1 cursor-pointer select-none ${
                  activeBus.condition >= 100
                    ? 'bg-slate-850 border-slate-800 text-slate-600 cursor-not-allowed'
                    : cash < activeBus.repairCost
                    ? 'bg-red-950/10 border-red-900/30 text-red-500/60 cursor-not-allowed'
                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>Overhaul Repair</span>
                <span className="text-[9px] text-slate-400">${activeBus.repairCost}</span>
              </button>

              <button
                onClick={() => onQuickRefuel(activeBus.id)}
                disabled={activeBus.fuel >= 100 || cash < 30}
                className={`py-2 rounded-xl text-xs font-bold font-mono border transition flex flex-col items-center justify-center gap-1 cursor-pointer select-none ${
                  activeBus.fuel >= 100
                    ? 'bg-slate-850 border-slate-800 text-slate-600 cursor-not-allowed'
                    : cash < 30
                    ? 'bg-red-950/10 border-red-900/30 text-red-500/60 cursor-not-allowed'
                    : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/40 text-amber-400'
                }`}
              >
                <BatteryCharging className="w-4 h-4" />
                <span>Refuel Battery</span>
                <span className="text-[9px] text-slate-400">$30</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

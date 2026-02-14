import React from 'react';
import { Player, ViewState } from './types';
import { Zap, Shield, Database, Crosshair, Star, LogOut, User } from 'lucide-react';

interface HeaderProps {
  player: Player;
  currentView: ViewState;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ player, currentView, onLogout }) => {
  return (
    <header className="fixed top-0 left-0 right-0 h-20 bg-black/90 backdrop-blur-md border-b border-slate-800 flex flex-col justify-between px-4 py-2 z-50 shadow-lg">
      <div className="flex items-start justify-between w-full">
        <div className="flex items-center gap-3">
          <div className="bg-slate-800 p-1.5 rounded-full border border-slate-600">
             <User size={16} className="text-blue-400" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-display text-white tracking-wide">{player.username}</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-mono">LVL {player.level}</span>
              <div className="h-1 w-12 bg-slate-800 rounded-full">
                <div className="h-full bg-yellow-500 rounded-full" style={{ width: `${(player.xp % 1000) / 10}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-yellow-400 font-bold font-display text-lg bg-yellow-900/10 px-3 py-1 rounded border border-yellow-500/20">
            <span className="text-sm">$</span>
            <span>{player.credits.toLocaleString()}</span>
          </div>
          <button onClick={onLogout} className="text-slate-500 hover:text-red-400 transition-colors" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center text-xs font-mono w-full pt-1 border-t border-slate-800/50 mt-1">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-red-400">
             <HeartIcon val={player.ship.hullCurrent} max={player.ship.hullMax} />
          </div>
          <div className="flex items-center gap-1.5 text-blue-400">
            <ShieldIcon val={player.ship.shieldCurrent} max={player.ship.shieldMax} />
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400">
            <FuelIcon val={player.ship.fuelCurrent} max={player.ship.fuelMax} />
          </div>
        </div>
        <span className="text-[10px] text-slate-600 uppercase">{player.ship.name}</span>
      </div>
    </header>
  );
};

const HeartIcon = ({ val, max }: {val: number, max: number}) => (
  <div className="flex items-center gap-1" title="Hull">
    <Crosshair size={12} />
    <span>{Math.round((val/max)*100)}%</span>
  </div>
);
const ShieldIcon = ({ val, max }: {val: number, max: number}) => (
  <div className="flex items-center gap-1" title="Shields">
    <Shield size={12} />
    <span>{Math.round((val/max)*100)}%</span>
  </div>
);
const FuelIcon = ({ val, max }: {val: number, max: number}) => (
  <div className="flex items-center gap-1" title="Fuel">
    <Zap size={12} />
    <span>{Math.round((val/max)*100)}%</span>
  </div>
);

interface NavProps {
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
  disabled?: boolean;
}

export const BottomNav: React.FC<NavProps> = ({ currentView, onNavigate, disabled }) => {
  const items = [
    { view: ViewState.ORBIT, icon: Star, label: 'Orbit' },
    { view: ViewState.NAVIGATION, icon: Zap, label: 'Travel' },
    { view: ViewState.MARKET, icon: Database, label: 'Trade' },
    { view: ViewState.MISSIONS, icon: Crosshair, label: 'Ops' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-black/95 backdrop-blur-lg border-t border-slate-800 flex justify-around items-center z-50">
      {items.map((item) => (
        <button
          key={item.view}
          disabled={disabled}
          onClick={() => onNavigate(item.view)}
          className={`flex flex-col items-center justify-center w-full h-full transition-colors ${
            currentView === item.view 
              ? 'text-blue-400 border-t-2 border-blue-400 bg-blue-500/10' 
              : 'text-slate-500 hover:text-slate-300'
          } ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
        >
          <item.icon size={20} />
          <span className="text-[10px] uppercase font-bold mt-1 tracking-wider">{item.label}</span>
        </button>
      ))}
    </nav>
  );
};
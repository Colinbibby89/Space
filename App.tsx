import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  ViewState, Player, System, Ship, Mission, CombatState, 
  InventoryItem, MarketEntry, MiningOperation 
} from './types';
import { INITIAL_SYSTEMS, ITEMS, SHIPS, generateMarket, BANK_RATES } from './constants';
import { generateMissions, generateSystemLore } from './gameUtils';
import { StarField } from './StarField';
import { Header, BottomNav } from './Layout';
import { Button } from './Button';
import { AuthScreen } from './AuthScreen';
import { 
  User, MapPin, Box, ShieldAlert, Crosshair, 
  ChevronRight, Rocket, TrendingUp, RefreshCw,
  Zap, Database, Shield, LocateFixed,
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight, X,
  Wrench, CheckCircle, AlertTriangle, Factory, Sprout, TestTube,
  Swords, Droplet, Gem, Cpu, CircleDollarSign, Landmark, Wallet,
  Coins, CreditCard, Pickaxe, Hammer, Timer, Skull, Radio
} from 'lucide-react';

// --- GAME SESSION COMPONENT ---
// This contains the entire game logic, isolated per user session.

interface GameSessionProps {
  username: string;
  onLogout: () => void;
}

const GameSession: React.FC<GameSessionProps> = ({ username, onLogout }) => {
  // --- STATE ---
  const [view, setView] = useState<ViewState>(ViewState.ORBIT);
  
  // Initialize State from LocalStorage (User Specific)
  const [systems, setSystems] = useState<System[]>(() => {
    const saved = localStorage.getItem(`st_systems_${username}`);
    return saved ? JSON.parse(saved) : INITIAL_SYSTEMS;
  });
  
  const [player, setPlayer] = useState<Player>(() => {
    const saved = localStorage.getItem(`st_player_${username}`);
    if (saved) {
       const parsed = JSON.parse(saved);
       // Migration: Ensure username is set
       if (!parsed.username) parsed.username = username;
       if (!parsed.visitedSystems) parsed.visitedSystems = ['sol'];
       if (!parsed.explorationData) parsed.explorationData = [];
       return parsed;
    }
    return {
      username: username,
      credits: 1000,
      xp: 0,
      level: 1,
      ship: { ...SHIPS[0] }, 
      inventory: [],
      currentSystemId: 'sol',
      missionsCompleted: 0,
      hasInsurance: false,
      bank: {
        balance: 0,
        loan: 0,
        lastInterestTime: Date.now(),
        lastLoanPaymentTime: Date.now()
      },
      activeMining: null,
      visitedSystems: ['sol'],
      explorationData: []
    };
  });

  const [availableMissions, setAvailableMissions] = useState<Mission[]>([]);
  const [combatState, setCombatState] = useState<CombatState | null>(null);
  const [logs, setLogs] = useState<string[]>([`Welcome back, Commander ${username}.`]);
  
  // Travel Timer State
  const [travelState, setTravelState] = useState<{
    targetSystemId: string;
    startTime: number;
    duration: number;
    distance: number;
  } | null>(null);
  const [currentTime, setCurrentTime] = useState(Date.now());
  
  // Map Selection State
  const [previewSystem, setPreviewSystem] = useState<System | null>(null);

  // Navigation Map Ref
  const mapRef = useRef<HTMLDivElement>(null);

  // Derived State
  const currentSystem = systems.find(s => s.id === player.currentSystemId) || systems[0];

  // Constants
  const MINING_DURATION = 10 * 60 * 1000; // 10 minutes

  // --- HELPERS ---

  const formatTime = (ms: number) => {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  };

  const getSpecIcon = (spec: string) => {
    switch(spec) {
      case 'AGRICULTURAL': return <Sprout size={16} className="text-green-400" />;
      case 'MINING': return <Gem size={16} className="text-amber-400" />;
      case 'INDUSTRIAL': return <Factory size={16} className="text-orange-400" />;
      case 'TECH': return <Cpu size={16} className="text-blue-400" />;
      case 'MEDICAL': return <TestTube size={16} className="text-red-300" />;
      case 'MILITARY': return <Swords size={16} className="text-red-500" />;
      case 'REFINERY': return <Droplet size={16} className="text-purple-400" />;
      case 'LUXURY': return <CircleDollarSign size={16} className="text-yellow-300" />;
      default: return <Box size={16} className="text-slate-400" />;
    }
  };

  const getThreatLevel = (sys: System) => {
    let threat = 6 - sys.techLevel; 
    if (['MINING', 'REFINERY', 'INDUSTRIAL'].includes(sys.specialization)) threat += 1;
    if (['MILITARY', 'LUXURY'].includes(sys.specialization)) threat -= 1;
    return Math.max(1, Math.min(5, threat));
  };

  const getThreatColor = (level: number) => {
      if (level >= 5) return 'text-red-600';
      if (level === 4) return 'text-red-400';
      if (level === 3) return 'text-amber-400';
      if (level === 2) return 'text-yellow-200';
      return 'text-emerald-400';
  };

  const getThreatLabel = (level: number) => {
      if (level >= 5) return 'EXTREME';
      if (level === 4) return 'HIGH';
      if (level === 3) return 'MODERATE';
      if (level === 2) return 'LOW';
      return 'SAFE';
  };

  // --- PERSISTENCE ---
  useEffect(() => {
    localStorage.setItem(`st_player_${username}`, JSON.stringify(player));
  }, [player, username]);

  useEffect(() => {
    localStorage.setItem(`st_systems_${username}`, JSON.stringify(systems));
  }, [systems, username]);

  // --- ACTIONS ---

  const addLog = (msg: string) => {
    setLogs(prev => [msg, ...prev].slice(0, 50));
  };

  // --- MINING LOGIC ---

  const startMining = () => {
    const charges = player.inventory.find(i => i.itemId === 'mining_charge');
    if (!charges || charges.quantity < 1) {
       addLog("ERROR: Mining Surge Charge required.");
       return;
    }

    const currentCargo = player.inventory.reduce((a, b) => a + b.quantity, 0);
    if (currentCargo >= player.ship.cargoCapacity) {
       addLog("ERROR: Cargo hold full. Cannot mine.");
       return;
    }

    const newInv = player.inventory.map(i => 
       i.itemId === 'mining_charge' ? { ...i, quantity: i.quantity - 1 } : i
    ).filter(i => i.quantity > 0);

    setPlayer(prev => ({
       ...prev,
       inventory: newInv,
       activeMining: {
          startTime: Date.now(),
          duration: MINING_DURATION,
          systemId: currentSystem.id
       }
    }));
    
    addLog("Mining operations initiated. Surge Charge consumed. Estimated cycle time: 10 minutes.");
    setView(ViewState.MINING);
  };

  const completeMining = () => {
     const roll = Math.random();
     if (roll < 0.25) {
        setPlayer(prev => ({ ...prev, activeMining: null }));
        addLog("Mining operations failed. Sensors detected no viable ore. Charge consumed.");
        setView(ViewState.ORBIT);
        return;
     }

     const lootRoll = Math.random();
     let lootId = 'ore_iron';
     if (lootRoll > 0.98) { lootId = 'diamond'; }
     else if (lootRoll > 0.92) { lootId = 'platinum'; }
     else if (lootRoll > 0.80) { lootId = 'gold'; }
     else if (lootRoll > 0.60) { lootId = 'ore_titanium'; }
     else { lootId = 'ore_iron'; }

     const qty = Math.floor(Math.random() * 2) + 1; 

     setPlayer(prev => {
        const existing = prev.inventory.find(i => i.itemId === lootId);
        let newInv;
        if (existing) {
           newInv = prev.inventory.map(i => i.itemId === lootId ? { ...i, quantity: i.quantity + qty } : i);
        } else {
           newInv = [...prev.inventory, { itemId: lootId, quantity: qty, avgCost: 0 }];
        }
        
        return {
           ...prev,
           activeMining: null,
           inventory: newInv,
           xp: prev.xp + (qty * 50)
        };
     });

     const itemName = ITEMS.find(i => i.id === lootId)?.name || lootId;
     addLog(`Mining Complete. Extracted ${qty}x ${itemName}.`);
     setView(ViewState.ORBIT);
  };

  const cancelMining = () => {
     setPlayer(prev => ({ ...prev, activeMining: null }));
     addLog("Mining operation aborted. Charge wasted.");
     setView(ViewState.ORBIT);
  };

  useEffect(() => {
     const checkMining = () => {
        if (player.activeMining) {
           if (Date.now() >= player.activeMining.startTime + player.activeMining.duration) {
              completeMining();
           } else {
              setCurrentTime(Date.now());
           }
        }
     };

     const interval = setInterval(checkMining, 1000);
     if (player.activeMining && Date.now() >= player.activeMining.startTime + player.activeMining.duration) {
        completeMining();
     }
     return () => clearInterval(interval);
  }, [player.activeMining]);


  // --- BANKING LOGIC ---
  useEffect(() => {
    const checkBankingEvents = () => {
      const now = Date.now();
      
      setPlayer(prev => {
        let newBank = { ...prev.bank };
        let newCredits = prev.credits;
        let logsToAdd: string[] = [];

        if (now - newBank.lastInterestTime >= BANK_RATES.INTEREST_INTERVAL) {
          if (newBank.balance > 0) {
            const interest = Math.floor(newBank.balance * BANK_RATES.SAVINGS_INTEREST);
            newBank.balance += interest;
            logsToAdd.push(`Bank: ${interest}cr interest credited to savings.`);
          }
          if (newBank.loan > 0) {
            const interest = Math.ceil(newBank.loan * BANK_RATES.LOAN_INTEREST);
            newBank.loan += interest;
            logsToAdd.push(`Bank: ${interest}cr interest added to loan.`);
          }
          newBank.lastInterestTime = now;
        }

        if (now - newBank.lastLoanPaymentTime >= BANK_RATES.LOAN_PAYMENT_INTERVAL) {
          if (newBank.loan > 0) {
             const paymentAmount = Math.ceil(newBank.loan * BANK_RATES.AUTO_PAYMENT_PERCENT);
             if (newCredits >= paymentAmount) {
               newCredits -= paymentAmount;
               newBank.loan -= paymentAmount;
               logsToAdd.push(`Bank: Auto-payment of ${paymentAmount}cr deducted.`);
             } else if (newCredits > 0) {
               const partial = newCredits;
               newCredits = 0;
               newBank.loan -= partial;
               logsToAdd.push(`Bank: Partial auto-payment of ${partial}cr deducted. Account empty.`);
             } else {
               logsToAdd.push(`Bank: Auto-payment failed. Insufficient funds.`);
             }
          }
          newBank.lastLoanPaymentTime = now;
        }

        if (logsToAdd.length > 0) {
          setLogs(prevLogs => [...logsToAdd, ...prevLogs].slice(0, 50));
        }

        if (newBank.balance !== prev.bank.balance || newBank.loan !== prev.bank.loan || newBank.lastInterestTime !== prev.bank.lastInterestTime || newCredits !== prev.credits) {
          return { ...prev, credits: newCredits, bank: newBank };
        }
        return prev;
      });
    };

    const interval = setInterval(checkBankingEvents, 5000); 
    return () => clearInterval(interval);
  }, []);

  const handleDeposit = (amount: number) => {
    if (player.credits >= amount) {
      setPlayer(prev => ({
        ...prev,
        credits: prev.credits - amount,
        bank: { ...prev.bank, balance: prev.bank.balance + amount }
      }));
      addLog(`Deposited ${amount}cr to savings.`);
    }
  };

  const handleWithdraw = (amount: number) => {
    if (player.bank.balance >= amount) {
      setPlayer(prev => ({
        ...prev,
        credits: prev.credits + amount,
        bank: { ...prev.bank, balance: prev.bank.balance - amount }
      }));
      addLog(`Withdrew ${amount}cr from savings.`);
    }
  };

  const handleTakeLoan = (amount: number) => {
    setPlayer(prev => ({
      ...prev,
      credits: prev.credits + amount,
      bank: { ...prev.bank, loan: prev.bank.loan + amount }
    }));
    addLog(`Loan of ${amount}cr approved. Interest rate: ${(BANK_RATES.LOAN_INTEREST * 100).toFixed(0)}%/hr.`);
  };

  const handlePayLoan = (amount: number) => {
    const payment = Math.min(amount, player.bank.loan);
    if (player.credits >= payment) {
      setPlayer(prev => ({
        ...prev,
        credits: prev.credits - payment,
        bank: { ...prev.bank, loan: prev.bank.loan - payment }
      }));
      addLog(`Repaid ${payment}cr towards loan.`);
    }
  };

  const handleTravel = useCallback((targetSystemId: string) => {
    const targetSystem = systems.find(s => s.id === targetSystemId);
    if (!targetSystem) return;

    const dist = Math.sqrt(
      Math.pow(targetSystem.x - currentSystem.x, 2) + 
      Math.pow(targetSystem.y - currentSystem.y, 2)
    );
    const fuelCost = Math.ceil(dist / 2);

    if (player.ship.fuelCurrent < fuelCost) {
      addLog("WARNING: Insufficient fuel for trajectory.");
      return;
    }

    const BASE_MS_PER_LY = 10000;
    const duration = Math.max(1000, Math.floor((dist * BASE_MS_PER_LY) / player.ship.speed));

    setPlayer(prev => ({
        ...prev,
        ship: { ...prev.ship, fuelCurrent: prev.ship.fuelCurrent - fuelCost }
    }));

    setTravelState({
      targetSystemId,
      startTime: Date.now(),
      duration,
      distance: dist
    });

    const totalSeconds = Math.ceil(duration / 1000);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    const timeStr = m > 0 ? `${m}m ${s}s` : `${s}s`;

    addLog(`Initiating jump to ${targetSystem.name}. Dist: ${dist.toFixed(1)} LY. Est Time: ${timeStr}.`);
    setPreviewSystem(null); 
    
  }, [currentSystem, player.ship.speed, player.ship.fuelCurrent, systems]);

  const completeTravel = useCallback((targetSystemId: string) => {
    const targetSystem = systems.find(s => s.id === targetSystemId);
    if (!targetSystem) return;

    const threatLevel = getThreatLevel(targetSystem);
    const currentCargo = player.inventory.reduce((a, b) => a + b.quantity, 0);
    const cargoRatio = player.ship.cargoCapacity > 0 ? currentCargo / player.ship.cargoCapacity : 0;
    let encounterChance = threatLevel * 0.05 + (cargoRatio * 0.30);
    encounterChance = Math.min(0.70, encounterChance);

    if (Math.random() < encounterChance) {
      const difficulty = Math.max(1, Math.floor(threatLevel + (Math.random() * 2 - 1)));
      startCombat(difficulty);
      if (cargoRatio > 0.5) {
         addLog("WARNING: Pirate scanners detected your valuable cargo!");
      } else {
         addLog(`WARNING: Interdicted by hostiles in ${getThreatLabel(threatLevel)} security zone!`);
      }
      setPlayer(prev => ({ ...prev, currentSystemId: targetSystemId }));
    } else {
      setPlayer(prev => {
        const isNewDiscovery = !prev.visitedSystems.includes(targetSystemId);
        let newExplorationData = [...prev.explorationData];
        let newVisitedSystems = [...prev.visitedSystems];

        if (isNewDiscovery) {
            newVisitedSystems.push(targetSystemId);
            newExplorationData.push(targetSystemId);
            addLog(`System Scan Complete. New astronomical data for ${targetSystem.name} stored in buffer.`);
        }

        return {
          ...prev,
          currentSystemId: targetSystemId,
          visitedSystems: newVisitedSystems,
          explorationData: newExplorationData
        };
      });
      
      refreshMissions(targetSystem.name, player.level);
      
      if (!targetSystem.description) {
         generateSystemLore(targetSystem.name).then(desc => {
           setSystems(prev => prev.map(s => s.id === targetSystemId ? { ...s, description: desc } : s));
         });
      }

      addLog(`Arrived at ${targetSystem.name}.`);
      setView(ViewState.ORBIT);
    }
  }, [player.level, systems, player.inventory, player.ship.cargoCapacity]);

  const completeTravelRef = useRef(completeTravel);
  useEffect(() => { completeTravelRef.current = completeTravel; }, [completeTravel]);

  useEffect(() => {
    let frameId: number;
    if (travelState) {
      const update = () => {
        const now = Date.now();
        setCurrentTime(now);
        if (now - travelState.startTime >= travelState.duration) {
             completeTravelRef.current(travelState.targetSystemId);
             setTravelState(null);
        } else {
             frameId = requestAnimationFrame(update);
        }
      };
      update();
    }
    return () => cancelAnimationFrame(frameId);
  }, [travelState]);

  useEffect(() => {
    if (view === ViewState.NAVIGATION && mapRef.current) {
       setTimeout(() => {
         if (!mapRef.current) return;
         const sys = systems.find(s => s.id === player.currentSystemId);
         if (sys) {
           const mapSize = 2000;
           const containerWidth = mapRef.current.clientWidth;
           const containerHeight = mapRef.current.clientHeight;
           mapRef.current.scrollTo({
             left: (sys.x / 100) * mapSize - containerWidth / 2,
             top: (sys.y / 100) * mapSize - containerHeight / 2,
             behavior: 'smooth'
           });
         }
       }, 100);
    }
  }, [view, player.currentSystemId, systems]);

  useEffect(() => {
     if (player.activeMining && view !== ViewState.MINING) {
        setView(ViewState.MINING);
     }
  }, [player.activeMining, view]);

  const refreshMissions = async (sysName: string, level: number) => {
    try {
      const missions = await generateMissions(sysName, level);
      setAvailableMissions(missions);
    } catch (e) {
      console.error(e);
    }
  };

  const startCombat = (difficulty: number) => {
    setCombatState({
      enemyName: `Pirate Raider Mk.${difficulty}`,
      enemyHullMax: 50 * difficulty,
      enemyHullCurrent: 50 * difficulty,
      enemyAttack: 5 * difficulty,
      reward: 100 * difficulty,
      log: ['Pirate interceptor detected! Weapons hot!'],
      turn: 'PLAYER'
    });
    setView(ViewState.COMBAT);
  };

  const combatAction = (action: 'ATTACK' | 'FLEE' | 'REPAIR') => {
    if (!combatState) return;

    if (action === 'ATTACK') {
      const dmg = player.ship.attack + Math.floor(Math.random() * 5);
      const newEnemyHull = Math.max(0, combatState.enemyHullCurrent - dmg);
      const newLog = [...combatState.log, `You hit for ${dmg} damage.`];

      if (newEnemyHull === 0) {
        setPlayer(prev => ({
          ...prev, credits: prev.credits + combatState.reward, xp: prev.xp + 50
        }));
        addLog(`Victory! Salvaged ${combatState.reward} credits.`);
        setCombatState(null);
        setView(ViewState.ORBIT);
        return;
      }

      const enemyDmg = Math.max(0, combatState.enemyAttack - (player.ship.shieldCurrent > 0 ? 5 : 0));
      let newShield = player.ship.shieldCurrent;
      let newHull = player.ship.hullCurrent;

      if (newShield >= enemyDmg) {
        newShield -= enemyDmg;
        newLog.push(`Enemy lasers absorbed by shields (-${enemyDmg}).`);
      } else {
        const overflow = enemyDmg - newShield;
        newShield = 0;
        newHull -= overflow;
        newLog.push(`Enemy hit your hull for ${overflow} damage!`);
      }

      if (newHull <= 0) {
        if (player.hasInsurance) {
           setPlayer(prev => ({ 
             ...prev, hasInsurance: false, inventory: [], 
             ship: { ...prev.ship, hullCurrent: prev.ship.hullMax, shieldCurrent: prev.ship.shieldMax, fuelCurrent: prev.ship.fuelMax } 
           }));
           addLog("CRITICAL FAILURE! Escape pod activated. Insurance clone deployed. Cargo lost.");
           setCombatState(null);
           setView(ViewState.ORBIT);
           return;
        }
        setPlayer({ ...player, ship: { ...player.ship, hullCurrent: 0 } });
        setView(ViewState.GAME_OVER);
        return;
      }

      setPlayer(prev => ({ ...prev, ship: { ...prev.ship, hullCurrent: newHull, shieldCurrent: newShield } }));
      setCombatState({ ...combatState, enemyHullCurrent: newEnemyHull, log: newLog, turn: 'PLAYER' });
    }
    
    if (action === 'FLEE') {
      if (Math.random() > 0.5) {
        addLog("Emergency jump successful!");
        setCombatState(null);
        setView(ViewState.ORBIT);
      } else {
        setCombatState(prev => prev ? ({ ...prev, log: [...prev.log, "Escape failed! Engine stalled."] }) : null);
        const enemyDmg = combatState.enemyAttack;
        setPlayer(prev => ({ ...prev, ship: { ...prev.ship, hullCurrent: prev.ship.hullCurrent - enemyDmg } }));
      }
    }

    if (action === 'REPAIR') {
       const repairAmount = 20;
       setPlayer(prev => ({ ...prev, ship: { ...prev.ship, hullCurrent: Math.min(prev.ship.hullMax, prev.ship.hullCurrent + repairAmount) } }));
       setCombatState(prev => prev ? ({ ...prev, log: [...prev.log, `Repaired ${repairAmount} hull integrity.`], turn: 'ENEMY' }) : null);
    }
  };

  const buyItem = (entry: MarketEntry) => {
    const cost = entry.price;
    if (player.credits < cost) return;
    if (entry.quantity <= 0) { addLog("Item out of stock!"); return; }
    
    const currentCargo = player.inventory.reduce((acc, i) => acc + i.quantity, 0);
    if (currentCargo >= player.ship.cargoCapacity) { addLog("Cargo hold full!"); return; }

    setPlayer(prev => {
      const existingItem = prev.inventory.find(i => i.itemId === entry.itemId);
      let newInv;
      if (existingItem) {
        const totalValue = (existingItem.avgCost * existingItem.quantity) + cost;
        const newQty = existingItem.quantity + 1;
        newInv = prev.inventory.map(i => i.itemId === entry.itemId ? { ...i, quantity: newQty, avgCost: Math.round(totalValue/newQty) } : i);
      } else {
        newInv = [...prev.inventory, { itemId: entry.itemId, quantity: 1, avgCost: cost }];
      }
      return { ...prev, credits: prev.credits - cost, inventory: newInv };
    });

    setSystems(prev => prev.map(sys => {
      if (sys.id !== player.currentSystemId) return sys;
      return {
        ...sys,
        market: sys.market.map(m => {
          if (m.itemId !== entry.itemId) return m;
          const newPrice = Math.min(m.price * 1.5, Math.ceil(m.price * 1.05));
          return { ...m, price: newPrice, quantity: Math.max(0, m.quantity - 1) };
        })
      };
    }));
  };

  const sellItem = (invItem: InventoryItem) => {
    const marketEntry = currentSystem.market.find(m => m.itemId === invItem.itemId);
    if (!marketEntry) return;

    const salePrice = Math.floor(marketEntry.price * 0.9);
    const profit = salePrice - invItem.avgCost;
    const itemDef = ITEMS.find(i => i.id === invItem.itemId);

    setPlayer(prev => {
      const newInv = prev.inventory.map(i => i.itemId === invItem.itemId ? { ...i, quantity: i.quantity - 1 } : i).filter(i => i.quantity > 0);
      return {
        ...prev,
        credits: prev.credits + salePrice,
        inventory: newInv,
        xp: prev.xp + (profit > 0 ? Math.max(1, Math.floor(profit / 10)) : 0)
      };
    });
    
    addLog(`Sold ${itemDef?.name || invItem.itemId} for ${salePrice}cr. Profit: ${profit}`);

    setSystems(prev => prev.map(sys => {
      if (sys.id !== player.currentSystemId) return sys;
      return {
        ...sys,
        market: sys.market.map(m => {
          if (m.itemId !== invItem.itemId) return m;
          const minPrice = 1; 
          const potentialPrice = Math.floor(m.price * 0.95);
          return { ...m, price: Math.max(minPrice, potentialPrice), quantity: m.quantity + 1 };
        })
      };
    }));
  };

  const refuel = () => {
    const cost = 10;
    const needed = player.ship.fuelMax - player.ship.fuelCurrent;
    if (needed <= 0) return;
    const amount = Math.min(needed, Math.floor(player.credits / cost));
    if (amount > 0) {
      setPlayer(prev => ({ ...prev, credits: prev.credits - (amount * cost), ship: { ...prev.ship, fuelCurrent: prev.ship.fuelCurrent + amount } }));
      addLog(`Refueled ${amount} units.`);
    }
  };

  const repairShip = () => {
    const cost = 5;
    const needed = player.ship.hullMax - player.ship.hullCurrent;
    if (needed <= 0) return;
    const amount = Math.min(needed, Math.floor(player.credits / cost));
    if (amount > 0) {
      setPlayer(prev => ({ ...prev, credits: prev.credits - (amount * cost), ship: { ...prev.ship, hullCurrent: prev.ship.hullCurrent + amount } }));
      addLog(`Repaired ${amount} hull points.`);
    }
  };

  const rechargeShields = () => {
    const cost = 3;
    const needed = player.ship.shieldMax - player.ship.shieldCurrent;
    if (needed <= 0) return;
    const amount = Math.min(needed, Math.floor(player.credits / cost));
    if (amount > 0) {
      setPlayer(prev => ({ ...prev, credits: prev.credits - (amount * cost), ship: { ...prev.ship, shieldCurrent: prev.ship.shieldCurrent + amount } }));
      addLog(`Recharged ${amount} shield units.`);
    }
  };

  const buyInsurance = () => {
     const insuranceCost = Math.max(100, Math.floor(player.ship.price * 0.2));
     if (player.hasInsurance || player.credits < insuranceCost) return;
     setPlayer(prev => ({ ...prev, credits: prev.credits - insuranceCost, hasInsurance: true }));
     addLog(`Insurance policy purchased for ${insuranceCost}cr.`);
  };

  const upgradeShip = (type: 'hull' | 'shield' | 'cargo' | 'fuel' | 'attack') => {
      const UPGRADES = {
         hull: { cost: 250, amount: 10, label: "Reinforced Hull" },
         shield: { cost: 300, amount: 5, label: "Shield Booster" },
         cargo: { cost: 500, amount: 5, label: "Cargo Expansion" },
         fuel: { cost: 200, amount: 5, label: "Fuel Tank Aux" },
         attack: { cost: 600, amount: 2, label: "Weapon Tuning" },
      };
      const upgrade = UPGRADES[type];
      if (player.credits < upgrade.cost) { addLog("Insufficient credits."); return; }

      setPlayer(prev => ({
         ...prev, credits: prev.credits - upgrade.cost,
         ship: {
            ...prev.ship,
            hullMax: type === 'hull' ? prev.ship.hullMax + upgrade.amount : prev.ship.hullMax,
            hullCurrent: type === 'hull' ? prev.ship.hullCurrent + upgrade.amount : prev.ship.hullCurrent,
            shieldMax: type === 'shield' ? prev.ship.shieldMax + upgrade.amount : prev.ship.shieldMax,
            shieldCurrent: type === 'shield' ? prev.ship.shieldCurrent + upgrade.amount : prev.ship.shieldCurrent,
            cargoCapacity: type === 'cargo' ? prev.ship.cargoCapacity + upgrade.amount : prev.ship.cargoCapacity,
            fuelMax: type === 'fuel' ? prev.ship.fuelMax + upgrade.amount : prev.ship.fuelMax,
            fuelCurrent: type === 'fuel' ? prev.ship.fuelCurrent + upgrade.amount : prev.ship.fuelCurrent,
            attack: type === 'attack' ? prev.ship.attack + upgrade.amount : prev.ship.attack,
         }
      }));
      addLog(`${upgrade.label} installed.`);
  };

  const buyShip = (ship: Ship) => {
    if (player.credits < ship.price) return;
    const tradeInValue = Math.floor(player.ship.price * 0.5);
    const finalPrice = ship.price - tradeInValue;
    if (player.credits < finalPrice) return;

    setPlayer(prev => ({
      ...prev, credits: prev.credits - finalPrice, hasInsurance: false, 
      ship: { ...ship, fuelCurrent: ship.fuelMax, hullCurrent: ship.hullMax, shieldCurrent: ship.shieldMax }
    }));
    addLog(`Purchased ${ship.name}!`);
    setView(ViewState.ORBIT);
  };

  const acceptMission = (mission: Mission) => {
    addLog(`Accepted mission: ${mission.title}`);
    setAvailableMissions(prev => prev.filter(m => m.id !== mission.id));
    setTimeout(() => {
      setPlayer(prev => ({
        ...prev, credits: prev.credits + mission.reward, xp: prev.xp + mission.xpReward, missionsCompleted: prev.missionsCompleted + 1
      }));
      addLog(`Mission Complete: ${mission.title}. Received ${mission.reward}cr.`);
    }, 2000);
  };

  const sellSystemData = (sysId: string) => {
    const sys = systems.find(s => s.id === sysId);
    if (!sys) return;
    const dist = Math.sqrt(Math.pow(sys.x - currentSystem.x, 2) + Math.pow(sys.y - currentSystem.y, 2));
    const price = Math.floor(dist * 100);
    setPlayer(prev => ({ ...prev, credits: prev.credits + price, explorationData: prev.explorationData.filter(id => id !== sysId) }));
    addLog(`Sold survey data for ${sys.name}. Earned ${price} credits.`);
  };

  useEffect(() => {
    const nextLevelXp = player.level * 1000;
    if (player.xp >= nextLevelXp) {
      setPlayer(prev => ({ ...prev, level: prev.level + 1 }));
      addLog(`LEVEL UP! You are now level ${player.level + 1}`);
    }
  }, [player.xp, player.level]);

  useEffect(() => {
    refreshMissions(currentSystem.name, player.level);
    generateSystemLore(currentSystem.name).then(desc => {
      setSystems(prev => prev.map(s => s.id === currentSystem.id ? { ...s, description: desc } : s));
    });
  }, []);

  const scrollMap = (dx: number, dy: number) => {
    if (mapRef.current) {
      mapRef.current.scrollBy({ left: dx, top: dy, behavior: 'smooth' });
    }
  };

  if (view === ViewState.GAME_OVER) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black text-red-500 font-display text-center p-8">
        <h1 className="text-4xl mb-4">CRITICAL FAILURE</h1>
        <p className="mb-8 text-slate-400">Your ship was destroyed. The void claims another soul.</p>
        <Button onClick={() => window.location.reload()}>Reboot System</Button>
      </div>
    );
  }

  const getPreviewData = () => {
    if (!previewSystem) return null;
    const dist = Math.sqrt(
      Math.pow(previewSystem.x - currentSystem.x, 2) + 
      Math.pow(previewSystem.y - currentSystem.y, 2)
    );
    const fuelCost = Math.ceil(dist / 2);
    const BASE_MS_PER_LY = 10000;
    const duration = Math.max(1000, Math.floor((dist * BASE_MS_PER_LY) / player.ship.speed));
    return { dist, fuelCost, duration };
  };

  const getSystemMarketStats = (sys: System) => {
    const availableItems = sys.market.filter(m => m.quantity > 0);
    if (availableItems.length === 0) return { cheapest: null, expensive: null };
    const cheapestEntry = availableItems.reduce((prev, curr) => prev.price < curr.price ? prev : curr);
    const expensiveEntry = availableItems.reduce((prev, curr) => prev.price > curr.price ? prev : curr);
    const cheapestItem = ITEMS.find(i => i.id === cheapestEntry.itemId);
    const expensiveItem = ITEMS.find(i => i.id === expensiveEntry.itemId);
    return {
       cheapest: cheapestItem ? { name: cheapestItem.name, price: cheapestEntry.price } : null,
       expensive: expensiveItem ? { name: expensiveItem.name, price: expensiveEntry.price } : null
    };
  };

  const previewData = getPreviewData();
  const previewStats = previewSystem ? getSystemMarketStats(previewSystem) : null;
  const insuranceCost = Math.max(100, Math.floor(player.ship.price * 0.2));
  const canMine = currentSystem.specialization === 'MINING';
  const hasMiningCharge = player.inventory.some(i => i.itemId === 'mining_charge' && i.quantity > 0);

  return (
    <div className="h-[100dvh] bg-black text-slate-200 relative overflow-hidden flex flex-col font-sans">
      <StarField />
      <Header player={player} currentView={view} onLogout={onLogout} />
      
      {/* MINING OVERLAY */}
      {view === ViewState.MINING && player.activeMining && (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col items-center justify-center p-8 animate-fade-in">
           <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1614726365202-65080e72c842?q=80&w=2070')] bg-cover opacity-20 animate-pulse-slow"></div>
           <div className="relative z-10 w-full max-w-md text-center space-y-6">
              <div className="flex justify-center mb-4">
                 <div className="bg-amber-500/20 p-6 rounded-full border border-amber-500 animate-pulse">
                    <Pickaxe size={48} className="text-amber-500" />
                 </div>
              </div>
              
              <div>
                <h2 className="text-2xl font-display text-white mb-2">MINING OPERATIONS</h2>
                <p className="text-amber-400 tracking-widest uppercase text-sm">
                   Extracting Resources...
                </p>
              </div>

              <div className="w-full bg-slate-800 h-6 rounded-full overflow-hidden border border-slate-600 relative">
                <div 
                  className="h-full bg-amber-500 shadow-[0_0_15px_#f59e0b] transition-all duration-1000 ease-linear"
                  style={{ width: `${Math.min(100, ((Date.now() - player.activeMining.startTime) / player.activeMining.duration) * 100)}%` }}
                ></div>
              </div>
              
              <div className="flex items-center justify-center gap-2 font-mono text-2xl text-white">
                 <Timer size={24} className="text-slate-400" />
                 {formatTime(Math.max(0, player.activeMining.duration - (Date.now() - player.activeMining.startTime)))}
              </div>
              
              <div className="text-xs text-slate-500 italic border-t border-slate-800 pt-4 mt-4">
                 <p>Warning: Aborting will lose the Mining Charge.</p>
                 <Button variant="danger" size="sm" className="mt-2" onClick={cancelMining}>Abort Operation</Button>
              </div>
           </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {previewSystem && previewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setPreviewSystem(null)}>
           <div className="bg-slate-900 border border-blue-500/50 p-6 rounded-lg max-w-sm w-full shadow-[0_0_30px_rgba(59,130,246,0.2)] relative overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent"></div>
              
              <div className="flex justify-between items-start mb-4">
                 <div>
                    <h3 className="text-2xl font-display text-white">{previewSystem.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      {getSpecIcon(previewSystem.specialization)}
                      <span className="text-xs text-blue-400 font-mono tracking-wider">{previewSystem.specialization} SECTOR</span>
                    </div>
                 </div>
                 <button onClick={() => setPreviewSystem(null)} className="text-slate-500 hover:text-white">
                    <X size={24} />
                 </button>
              </div>

              <div className="space-y-4 mb-6">
                 <div className="bg-black/40 p-3 rounded border border-slate-800">
                    <div className="flex justify-between text-sm mb-1">
                       <span className="text-slate-400">Tech Level</span>
                       <span className="text-yellow-400 font-mono">Class {previewSystem.techLevel}</span>
                    </div>
                    
                    <div className="flex justify-between text-sm mb-1">
                       <span className="text-slate-400">Threat Level</span>
                       <span className={`font-mono font-bold ${getThreatColor(getThreatLevel(previewSystem))}`}>
                         {getThreatLabel(getThreatLevel(previewSystem))}
                       </span>
                    </div>

                    <div className="flex justify-between text-sm mb-1">
                       <span className="text-slate-400">Distance</span>
                       <span className="text-white font-mono">{previewData.dist.toFixed(1)} LY</span>
                    </div>
                    <div className="flex justify-between text-sm mb-1">
                       <span className="text-slate-400">Est. Time</span>
                       <span className="text-white font-mono">{formatTime(previewData.duration)} (real time)</span>
                    </div>
                    <div className="flex justify-between text-sm">
                       <span className="text-slate-400">Fuel Cost</span>
                       <span className={`font-mono font-bold ${player.ship.fuelCurrent < previewData.fuelCost ? 'text-red-500' : 'text-emerald-400'}`}>
                          {previewData.fuelCost} / {player.ship.fuelCurrent}
                       </span>
                    </div>
                 </div>

                 {/* Market Stats */}
                 {previewStats && (previewStats.cheapest || previewStats.expensive) && (
                     <div className="bg-black/40 p-3 rounded border border-slate-800">
                        <div className="text-xs text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-800 pb-1">Market Intel</div>
                        {previewStats.cheapest && (
                           <div className="flex justify-between text-xs mb-1">
                              <span className="text-slate-400">Lowest: <span className="text-slate-300">{previewStats.cheapest.name}</span></span>
                              <span className="text-emerald-400">{previewStats.cheapest.price}cr</span>
                           </div>
                        )}
                        {previewStats.expensive && (
                           <div className="flex justify-between text-xs">
                              <span className="text-slate-400">Highest: <span className="text-slate-300">{previewStats.expensive.name}</span></span>
                              <span className="text-yellow-400">{previewStats.expensive.price}cr</span>
                           </div>
                        )}
                     </div>
                 )}

                 <p className="text-xs text-slate-500 italic text-center">
                    {previewSystem.description ? `"${previewSystem.description.substring(0, 80)}..."` : "No system data available."}
                 </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                 <Button variant="secondary" onClick={() => setPreviewSystem(null)}>Cancel</Button>
                 <Button 
                   variant={player.ship.fuelCurrent >= previewData.fuelCost ? "primary" : "danger"}
                   disabled={player.ship.fuelCurrent < previewData.fuelCost}
                   onClick={() => handleTravel(previewSystem.id)}
                 >
                    {player.ship.fuelCurrent >= previewData.fuelCost ? "Engage" : "No Fuel"}
                 </Button>
              </div>
           </div>
        </div>
      )}

      {/* TRAVEL OVERLAY */}
      {travelState && (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col items-center justify-center p-8">
           <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1506318137071-a8bcbf6755dd?q=80&w=2070')] bg-cover opacity-20 animate-pulse"></div>
           <div className="relative z-10 w-full max-w-md text-center space-y-8">
              <div className="animate-spin-slow">
                 <Rocket size={64} className="text-blue-500 mx-auto" />
              </div>
              <div>
                <h2 className="text-3xl font-display text-white mb-2">HYPERSPACE JUMP</h2>
                <p className="text-blue-400 tracking-widest uppercase">
                  Destination: {systems.find(s => s.id === travelState.targetSystemId)?.name}
                </p>
                <div className="flex justify-center gap-4 mt-2 text-sm font-mono text-slate-400">
                  <span>DIST: {travelState.distance.toFixed(1)} LY</span>
                  <span>SPEED: {player.ship.speed}x</span>
                </div>
              </div>
              
              <div className="w-full bg-slate-800 h-4 rounded-full overflow-hidden border border-slate-600">
                <div 
                  className="h-full bg-blue-500 shadow-[0_0_15px_#3b82f6] transition-all duration-100 ease-linear"
                  style={{ width: `${Math.min(100, ((currentTime - travelState.startTime) / travelState.duration) * 100)}%` }}
                ></div>
              </div>
              
              <p className="font-mono text-2xl text-white">
                 TIME REMAINING: {formatTime(Math.max(0, travelState.duration - (currentTime - travelState.startTime)))}
              </p>
              <p className="text-xs text-slate-500 italic">Hyperdrive engaged</p>
           </div>
        </div>
      )}

      <main className="flex-1 w-full overflow-y-auto overflow-x-auto pt-20 pb-32 px-4 scroll-smooth">
        
        <div className="mb-4 h-16 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black pointer-events-none z-10"></div>
          <div className="flex flex-col gap-1">
             {logs.slice(0, 3).map((log, i) => (
               <p key={i} className="text-xs font-mono text-emerald-400/80">&gt; {log}</p>
             ))}
          </div>
        </div>

        {view === ViewState.ORBIT && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center">
              <h2 className="text-3xl font-display text-white neon-text">{currentSystem.name}</h2>
              <div className="flex items-center justify-center gap-2 mt-2">
                {getSpecIcon(currentSystem.specialization)}
                <span className="text-sm text-blue-400 font-mono tracking-widest">{currentSystem.specialization} SECTOR</span>
                <span className="text-slate-600">|</span>
                <div className="flex items-center gap-1">
                  <Skull size={14} className={getThreatColor(getThreatLevel(currentSystem))} />
                  <span className={`text-xs font-bold ${getThreatColor(getThreatLevel(currentSystem))}`}>
                    {getThreatLabel(getThreatLevel(currentSystem))}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="bg-slate-900/50 border border-slate-700 p-4 rounded-lg backdrop-blur-sm shadow-xl relative overflow-hidden">
               {player.hasInsurance && (
                 <div className="absolute top-2 right-2 flex items-center gap-1 text-[10px] text-emerald-400 font-mono bg-emerald-900/40 px-2 py-0.5 rounded border border-emerald-500/30">
                    <CheckCircle size={10} /> INSURED
                 </div>
               )}
               <p className="text-sm text-slate-300 italic leading-relaxed">
                 "{currentSystem.description || 'Scanning system data...'}"
               </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div 
                onClick={() => setView(ViewState.SHIPYARD)}
                className="bg-slate-800/40 border border-slate-600 p-4 rounded-lg flex flex-col items-center justify-center gap-2 hover:bg-slate-700 cursor-pointer active:scale-95 transition-all"
              >
                 <Rocket size={32} className="text-yellow-500" />
                 <span className="font-display text-sm">Shipyard</span>
              </div>
              <div 
                 onClick={() => setView(ViewState.BANK)}
                 className="bg-slate-800/40 border border-slate-600 p-4 rounded-lg flex flex-col items-center justify-center gap-2 hover:bg-slate-700 cursor-pointer active:scale-95 transition-all"
              >
                 <Landmark size={32} className="text-amber-500" />
                 <span className="font-display text-sm">Galactic Bank</span>
                 <span className="text-[10px] text-slate-400">Loans & Savings</span>
              </div>
              <div 
                onClick={repairShip}
                className="bg-slate-800/40 border border-slate-600 p-4 rounded-lg flex flex-col items-center justify-center gap-2 hover:bg-slate-700 cursor-pointer active:scale-95 transition-all"
              >
                 <RefreshCw size={32} className="text-red-500" />
                 <span className="font-display text-sm">Repair Hull</span>
                 <span className="text-xs text-slate-400">5cr / unit</span>
              </div>
              <div 
                onClick={rechargeShields}
                className="bg-slate-800/40 border border-slate-600 p-4 rounded-lg flex flex-col items-center justify-center gap-2 hover:bg-slate-700 cursor-pointer active:scale-95 transition-all"
              >
                 <Shield size={32} className="text-blue-400" />
                 <span className="font-display text-sm">Recharge Shields</span>
                 <span className="text-xs text-slate-400">3cr / unit</span>
              </div>
              <div 
                 onClick={refuel}
                 className="bg-slate-800/40 border border-slate-600 p-4 rounded-lg flex flex-col items-center justify-center gap-2 hover:bg-slate-700 cursor-pointer active:scale-95 transition-all"
                 style={{ gridColumn: 'span 2' }}
              >
                 <Zap size={32} className="text-emerald-500" />
                 <span className="font-display text-sm">Refuel</span>
                 <span className="text-xs text-slate-400">10cr / unit</span>
              </div>
              
              {/* MINING BUTTON - Only visible in mining sectors */}
              {canMine && (
                  <div 
                    onClick={startMining}
                    className="bg-slate-800/40 border border-amber-500/50 p-4 rounded-lg flex flex-col items-center justify-center gap-2 hover:bg-slate-700 cursor-pointer active:scale-95 transition-all col-span-2 relative overflow-hidden group"
                  >
                     <div className="absolute inset-0 bg-amber-500/5 group-hover:bg-amber-500/10 transition-colors"></div>
                     <Pickaxe size={32} className="text-amber-500" />
                     <span className="font-display text-sm text-amber-100">Mine Asteroid Belt</span>
                     <span className="text-xs text-slate-400">Requires Mining Charge • 10m Duration</span>
                     {!hasMiningCharge && (
                        <span className="text-[10px] text-red-400 font-bold uppercase mt-1">NO CHARGES IN CARGO</span>
                     )}
                  </div>
              )}
            </div>

            <div className={`border p-4 rounded-lg flex items-center justify-between ${player.hasInsurance ? 'bg-emerald-900/10 border-emerald-500/30' : 'bg-slate-800/30 border-slate-600'}`}>
               <div>
                  <h4 className={`font-display text-sm ${player.hasInsurance ? 'text-emerald-400' : 'text-slate-300'}`}>
                    {player.hasInsurance ? 'Insurance Active' : 'Vessel Insurance'}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {player.hasInsurance ? 'Ship value protected.' : 'Resurrection Guarantee.'}
                  </p>
               </div>
               {!player.hasInsurance ? (
                 <Button size="sm" variant="secondary" onClick={buyInsurance} disabled={player.credits < insuranceCost}>
                    Buy ({insuranceCost}cr)
                 </Button>
               ) : (
                 <ShieldAlert size={24} className="text-emerald-500" />
               )}
            </div>
          </div>
        )}

        {view === ViewState.BANK && (
          <div className="space-y-6 animate-fade-in">
             <div className="flex justify-between items-center">
                <h2 className="text-xl font-display text-amber-400 flex items-center gap-2">
                  <Landmark size={24} /> Galactic Bank
                </h2>
                <Button size="sm" variant="secondary" onClick={() => setView(ViewState.ORBIT)}>Back</Button>
             </div>

             <div className="bg-slate-900/60 border border-amber-500/30 p-4 rounded-lg">
                <h3 className="text-slate-400 text-xs uppercase tracking-widest mb-2">Liquid Assets</h3>
                <div className="text-3xl font-mono text-white mb-1">{player.credits.toLocaleString()} CR</div>
                <div className="text-xs text-slate-500">Available on hand</div>
             </div>

             {/* Savings Account */}
             <div className="bg-slate-900/60 border border-blue-500/30 p-4 rounded-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-3 opacity-10"><Wallet size={64} className="text-blue-400"/></div>
                <h3 className="text-blue-300 text-sm font-display mb-2 flex items-center gap-2">
                   <Wallet size={16} /> Savings Account
                </h3>
                <div className="flex justify-between items-end mb-4 relative z-10">
                   <div>
                      <div className="text-2xl font-mono text-blue-100">{player.bank.balance.toLocaleString()} CR</div>
                      <div className="text-xs text-green-400">+{(BANK_RATES.SAVINGS_INTEREST * 100).toFixed(0)}% Interest / Hour</div>
                   </div>
                </div>
                <div className="grid grid-cols-2 gap-3 relative z-10">
                   <Button size="sm" variant="secondary" onClick={() => handleDeposit(100)} disabled={player.credits < 100}>Dep 100</Button>
                   <Button size="sm" variant="secondary" onClick={() => handleDeposit(1000)} disabled={player.credits < 1000}>Dep 1k</Button>
                   <Button size="sm" variant="secondary" onClick={() => handleWithdraw(100)} disabled={player.bank.balance < 100}>Withd 100</Button>
                   <Button size="sm" variant="secondary" onClick={() => handleWithdraw(1000)} disabled={player.bank.balance < 1000}>Withd 1k</Button>
                </div>
             </div>

             {/* Loans */}
             <div className="bg-slate-900/60 border border-red-500/30 p-4 rounded-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-3 opacity-10"><CreditCard size={64} className="text-red-400"/></div>
                <h3 className="text-red-300 text-sm font-display mb-2 flex items-center gap-2">
                   <CreditCard size={16} /> Credit Line
                </h3>
                <div className="flex justify-between items-end mb-4 relative z-10">
                   <div>
                      <div className="text-2xl font-mono text-red-100">{player.bank.loan.toLocaleString()} CR</div>
                      <div className="text-xs text-red-400">+{(BANK_RATES.LOAN_INTEREST * 100).toFixed(0)}% Interest / Hour</div>
                   </div>
                </div>
                
                <div className="text-xs text-slate-400 mb-4 bg-black/40 p-2 rounded relative z-10">
                   <p>Auto-payment of {(BANK_RATES.AUTO_PAYMENT_PERCENT * 100).toFixed(0)}% deducted every {BANK_RATES.LOAN_PAYMENT_INTERVAL / 3600000} hours.</p>
                </div>

                <div className="grid grid-cols-2 gap-3 relative z-10">
                   {player.bank.loan === 0 ? (
                      <>
                        <Button size="sm" variant="primary" onClick={() => handleTakeLoan(1000)}>Loan 1k</Button>
                        <Button size="sm" variant="primary" onClick={() => handleTakeLoan(2000)}>Loan 2k</Button>
                      </>
                   ) : (
                      <>
                        <Button size="sm" variant="secondary" disabled>Max Loan Limit</Button>
                        <Button size="sm" variant="secondary" onClick={() => handlePayLoan(500)} disabled={player.credits < 500}>Repay 500</Button>
                      </>
                   )}
                </div>
             </div>
          </div>
        )}

        {view === ViewState.MARKET && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-xl font-display text-blue-300 flex items-center gap-2">
              <Database size={20} /> Local Exchange
            </h2>
            <div className="text-xs text-slate-500 mb-2 flex items-center gap-2">
               Specializing in: <span className="text-blue-300 font-bold">{currentSystem.specialization}</span>
            </div>
            
            <div className="space-y-3">
              {currentSystem.market.map((entry) => {
                const itemDef = ITEMS.find(i => i.id === entry.itemId);
                if (!itemDef) return null;
                const owned = player.inventory.find(i => i.itemId === entry.itemId);
                const isAvailable = entry.quantity > 0;
                
                const pctDiff = ((entry.price - itemDef.basePrice) / itemDef.basePrice) * 100;
                let priceColor = "text-slate-400";
                let priceHint = "Avg";
                
                if (pctDiff <= -10) {
                    priceColor = "text-green-400";
                    priceHint = `${pctDiff.toFixed(0)}%`;
                } else if (pctDiff >= 10) {
                    priceColor = "text-red-400";
                    priceHint = `+${pctDiff.toFixed(0)}%`;
                }

                return (
                  <div key={entry.itemId} className={`bg-slate-900/80 border ${isAvailable ? 'border-slate-700' : 'border-red-900/30 bg-red-950/10'} p-3 rounded flex justify-between items-center min-w-[300px]`}>
                    <div>
                      <div className="flex items-center gap-2">
                         <h4 className={`font-bold ${isAvailable ? 'text-slate-200' : 'text-slate-500'}`}>{itemDef.name}</h4>
                         <span className="text-[10px] text-slate-600 uppercase border border-slate-800 px-1 rounded">{itemDef.type}</span>
                      </div>
                      {isAvailable ? (
                        <p className="text-xs text-slate-500">Avail: {entry.quantity}</p>
                      ) : (
                        <p className="text-xs text-red-400/80 font-mono mt-1">DEMAND ONLY - NO STOCK</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                       <div className="text-right">
                           <div className={`font-mono ${isAvailable ? 'text-yellow-400' : 'text-red-300'}`}>
                              {entry.price} cr
                           </div>
                           <div className={`text-[10px] ${priceColor} text-right`}>
                              {priceHint}
                           </div>
                       </div>
                       <div className="flex gap-2">
                         <button 
                            disabled={!owned}
                            onClick={() => owned && sellItem(owned)}
                            className="bg-red-900/30 border border-red-500 text-red-200 text-xs px-2 py-1 rounded hover:bg-red-800 disabled:opacity-30"
                         >
                           SELL {owned ? `(${owned.quantity})` : ''}
                         </button>
                         <button 
                            disabled={player.credits < entry.price || !isAvailable}
                            onClick={() => buyItem(entry)}
                            className="bg-green-900/30 border border-green-500 text-green-200 text-xs px-2 py-1 rounded hover:bg-green-800 disabled:opacity-30"
                         >
                           BUY
                         </button>
                       </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="mt-8 border-t border-slate-800 pt-4">
              <h3 className="text-sm text-slate-400 mb-2">Cargo Hold ({player.inventory.reduce((a,b)=>a+b.quantity,0)}/{player.ship.cargoCapacity})</h3>
              {player.inventory.length === 0 && <p className="text-slate-600 text-xs italic">Empty...</p>}
            </div>
          </div>
        )}

        {/* ... (Previous views: Navigation, Missions, Shipyard, Combat - No changes required) ... */}
        {view === ViewState.NAVIGATION && (
          <div className="h-[calc(100vh-10rem)] relative bg-slate-900 border border-slate-700 rounded-lg overflow-hidden flex flex-col">
            <div className="absolute top-4 right-4 z-20 flex gap-2">
               <button 
                 onClick={() => {
                    const sys = systems.find(s => s.id === player.currentSystemId);
                    if (sys && mapRef.current) {
                       const mapSize = 2000;
                       const containerWidth = mapRef.current.clientWidth;
                       const containerHeight = mapRef.current.clientHeight;
                       mapRef.current.scrollTo({
                         left: (sys.x / 100) * mapSize - containerWidth / 2,
                         top: (sys.y / 100) * mapSize - containerHeight / 2,
                         behavior: 'smooth'
                       });
                    }
                 }}
                 className="bg-slate-800 p-2 rounded-full border border-slate-600 text-blue-400 shadow-lg"
               >
                 <LocateFixed size={24} />
               </button>
            </div>

            <div className="absolute inset-0 pointer-events-none z-20">
               <button 
                  onClick={() => scrollMap(0, -200)}
                  className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-auto bg-slate-800/80 p-2 rounded-full border border-slate-600 text-white shadow-lg active:scale-95"
               >
                  <ArrowUp size={24} />
               </button>
               <button 
                  onClick={() => scrollMap(0, 200)}
                  className="absolute bottom-16 left-1/2 -translate-x-1/2 pointer-events-auto bg-slate-800/80 p-2 rounded-full border border-slate-600 text-white shadow-lg active:scale-95"
               >
                  <ArrowDown size={24} />
               </button>
               <button 
                  onClick={() => scrollMap(-200, 0)}
                  className="absolute top-1/2 left-4 -translate-y-1/2 pointer-events-auto bg-slate-800/80 p-2 rounded-full border border-slate-600 text-white shadow-lg active:scale-95"
               >
                  <ArrowLeft size={24} />
               </button>
               <button 
                  onClick={() => scrollMap(200, 0)}
                  className="absolute top-1/2 right-4 -translate-y-1/2 pointer-events-auto bg-slate-800/80 p-2 rounded-full border border-slate-600 text-white shadow-lg active:scale-95"
               >
                  <ArrowRight size={24} />
               </button>
            </div>

            <div 
              ref={mapRef}
              className="flex-1 w-full h-full overflow-auto relative touch-auto"
              style={{ 
                backgroundImage: 'radial-gradient(circle at center, #1e293b 0%, #020617 100%)' 
              }}
            >
               <div className="relative w-[2000px] h-[2000px]">
                  <div className="absolute inset-0 opacity-10" 
                     style={{ 
                        backgroundImage: 'linear-gradient(#475569 1px, transparent 1px), linear-gradient(90deg, #475569 1px, transparent 1px)',
                        backgroundSize: '100px 100px'
                     }}
                  ></div>

                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                     {systems.map(target => {
                        const dist = Math.sqrt(Math.pow(target.x - currentSystem.x, 2) + Math.pow(target.y - currentSystem.y, 2));
                        if (target.id !== currentSystem.id && dist < 25) {
                           return (
                             <line 
                               key={`line-${target.id}`}
                               x1={`${currentSystem.x}%`} y1={`${currentSystem.y}%`}
                               x2={`${target.x}%`} y2={`${target.y}%`}
                               stroke={dist <= player.ship.fuelCurrent * 2 ? "#3b82f6" : "#475569"} 
                               strokeWidth="1"
                               strokeDasharray="4 4"
                               opacity="0.4"
                             />
                           )
                        }
                        return null;
                     })}
                  </svg>

                  {systems.map(sys => {
                      const isCurrent = sys.id === currentSystem.id;
                      const dist = Math.sqrt(Math.pow(sys.x - currentSystem.x, 2) + Math.pow(sys.y - currentSystem.y, 2));
                      const isReachable = dist <= player.ship.fuelCurrent * 2; 

                      return (
                        <div 
                          key={sys.id}
                          onClick={() => !isCurrent && setPreviewSystem(sys)}
                          className={`absolute -ml-3 -mt-3 flex flex-col items-center justify-center transition-all duration-300 z-10 ${isCurrent ? 'z-20' : ''}`}
                          style={{ left: `${sys.x}%`, top: `${sys.y}%` }}
                        >
                          <div className="w-12 h-12 absolute" />
                          
                          <div 
                            className={`
                              w-4 h-4 rounded-full border-2 
                              ${isCurrent ? 'bg-white border-blue-500 shadow-[0_0_20px_#3b82f6] scale-125' : ''}
                              ${!isCurrent && isReachable ? 'cursor-pointer hover:scale-125 border-slate-400' : 'opacity-40 border-slate-700'}
                            `}
                            style={{ backgroundColor: isCurrent ? '#fff' : sys.color }}
                          >
                             {isCurrent && <div className="absolute inset-0 rounded-full animate-ping bg-blue-500/50"></div>}
                          </div>

                          <div className={`mt-2 px-2 py-0.5 rounded text-[10px] whitespace-nowrap font-mono pointer-events-none backdrop-blur-sm border border-slate-800/50 flex flex-col items-center ${isCurrent ? 'bg-blue-900/80 text-white' : 'bg-black/60 text-slate-400'}`}>
                             <span>{sys.name}</span>
                             {!isCurrent && <span className="text-[8px] opacity-70">{sys.specialization}</span>}
                          </div>
                        </div>
                      );
                   })}
               </div>
            </div>

            <div className="absolute bottom-4 left-4 right-4 bg-black/80 px-4 py-3 rounded-lg border border-slate-700 backdrop-blur-md pointer-events-none flex justify-between items-center z-30">
               <div>
                  <p className="text-xs text-blue-300 font-bold">CURRENT: {currentSystem.name}</p>
                  <p className="text-[10px] text-slate-500">COORDS: {currentSystem.x}, {currentSystem.y}</p>
               </div>
               <div className="text-right">
                  <p className="text-xs text-emerald-400 font-bold">FUEL: {player.ship.fuelCurrent} / {player.ship.fuelMax}</p>
                  <p className="text-[10px] text-slate-500">RANGE: ~{player.ship.fuelCurrent * 2} LY</p>
               </div>
            </div>
          </div>
        )}

        {view === ViewState.MISSIONS && (
          <div className="space-y-4 animate-fade-in">
             {/* --- COALITION DATA EXCHANGE --- */}
             <div className="bg-slate-900/60 border border-indigo-500/30 p-4 rounded-lg relative overflow-hidden mb-6">
                <div className="flex justify-between items-center mb-3 relative z-10">
                   <h2 className="text-lg font-display text-indigo-300 flex items-center gap-2">
                     <Radio size={20} /> Coalition Data Exchange
                   </h2>
                   <div className="text-xs text-slate-400 font-mono">
                      Rate: 100cr / LY
                   </div>
                </div>
                
                <div className="space-y-2 relative z-10">
                   {player.explorationData.filter(id => id !== currentSystem.id).length === 0 ? (
                      <div className="text-center py-4 text-slate-600 text-sm italic">
                         No unreported survey data available for sale. <br/>
                         Explore new systems to gather cartographic data.
                      </div>
                   ) : (
                      player.explorationData.filter(id => id !== currentSystem.id).map(sysId => {
                         const sys = systems.find(s => s.id === sysId);
                         if (!sys) return null;
                         const dist = Math.sqrt(Math.pow(sys.x - currentSystem.x, 2) + Math.pow(sys.y - currentSystem.y, 2));
                         const price = Math.floor(dist * 100);

                         return (
                            <div key={sysId} className="flex justify-between items-center bg-black/40 p-2 rounded border border-indigo-900/30">
                               <div>
                                  <div className="text-slate-200 font-bold text-sm">{sys.name}</div>
                                  <div className="text-[10px] text-slate-500">Distance: {dist.toFixed(1)} LY</div>
                               </div>
                               <Button size="sm" variant="secondary" onClick={() => sellSystemData(sysId)}>
                                  Sell ({price}cr)
                               </Button>
                            </div>
                         );
                      })
                   )}
                </div>
             </div>

             <div className="flex justify-between items-center border-t border-slate-800 pt-4">
                <h2 className="text-xl font-display text-emerald-300 flex items-center gap-2">
                  <Crosshair size={20} /> Ops Terminal
                </h2>
                <Button size="sm" variant="secondary" onClick={() => refreshMissions(currentSystem.name, player.level)}>Refresh</Button>
             </div>
             
             {availableMissions.length === 0 ? (
               <div className="text-center py-10 text-slate-500">
                 <p>No available contracts in this sector.</p>
               </div>
             ) : (
               availableMissions.map(mission => (
                 <div key={mission.id} className="bg-slate-900/80 border border-slate-700 p-4 rounded-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-2 opacity-10">
                       <Crosshair size={64} />
                    </div>
                    <div className="relative z-10">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-lg text-emerald-100">{mission.title}</h3>
                        <span className="bg-emerald-900/50 text-emerald-400 text-xs px-2 py-1 rounded border border-emerald-800">
                          {mission.reward} CR
                        </span>
                      </div>
                      <p className="text-sm text-slate-400 mb-4">{mission.description}</p>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-mono text-slate-500 uppercase">{mission.type} • DIFF {mission.difficulty}</span>
                        <Button size="sm" variant="success" onClick={() => acceptMission(mission)}>Accept</Button>
                      </div>
                    </div>
                 </div>
               ))
             )}
          </div>
        )}

        {view === ViewState.SHIPYARD && (
          <div className="space-y-6 animate-fade-in">
             <div className="flex justify-between items-center">
               <h2 className="text-xl font-display text-purple-300">Orbital Shipyard</h2>
               <span className="text-xs font-mono bg-purple-900/50 text-purple-200 px-2 py-1 rounded border border-purple-500/50">
                 System Tech Level: {currentSystem.techLevel}
               </span>
             </div>
             
             {currentSystem.techLevel >= 3 ? (
                <div className="bg-slate-900/60 border border-purple-500/30 p-4 rounded-lg">
                   <h3 className="text-lg font-display text-purple-200 mb-4 flex items-center gap-2">
                      <Wrench size={18} /> Engineering Bay
                   </h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        { id: 'hull', label: 'Reinforce Hull', val: '+10', cost: 250, current: player.ship.hullMax },
                        { id: 'shield', label: 'Boost Shields', val: '+5', cost: 300, current: player.ship.shieldMax },
                        { id: 'cargo', label: 'Expand Cargo', val: '+5', cost: 500, current: player.ship.cargoCapacity },
                        { id: 'fuel', label: 'Auxiliary Fuel', val: '+5', cost: 200, current: player.ship.fuelMax },
                        { id: 'attack', label: 'Tune Weapons', val: '+2', cost: 600, current: player.ship.attack },
                      ].map((upg) => (
                        <div key={upg.id} className="flex justify-between items-center bg-black/40 p-2 rounded border border-purple-900/50">
                           <div>
                              <div className="text-sm font-bold text-slate-200">{upg.label}</div>
                              <div className="text-[10px] text-slate-400">Current: {upg.current} <span className="text-green-400">({upg.val})</span></div>
                           </div>
                           <Button 
                             size="sm" 
                             variant="secondary" 
                             onClick={() => upgradeShip(upg.id as any)}
                             disabled={player.credits < upg.cost}
                             className="text-xs"
                           >
                              {upg.cost}cr
                           </Button>
                        </div>
                      ))}
                   </div>
                </div>
             ) : (
                <div className="bg-slate-900/40 border border-slate-700 border-dashed p-4 rounded-lg text-center text-slate-500 text-sm italic">
                   Engineering Bay unavailable. Tech Level 3+ required for upgrades.
                </div>
             )}

             <div className="border-t border-slate-800 my-4"></div>

             <div className="grid gap-6">
                {SHIPS.filter(s => (s.requiredTechLevel || 1) <= currentSystem.techLevel).map(ship => (
                  <div key={ship.id} className={`bg-slate-900/80 border ${player.ship.id === ship.id ? 'border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)]' : 'border-slate-700'} p-4 rounded-lg`}>
                    <div className="flex justify-between items-center mb-2">
                       <h3 className="font-bold text-white">{ship.name}</h3>
                       {player.ship.id === ship.id ? (
                         <span className="text-xs text-blue-400 font-bold uppercase">Owned</span>
                       ) : (
                         <span className="text-yellow-400 font-mono">{ship.price.toLocaleString()} CR</span>
                       )}
                    </div>
                    <p className="text-xs text-slate-400 mb-4 italic">{ship.description}</p>
                    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs text-slate-300 mb-4">
                       <div className="flex justify-between border-b border-slate-800 pb-1">
                          <span className="text-slate-500">Hull</span> 
                          <span>{ship.hullMax}</span>
                       </div>
                       <div className="flex justify-between border-b border-slate-800 pb-1">
                          <span className="text-slate-500">Shield</span> 
                          <span>{ship.shieldMax}</span>
                       </div>
                       <div className="flex justify-between border-b border-slate-800 pb-1">
                          <span className="text-slate-500">Cargo</span> 
                          <span className={ship.cargoCapacity > 50 ? "text-green-400" : ""}>{ship.cargoCapacity}</span>
                       </div>
                       <div className="flex justify-between border-b border-slate-800 pb-1">
                          <span className="text-slate-500">Attack</span> 
                          <span className={ship.attack > 40 ? "text-red-400" : ""}>{ship.attack}</span>
                       </div>
                       <div className="flex justify-between border-b border-slate-800 pb-1 col-span-2">
                          <span className="text-slate-500">Speed (LY/m)</span> 
                          <span className={ship.speed > 1.5 ? "text-blue-400 font-bold" : ""}>{ship.speed}x</span>
                       </div>
                    </div>
                    {player.ship.id !== ship.id && (
                      <Button fullWidth onClick={() => buyShip(ship)} disabled={player.credits < ship.price / 2}>
                        Purchase
                      </Button>
                    )}
                  </div>
                ))}
                
                {SHIPS.filter(s => (s.requiredTechLevel || 1) <= currentSystem.techLevel).length === 0 && (
                   <div className="text-center py-8 text-slate-500 italic border border-dashed border-slate-700 rounded-lg">
                      No ships available for purchase in this low-tech system. <br/> Travel to a higher tech system.
                   </div>
                )}
             </div>
          </div>
        )}

        {view === ViewState.COMBAT && combatState && (
          <div className="h-full flex flex-col justify-center items-center relative animate-pulse-red">
             <div className="w-full max-w-md bg-red-950/20 border border-red-500/50 p-6 rounded-xl backdrop-blur-md">
                <div className="text-center mb-6">
                   <h2 className="text-2xl font-display text-red-500 animate-pulse">RED ALERT</h2>
                   <p className="text-red-300 mt-2">{combatState.enemyName}</p>
                </div>
                
                <div className="mb-8">
                  <div className="flex justify-between text-xs text-red-300 mb-1">
                    <span>ENEMY INTEGRITY</span>
                    <span>{combatState.enemyHullCurrent}/{combatState.enemyHullMax}</span>
                  </div>
                  <div className="h-2 bg-red-900/50 rounded-full">
                    <div className="h-full bg-red-500 rounded-full transition-all duration-300" style={{ width: `${(combatState.enemyHullCurrent / combatState.enemyHullMax) * 100}%` }}></div>
                  </div>
                </div>

                <div className="mb-8">
                  <div className="flex justify-between text-xs text-blue-300 mb-1">
                    <span>SHIELDS</span>
                    <span>{player.ship.shieldCurrent}</span>
                  </div>
                  <div className="h-2 bg-blue-900/50 rounded-full mb-2">
                    <div className="h-full bg-blue-500 rounded-full transition-all duration-300" style={{ width: `${(player.ship.shieldCurrent / player.ship.shieldMax) * 100}%` }}></div>
                  </div>
                  <div className="flex justify-between text-xs text-green-300 mb-1">
                    <span>HULL</span>
                    <span>{player.ship.hullCurrent}</span>
                  </div>
                  <div className="h-2 bg-green-900/50 rounded-full">
                    <div className="h-full bg-green-500 rounded-full transition-all duration-300" style={{ width: `${(player.ship.hullCurrent / player.ship.hullMax) * 100}%` }}></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                   <Button variant="danger" onClick={() => combatAction('ATTACK')}>FIRE WEAPONS</Button>
                   <Button variant="secondary" onClick={() => combatAction('REPAIR')}>REPAIR</Button>
                   <Button variant="secondary" className="col-span-2" onClick={() => combatAction('FLEE')}>EMERGENCY JUMP</Button>
                </div>

                <div className="mt-4 h-24 overflow-y-auto text-xs font-mono text-red-200 bg-black/40 p-2 rounded border border-red-900/30">
                   {combatState.log.slice(-5).map((l, i) => <div key={i}>&gt; {l}</div>)}
                </div>
             </div>
          </div>
        )}

      </main>

      <BottomNav currentView={view} onNavigate={setView} disabled={view === ViewState.COMBAT || (view === ViewState.MINING && player.activeMining !== null)} />
    </div>
  );
}

// --- MAIN APP (Wrapper) ---

export default function App() {
  const [user, setUser] = useState<string | null>(localStorage.getItem('st_current_user'));

  if (!user) {
    return <AuthScreen onLogin={(u) => {
      localStorage.setItem('st_current_user', u);
      setUser(u);
    }} />;
  }

  return (
    <GameSession 
      key={user} // Force remount on user change
      username={user} 
      onLogout={() => {
        localStorage.removeItem('st_current_user');
        setUser(null);
      }} 
    />
  );
}
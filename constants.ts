import { Item, Ship, System, SystemSpecialization, ItemType } from './types';

export const BANK_RATES = {
  SAVINGS_INTEREST: 0.02, // 2% per hour
  LOAN_INTEREST: 0.05, // 5% per hour
  LOAN_PAYMENT_INTERVAL: 6 * 60 * 60 * 1000, // 6 hours
  INTEREST_INTERVAL: 60 * 60 * 1000, // 1 hour
  AUTO_PAYMENT_PERCENT: 0.15 // 15% of loan balance paid automatically
};

export const ITEMS: Item[] = [
  // --- CONSUMABLES ---
  { id: 'mining_charge', name: 'Mining Surge Charge', type: 'INDUSTRIAL', basePrice: 150, volatility: 0.1 },

  // --- FOOD (Agricultural) ---
  { id: 'water', name: 'Purified Water', type: 'FOOD', basePrice: 10, volatility: 0.1 },
  { id: 'grain', name: 'Synth-Grain', type: 'FOOD', basePrice: 25, volatility: 0.2 },
  { id: 'meat', name: 'Protein Blocks', type: 'FOOD', basePrice: 50, volatility: 0.2 },
  { id: 'fruit', name: 'Exotic Fruits', type: 'FOOD', basePrice: 120, volatility: 0.4 },

  // --- MINING (Mining) ---
  { id: 'ore_iron', name: 'Iron Ore', type: 'MINING', basePrice: 40, volatility: 0.2 },
  { id: 'ore_titanium', name: 'Titanium Ore', type: 'MINING', basePrice: 90, volatility: 0.3 },
  { id: 'crystals', name: 'Raw Crystals', type: 'MINING', basePrice: 200, volatility: 0.5 },
  { id: 'gas', name: 'Nebula Gas', type: 'MINING', basePrice: 150, volatility: 0.3 },
  { id: 'gold', name: 'Gold Bullion', type: 'MINING', basePrice: 600, volatility: 0.4 },
  { id: 'platinum', name: 'Platinum Ingots', type: 'MINING', basePrice: 1200, volatility: 0.5 },
  { id: 'diamond', name: 'Indus. Diamonds', type: 'MINING', basePrice: 2500, volatility: 0.6 },

  // --- INDUSTRIAL (Industrial) ---
  { id: 'steel', name: 'Plasteel Alloy', type: 'INDUSTRIAL', basePrice: 100, volatility: 0.2 },
  { id: 'machinery', name: 'Heavy Machinery', type: 'INDUSTRIAL', basePrice: 350, volatility: 0.3 },
  { id: 'parts', name: 'Robot Parts', type: 'INDUSTRIAL', basePrice: 250, volatility: 0.3 },
  { id: 'polymers', name: 'Industrial Polymers', type: 'INDUSTRIAL', basePrice: 80, volatility: 0.2 },

  // --- FUEL (Refinery) ---
  { id: 'hydrogen', name: 'Liquid Hydrogen', type: 'FUEL', basePrice: 60, volatility: 0.2 },
  { id: 'helium', name: 'Helium-3', type: 'FUEL', basePrice: 180, volatility: 0.3 },
  { id: 'antimatter', name: 'Antimatter Cells', type: 'FUEL', basePrice: 1200, volatility: 0.6 },

  // --- TECH (Tech) ---
  { id: 'circuits', name: 'Micro-Circuits', type: 'TECH', basePrice: 200, volatility: 0.4 },
  { id: 'processors', name: 'Quantum Processors', type: 'TECH', basePrice: 600, volatility: 0.5 },
  { id: 'ai_cores', name: 'AI Cores', type: 'TECH', basePrice: 1500, volatility: 0.6 },
  { id: 'drones', name: 'Utility Drones', type: 'TECH', basePrice: 400, volatility: 0.3 },

  // --- MEDICAL (Medical) ---
  { id: 'bandages', name: 'Basic Medkits', type: 'MEDICAL', basePrice: 80, volatility: 0.2 },
  { id: 'stimpaks', name: 'Stimpaks', type: 'MEDICAL', basePrice: 250, volatility: 0.3 },
  { id: 'cybernetics', name: 'Cybernetic Limbs', type: 'MEDICAL', basePrice: 1000, volatility: 0.5 },
  { id: 'gene_therapy', name: 'Gene Therapies', type: 'MEDICAL', basePrice: 800, volatility: 0.4 },

  // --- WEAPONS (Military) ---
  { id: 'ammo', name: 'Projectile Ammo', type: 'WEAPONS', basePrice: 50, volatility: 0.2 },
  { id: 'plasma', name: 'Plasma Charges', type: 'WEAPONS', basePrice: 300, volatility: 0.4 },
  { id: 'explosives', name: 'Mining Charges', type: 'WEAPONS', basePrice: 150, volatility: 0.3 },
  { id: 'armor', name: 'Reactive Armor', type: 'WEAPONS', basePrice: 500, volatility: 0.3 },

  // --- LUXURY (Luxury) ---
  { id: 'liquor', name: 'Zero-G Liquor', type: 'LUXURY', basePrice: 300, volatility: 0.4 },
  { id: 'art', name: 'Alien Art', type: 'LUXURY', basePrice: 2500, volatility: 0.7 },
  { id: 'spices', name: 'Rare Spices', type: 'LUXURY', basePrice: 800, volatility: 0.5 },
];

export const SHIPS: Ship[] = [
  // --- TECH LEVEL 1 (Basic/Starter) ---
  {
    id: 'shuttle',
    name: 'Rusty Shuttle',
    class: 'Starter',
    cargoCapacity: 15,
    hullMax: 100,
    hullCurrent: 100,
    shieldMax: 20,
    shieldCurrent: 20,
    attack: 10,
    speed: 1.0, 
    fuelMax: 15,
    fuelCurrent: 15,
    price: 0,
    description: 'A basic transport vessel. Reliable but slow.',
    requiredTechLevel: 1
  },
  {
    id: 'miner_pod',
    name: 'Rockhopper Pod',
    class: 'Industrial',
    cargoCapacity: 30,
    hullMax: 120,
    hullCurrent: 120,
    shieldMax: 10,
    shieldCurrent: 10,
    attack: 5,
    speed: 0.8, 
    fuelMax: 20,
    fuelCurrent: 20,
    price: 2500,
    description: 'Converted mining pod. Slow, but holds more cargo than a shuttle.',
    requiredTechLevel: 1
  },
  {
    id: 'scrap_fighter',
    name: 'Scrap Fighter',
    class: 'Fighter',
    cargoCapacity: 8,
    hullMax: 80,
    hullCurrent: 80,
    shieldMax: 30,
    shieldCurrent: 30,
    attack: 25,
    speed: 1.5, 
    fuelMax: 12,
    fuelCurrent: 12,
    price: 3000,
    description: 'Cobbled together from salvage. It shoots, mostly.',
    requiredTechLevel: 1
  },

  // --- TECH LEVEL 2 (Frontier) ---
  {
    id: 'courier',
    name: 'Swift Dart',
    class: 'Courier',
    cargoCapacity: 12,
    hullMax: 70,
    hullCurrent: 70,
    shieldMax: 40,
    shieldCurrent: 40,
    attack: 15,
    speed: 2.2, 
    fuelMax: 35,
    fuelCurrent: 35,
    price: 8000,
    description: 'Designed for fast data delivery between sectors.',
    requiredTechLevel: 2
  },
  {
    id: 'freighter',
    name: 'Mule Freighter',
    class: 'Transport',
    cargoCapacity: 80,
    hullMax: 300,
    hullCurrent: 300,
    shieldMax: 50,
    shieldCurrent: 50,
    attack: 15,
    speed: 0.7, 
    fuelMax: 40,
    fuelCurrent: 40,
    price: 12000,
    description: 'Heavy duty cargo hauler. Slow, but profitable.',
    requiredTechLevel: 2
  },
  {
    id: 'patrol',
    name: 'Enforcer',
    class: 'Patrol',
    cargoCapacity: 15,
    hullMax: 140,
    hullCurrent: 140,
    shieldMax: 60,
    shieldCurrent: 60,
    attack: 35,
    speed: 1.4, 
    fuelMax: 25,
    fuelCurrent: 25,
    price: 15000,
    description: 'Standard issue system security vessel.',
    requiredTechLevel: 2
  },

  // --- TECH LEVEL 3 (Civilized) ---
  {
    id: 'scout',
    name: 'Hermes Scout',
    class: 'Explorer',
    cargoCapacity: 10,
    hullMax: 80,
    hullCurrent: 80,
    shieldMax: 40,
    shieldCurrent: 40,
    attack: 15,
    speed: 2.5, 
    fuelMax: 50,
    fuelCurrent: 50,
    price: 3500, 
    description: 'Built for speed. Perfect for mapping the galaxy quickly.',
    requiredTechLevel: 3
  },
  {
    id: 'fighter',
    name: 'Arrow Interceptor',
    class: 'Fighter',
    cargoCapacity: 20,
    hullMax: 150,
    hullCurrent: 150,
    shieldMax: 100,
    shieldCurrent: 100,
    attack: 50,
    speed: 1.8,
    fuelMax: 30,
    fuelCurrent: 30,
    price: 25000,
    description: 'Military grade interceptor with enhanced weapons systems.',
    requiredTechLevel: 3
  },
  {
    id: 'transport_med',
    name: 'Star Ferry',
    class: 'Transport',
    cargoCapacity: 120,
    hullMax: 400,
    hullCurrent: 400,
    shieldMax: 80,
    shieldCurrent: 80,
    attack: 25,
    speed: 0.9,
    fuelMax: 60,
    fuelCurrent: 60,
    price: 35000,
    description: 'Reliable mid-range transport for established trade routes.',
    requiredTechLevel: 3
  },

  // --- TECH LEVEL 4 (Advanced) ---
  {
    id: 'frigate',
    name: 'Cobra Frigate',
    class: 'Warship',
    cargoCapacity: 40,
    hullMax: 400,
    hullCurrent: 400,
    shieldMax: 200,
    shieldCurrent: 200,
    attack: 75,
    speed: 1.2,
    fuelMax: 50,
    fuelCurrent: 50,
    price: 65000,
    description: 'A balance of firepower and durability for dangerous sectors.',
    requiredTechLevel: 4
  },
  {
    id: 'stealth',
    name: 'Void Stalker',
    class: 'Stealth',
    cargoCapacity: 30,
    hullMax: 200,
    hullCurrent: 200,
    shieldMax: 150,
    shieldCurrent: 150,
    attack: 90,
    speed: 3.0,
    fuelMax: 45,
    fuelCurrent: 45,
    price: 90000,
    description: 'High-tech stealth corvette. Strikes from nowhere.',
    requiredTechLevel: 4
  },
  {
    id: 'hauler_hvy',
    name: 'Behemoth Hauler',
    class: 'Transport',
    cargoCapacity: 250,
    hullMax: 800,
    hullCurrent: 800,
    shieldMax: 100,
    shieldCurrent: 100,
    attack: 20,
    speed: 0.5, 
    fuelMax: 90,
    fuelCurrent: 90,
    price: 150000,
    description: 'Massive industrial transport. Moves like a moon.',
    requiredTechLevel: 4
  },

  // --- TECH LEVEL 5 (High Tech) ---
  {
    id: 'cruiser',
    name: 'Aegis Cruiser',
    class: 'Capital',
    cargoCapacity: 100,
    hullMax: 1200,
    hullCurrent: 1200,
    shieldMax: 600,
    shieldCurrent: 600,
    attack: 120,
    speed: 0.9,
    fuelMax: 100,
    fuelCurrent: 100,
    price: 450000,
    description: 'A floating fortress. Dominates any engagement.',
    requiredTechLevel: 5
  },
  {
    id: 'dreadnought',
    name: 'Nova Dreadnought',
    class: 'Capital',
    cargoCapacity: 200,
    hullMax: 2000,
    hullCurrent: 2000,
    shieldMax: 1000,
    shieldCurrent: 1000,
    attack: 250,
    speed: 0.6,
    fuelMax: 150,
    fuelCurrent: 150,
    price: 1200000,
    description: 'The pinnacle of destruction. Requires massive fuel upkeep.',
    requiredTechLevel: 5
  },
  {
    id: 'luxury',
    name: 'Nebula Yacht',
    class: 'Luxury',
    cargoCapacity: 60,
    hullMax: 300,
    hullCurrent: 300,
    shieldMax: 300,
    shieldCurrent: 300,
    attack: 40,
    speed: 3.5,
    fuelMax: 80,
    fuelCurrent: 80,
    price: 800000,
    description: 'Speed and style for the discerning trillionaire.',
    requiredTechLevel: 5
  },
  {
    id: 'prototype',
    name: 'Phoenix X-1',
    class: 'Experimental',
    cargoCapacity: 80,
    hullMax: 500,
    hullCurrent: 500,
    shieldMax: 500,
    shieldCurrent: 500,
    attack: 200,
    speed: 4.0, 
    fuelMax: 250,
    fuelCurrent: 250,
    price: 2500000,
    description: 'Experimental technology. The fastest ship in the sector.',
    requiredTechLevel: 5
  }
];

// Map Specialization to Item Types it produces
const SPEC_PRODUCES: Record<SystemSpecialization, ItemType[]> = {
  'AGRICULTURAL': ['FOOD'],
  'MINING': ['MINING'],
  'INDUSTRIAL': ['INDUSTRIAL'],
  'REFINERY': ['FUEL'],
  'TECH': ['TECH'],
  'MEDICAL': ['MEDICAL'],
  'MILITARY': ['WEAPONS'],
  'LUXURY': ['LUXURY'],
  'GENERAL': []
};

export const generateMarket = (techLevel: number, specialization: SystemSpecialization): any[] => {
  const produces = SPEC_PRODUCES[specialization] || [];

  return ITEMS.map(item => {
    const isLocalProduct = produces.includes(item.type);
    
    // Base fluctuation
    const flux = (Math.random() - 0.5) * item.volatility;
    const techMod = 1 + ((techLevel - 3) * 0.05);
    
    // Pricing Logic
    // If produced locally (Supply) -> Cheaper (e.g. 0.8x)
    // If not produced locally (Demand) -> More expensive (e.g. 1.2x)
    const supplyDemandMod = isLocalProduct ? 0.8 : 1.2;

    let price = Math.round(item.basePrice * techMod * supplyDemandMod * (1 + flux));
    
    // Clamp Prices
    const minPrice = Math.round(item.basePrice * 0.5);
    const maxPrice = Math.round(item.basePrice * 1.5);
    price = Math.max(minPrice, Math.min(maxPrice, price));
    
    // Availability
    // If produced locally -> Quantity available
    // If not produced locally -> Quantity 0 (Demand only)
    let quantity = 0;
    if (isLocalProduct) {
      quantity = Math.round(Math.random() * 50 * techLevel) + 20;
    }
    
    return {
      itemId: item.id,
      price,
      quantity
    };
  });
};

const FIXED_SYSTEMS: System[] = [
  { id: 'sol', name: 'Sol Prime', x: 50, y: 50, color: '#fbbf24', techLevel: 3, specialization: 'GENERAL', market: [], description: 'The cradle of humanity. A general trade hub.' }, // Special case, handled below
  { id: 'alpha', name: 'Alpha Centauri', x: 65, y: 40, color: '#f87171', techLevel: 2, specialization: 'MINING', market: [], description: 'Rocky moons rich in minerals.' },
  { id: 'sirius', name: 'Sirius B', x: 30, y: 70, color: '#60a5fa', techLevel: 4, specialization: 'TECH', market: [], description: 'High-tech research stations.' },
  { id: 'vega', name: 'Vega', x: 80, y: 80, color: '#a78bfa', techLevel: 5, specialization: 'LUXURY', market: [], description: 'A playground for the elite.' },
  { id: 'wolf', name: 'Wolf 359', x: 20, y: 30, color: '#ef4444', techLevel: 1, specialization: 'REFINERY', market: [], description: 'Fuel refineries orbiting a red dwarf.' },
];

// Fix initial fixed systems markets
FIXED_SYSTEMS.forEach(s => {
  if (s.id === 'sol') {
    // Sol is special, sells everything
    s.market = ITEMS.map(item => ({
       itemId: item.id,
       price: Math.round(item.basePrice * (1 + (Math.random() - 0.5) * 0.1)),
       quantity: 100
    }));
  } else {
    s.market = generateMarket(s.techLevel, s.specialization);
  }
});

const SPECIALIZATIONS: SystemSpecialization[] = ['AGRICULTURAL', 'TECH', 'MEDICAL', 'MILITARY', 'INDUSTRIAL', 'MINING', 'REFINERY', 'LUXURY'];

export const INITIAL_SYSTEMS = (() => {
  const systems: System[] = [...FIXED_SYSTEMS];
  const getDist = (x1: number, y1: number, x2: number, y2: number) => Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
  const usedNames = new Set(systems.map(s => s.name));
  const NAMES = ['Andromeda', 'Antlia', 'Apus', 'Aquarius', 'Aquila', 'Ara', 'Aries', 'Auriga', 'Bootes', 'Caelum', 'Cancer', 'Canis', 'Carina', 'Cassiopeia', 'Centaurus', 'Cepheus', 'Cetus', 'Chamaeleon', 'Circinus', 'Columba', 'Coma', 'Corona', 'Corvus', 'Crater', 'Crux', 'Cygnus', 'Delphinus', 'Dorado', 'Draco', 'Equuleus', 'Eridanus', 'Fornax', 'Gemini', 'Grus', 'Hercules', 'Horologium', 'Hydra', 'Hydrus', 'Indus', 'Lacerta', 'Leo', 'Lepus', 'Libra', 'Lupus', 'Lynx', 'Lyra', 'Mensa', 'Monoceros', 'Musca', 'Norma', 'Octans', 'Ophiuchus', 'Orion', 'Pavo', 'Pegasus', 'Perseus', 'Phoenix', 'Pictor', 'Pisces', 'Puppis', 'Pyxis', 'Reticulum', 'Sagitta', 'Sagittarius', 'Scorpius', 'Sculptor', 'Scutum', 'Serpens', 'Sextans', 'Taurus', 'Telescopium', 'Triangulum', 'Tucana', 'Ursa', 'Vela', 'Virgo', 'Volans', 'Vulpecula', 'Kepler', 'Gliese', 'Trappist', 'Ross', 'Barnard', 'Luyten', 'Kapteyn', 'Lalande', 'Struve', 'Wolf', 'Bessel', 'Caille', 'Herschel'];
  const PREFIXES = ['Alpha', 'Beta', 'Gamma', 'Delta', 'New', 'Proxima', 'San', 'Fort'];
  const COLORS = ['#fbbf24', '#f87171', '#60a5fa', '#a78bfa', '#ef4444', '#34d399', '#f472b6', '#fb923c', '#a3e635', '#22d3ee'];

  for (let i = 0; i < 645; i++) {
    let x = 0, y = 0, valid = false;
    let attempts = 0;
    while (!valid && attempts < 50) {
      x = Math.floor(Math.random() * 96) + 2;
      y = Math.floor(Math.random() * 96) + 2;
      if (!systems.some(s => getDist(x, y, s.x, s.y) < 1.5)) valid = true;
      attempts++;
    }

    let name = '';
    attempts = 0;
    while ((!name || usedNames.has(name)) && attempts < 20) {
        if(Math.random() > 0.5) name = `${NAMES[Math.floor(Math.random()*NAMES.length)]} ${Math.floor(Math.random()*900)+100}`;
        else name = `${PREFIXES[Math.floor(Math.random()*PREFIXES.length)]} ${NAMES[Math.floor(Math.random()*NAMES.length)]}`;
        attempts++;
    }
    if (!name || usedNames.has(name)) name = `Sector ${i}-${Math.floor(Math.random()*1000)}`;
    
    usedNames.add(name);
    const techLevel = Math.floor(Math.random() * 5) + 1;
    const specialization = SPECIALIZATIONS[Math.floor(Math.random() * SPECIALIZATIONS.length)];

    systems.push({
      id: `sys-gen-${i}`,
      name,
      x,
      y,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      techLevel,
      specialization,
      market: generateMarket(techLevel, specialization),
      description: ''
    });
  }
  return systems;
})();
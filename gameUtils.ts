import { Mission } from './types';

// Procedural Generation Data Pools
const SYSTEM_ADJECTIVES = [
  'Barren', 'Thriving', 'Volcanic', 'Ice-bound', 'Radioactive', 'Lush', 'Industrial', 
  'Desolate', 'Ancient', 'High-tech', 'Lawless', 'Foggy', 'Crystalline', 'Stormy', 'Neon-lit',
  'Shadowy', 'Sun-scorched', 'Frozen', 'Cybernetic', 'Overgrown'
];

const SYSTEM_FEATURES = [
  'mining colonies', 'asteroid fields', 'gas giant refineries', 'orbital shipyards', 
  'pirate strongholds', 'research stations', 'alien ruins', 'luxury resorts', 
  'military outposts', 'trade hubs', 'debris fields', 'binary stars',
  'quantum gates', 'terraforming platforms', 'rogue planets', 'nebula clouds'
];

const CARGO_TYPES = [
  'Medical Supplies', 'Titanium Ore', 'Microchips', 'Fusion Cells', 
  'Ancient Artifacts', 'Water Rations', 'Hydro-Processors', 'Quantum Drives',
  'Cyber-Limbs', 'Rare Spices'
];

const FACTIONS = [
  'Trade Federation', 'Crimson Syndicate', 'Solar Navy', 'Outer Rim Alliance', 
  'Mining Guild', 'Techno-Priests', 'Free Traders'
];

const BOUNTY_TARGETS = [
  '"Red" Jack', 'Viper', 'Cpt. Blackbeard', 'Nova', 'The Shade', 
  'Unit 734', 'Kyra the Cruel', 'Subject Zero', 'The Mechanic', 'Baron Z'
];

const PATROL_LOCATIONS = [
  'Asteroid Belt', 'Shipping Lanes', 'Outer Rim', 'Jump Gate', 'Refinery Orbit',
  'Deep Space Comms Buoy', 'Planetary Ring'
];

export const generateMissions = async (systemName: string, level: number): Promise<Mission[]> => {
  const missions: Mission[] = [];
  const count = 2 + Math.floor(Math.random() * 3); // 2 to 4 missions

  for (let i = 0; i < count; i++) {
    const typeRoll = Math.random();
    let type: 'DELIVERY' | 'BOUNTY' | 'PATROL';
    let title = '';
    let description = '';
    let reward = 0;
    
    // Scale difficulty with player level, allowing for some harder missions
    const difficulty = Math.max(1, Math.min(5, Math.floor(level + (Math.random() * 2 - 0.5))));
    const faction = FACTIONS[Math.floor(Math.random() * FACTIONS.length)];

    if (typeRoll < 0.4) {
      type = 'DELIVERY';
      const cargo = CARGO_TYPES[Math.floor(Math.random() * CARGO_TYPES.length)];
      title = `Deliver ${cargo}`;
      description = `The ${faction} requires an urgent delivery of ${cargo} to a station in the ${systemName} sector. Pirates are known to operate in the area.`;
      reward = (200 * difficulty) + Math.floor(Math.random() * 100);
    } else if (typeRoll < 0.7) {
      type = 'BOUNTY';
      const target = BOUNTY_TARGETS[Math.floor(Math.random() * BOUNTY_TARGETS.length)];
      title = `Wanted: ${target}`;
      description = `A heavy bounty has been posted for ${target} by the ${faction}. Last seen operating near ${systemName}. Engagement authorised.`;
      reward = (400 * difficulty) + Math.floor(Math.random() * 200);
    } else {
      type = 'PATROL';
      const loc = PATROL_LOCATIONS[Math.floor(Math.random() * PATROL_LOCATIONS.length)];
      title = `Patrol ${loc}`;
      description = `Security forces from the ${faction} need assistance patrolling the ${loc} in ${systemName}. Report and engage any hostile activity.`;
      reward = (150 * difficulty) + Math.floor(Math.random() * 100);
    }

    missions.push({
      id: `mission-${Date.now()}-${i}-${Math.random()}`,
      title,
      description,
      reward,
      xpReward: Math.floor(reward / 10),
      type,
      difficulty
    });
  }

  // Return as promise to maintain compatibility with existing async implementation
  return Promise.resolve(missions);
};

export const generateSystemLore = async (systemName: string): Promise<string> => {
  const adj = SYSTEM_ADJECTIVES[Math.floor(Math.random() * SYSTEM_ADJECTIVES.length)];
  const feature = SYSTEM_FEATURES[Math.floor(Math.random() * SYSTEM_FEATURES.length)];
  const lore = `A ${adj.toLowerCase()} system dominated by ${feature}. Pilots are advised to exercise caution in this sector.`;
  return Promise.resolve(lore);
};
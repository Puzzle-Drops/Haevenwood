// ============================================
// HAEVENWOOD - CONSTANTS
// All magic numbers and configuration values
// ============================================

// === DISPLAY ===
export const GAME_WIDTH = 1920;
export const GAME_HEIGHT = 1080;
export const ASPECT_RATIO = 16 / 9;

// === ISOMETRIC ===
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

// === COLORS ===
export const COLORS = {
    // UI
    background: 0x1a1a1a,
    panelBg: 0x000000,
    panelBorder: 0x444444,
    text: 0xe0e0e0,
    textMuted: 0x888888,
    
    // Resources
    health: 0x8b0000,
    healthBright: 0xcc0000,
    mana: 0x000080,
    manaBright: 0x0000cc,
    energy: 0xb8860b,
    energyBright: 0xdaa520,
    
    // Elements
    physical: 0x888888,
    fire: 0xff4500,
    cold: 0x00bfff,
    lightning: 0xffd700,
    chaos: 0x9400d3,
    
    // Entities
    player: 0x4a86c7,
    playerOutline: 0x2a5687,
    enemy: 0x666666,
    enemyAggro: 0x884444,
    enraged: 0xffd700,
    boss: 0xff0000,
    
    // Dungeon
    floor: 0x2d2d2d,
    floorAlt: 0x252525,
    wall: 0x1a1a1a,
    wallTop: 0x333333,
    corridor: 0x222222,
    
    // Village
    fountain: 0x4a86c7,
    fountainWater: 0x6ab4f2,
    vendor: 0x8b4513,
    portal: 0x9400d3,
    portalGlow: 0xba55d3
};

// === PLAYER BASE STATS ===
// These are the BASE values before any attributes are applied
export const BASE_STATS = {
    hp: 100,
    mana: 100,
    energy: 100,
    hpRegen: 1,        // per second
    manaRegen: 1,      // per second
    energyRegen: 1,    // per second
    baseDamage: 10,
    attackSpeed: 0.5,  // attacks per second
    moveSpeed: 10,     // world units per second (from design doc)
    critChance: 0.05,  // 5%
    critDamage: 1.5    // 150%
};

// === ATTRIBUTE SCALING ===
// Per point of each attribute
export const ATTRIBUTE_SCALING = {
    strength: { 
        hp: 10, 
        hpRegen: 0.1 
    },
    agility: { 
        attackSpeedPercent: 0.01,  // +1% per point
        moveSpeedPercent: 0.01     // +1% per point
    },
    intelligence: { 
        mana: 10, 
        manaRegen: 0.1 
    },
    endurance: { 
        energy: 10, 
        energyRegen: 0.1 
    }
};

// === ENERGY SYSTEM ===
export const ENERGY = {
    perAttack: 2,           // Energy cost per attack
    perUnitMoved: 0.1,      // Energy cost per world unit moved (from design doc)
    minMultiplier: 0.25     // Speed multiplier at 0 energy
};

// === COMBAT ===
export const COMBAT = {
    meleeRange: 1.5,        // World units for melee (Axe, Shield)
    rangedRange: 10,        // World units for ranged (Bow, Wand, Quiver, Tome)
    aggroRange: 5,          // World units for enemy aggro
    interactionRange: 3     // World units for NPC/object interaction
};

// Note: World units are used in game logic. 
// Screen conversion happens via isometric.js
// Roughly: 1 world unit = ~6 screen pixels at default zoom

// === WORLD TO SCREEN SCALE ===
// Used to convert world units to approximate screen distances for rendering
export const WORLD_SCALE = 10; // Multiplier for rendering purposes

// === ENEMY STATS ===
export const ENEMY = {
    // Base formula: HP = 10 + 0.2 * level^2
    baseHp: 10,
    hpPerLevelSq: 0.2,
    
    // Base formula: Damage = 5 + 0.0002 * level^2
    baseDamage: 5,
    damagePerLevelSq: 0.0002,
    
    // Movement and attack
    moveSpeed: 8,          // world units per second
    attackSpeed: 0.5,      // attacks per second
    aggroRange: 5,         // world units
    
    // Enraged modifiers (1/100 spawn chance)
    enragedChance: 0.01,
    enragedStatMult: 5,    // HP and damage x5
    enragedSpeedMult: 2,   // Move speed x2
    enragedRewardMult: 20, // XP and currency x20
    
    // Boss modifiers
    bossStatMult: 50,      // HP and damage x50
    bossResistBonus: 0.10  // +10% to all resists
};

// === XP & LEVELING ===
export const XP = {
    baseKillsToLevel: 500,      // Kills needed at level 1-9
    killsIncreasePerTier: 500,  // Additional kills per 5 levels after 10
    xpPerEnemyLevel: 10,        // XP = enemy_level * 10
    penaltyPerLevelDiff: 0.1,   // -10% XP per level above enemy
    maxPenalty: 1.0             // No XP if 10+ levels above
};

// === CURRENCY ===
export const CURRENCY = {
    silverPerLevel: 2,     // silver = enemy_level * 2
    enragedMult: 20,       // Enraged enemies drop 20x
    bossMult: 50,          // Bosses drop 50x
    conversionRate: 1000,  // 1000 silver = 1 gold, 1000 gold = 1 diamond
    conversionTax: 0.25    // 25% tax on manual conversion
};

// === DUNGEONS ===
export const DUNGEON = {
    // Size formula: width = 800 + tier * 20, height = 600 + tier * 15
    baseWidth: 800,
    widthPerTier: 20,
    baseHeight: 600,
    heightPerTier: 15,
    
    // Enemy count: 50 + tier * 5
    baseEnemies: 50,
    enemiesPerTier: 5,
    
    // Hunt respawn timer
    respawnTime: 2.5,  // seconds
    
    // BSP generation (Phase 3)
    minRoomSize: 80,
    maxRoomSize: 200,
    corridorWidth: 60,
    splitVariance: 0.3
};

// === VILLAGE ===
export const VILLAGE = {
    width: 20,              // World units
    height: 15,             // World units
    fountainRadius: 2,      // World units - heal when within this distance
    interactionRange: 3     // World units - click to interact
};

// === RENDERING ===
export const RENDER = {
    cameraLerpSpeed: 0.08,      // Camera smoothing (0-1)
    damageNumberDuration: 1000, // Milliseconds
    enragedPulseSpeed: 2,       // Pulses per second
    sortUpdateInterval: 100     // Milliseconds between y-sort updates
};

// === ITEM TIERS ===
export const ITEM_TIERS = {
    primaryPointsPerTier: 20,   // Primary stat points = tier * 20
    subRollPointsPerTier: 10,   // Sub roll points = tier * 10 (each)
    minRollPercent: 0.5,        // Min roll = 50% of points
    maxRollPercent: 2.0,        // Max roll = 200% of points
    minSubRolls: 1,             // Minimum sub-rolls per item
    maxSubRolls: 4              // Maximum sub-rolls per item
};

// === STAT COSTS (points per 1 stat value) ===
export const STAT_COSTS = {
    // Core attributes (1:1)
    strength: 1,
    agility: 1,
    intelligence: 1,
    endurance: 1,
    
    // Flat resources (10:1 - 1 point = 10 stat)
    flatHp: 0.1,
    flatMana: 0.1,
    flatEnergy: 0.1,
    
    // Regen (1:5 - 5 points = 1 regen/sec)
    hpRegen: 5,
    manaRegen: 5,
    energyRegen: 5
    
    // Note: Scaling stats (resist, crit) use points directly
    // with the scaling formula from formulas.js
};

// === ELEMENTS ===
export const ELEMENTS = ['physical', 'fire', 'cold', 'lightning', 'chaos'];

// === RESISTANCES ===
// Base values per position in element order
export const RESIST_BASES = [0.50, 0.25, 0.10, 0.00];
export const RESIST_PER_TIER = 0.005; // +0.5% per tier
export const RESIST_CAP = 0.95;       // 95% max

// === LEVEL CAP ===
export const LEVEL_CAP = 1000;
export const TIER_CAP = 100;

// === TRIAL REWARDS ===
export const TRIAL = {
    itemDropChance: 0.25,      // 25% base drop chance
    fortuneBonus: 0.25         // +25% from Fortune amulet
};

// === DEBUG ===
export const DEBUG = {
    enabled: false,
    showHitboxes: false,
    showStats: false,
    logCombat: false
};

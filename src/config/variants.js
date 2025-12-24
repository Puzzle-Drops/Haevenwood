// ============================================
// HAEVENWOOD - VARIANTS
// Item and enemy variant configurations
// ============================================

// === EQUIPMENT SLOT VARIANTS ===
// Maps slot + archetype to variant name

export const SLOT_VARIANTS = {
    weapon: {
        strength: 'axe',
        agility: 'bow',
        intelligence: 'wand'
    },
    offhand: {
        strength: 'shield',
        agility: 'quiver',
        intelligence: 'tome'
    },
    helmet: {
        strength: 'helmet',
        agility: 'coif',
        intelligence: 'hood'
    },
    chest: {
        strength: 'plate',
        agility: 'leather',
        intelligence: 'robe'
    },
    legs: {
        strength: 'greaves',
        agility: 'leggings',
        intelligence: 'skirt'
    },
    cape: {
        strength: 'cloak',
        agility: 'cape',
        intelligence: 'mantle'
    },
    amulet: null,  // Random primary stat
    ring: null     // Random primary stat
};

// === VARIANT DISPLAY NAMES ===

export const VARIANT_NAMES = {
    // Weapons
    axe: 'Axe',
    bow: 'Bow',
    wand: 'Wand',
    
    // Offhands
    shield: 'Shield',
    quiver: 'Quiver',
    tome: 'Tome',
    
    // Helmets
    helmet: 'Helmet',
    coif: 'Coif',
    hood: 'Hood',
    
    // Chests
    plate: 'Plate',
    leather: 'Leather Armor',
    robe: 'Robe',
    
    // Legs
    greaves: 'Greaves',
    leggings: 'Leggings',
    skirt: 'Skirt',
    
    // Capes
    cloak: 'Cloak',
    cape: 'Cape',
    mantle: 'Mantle',
    
    // Accessories
    amulet: 'Amulet',
    ring: 'Ring'
};

// === VARIANT PRIMARY STATS ===
// Which stat is the primary for each variant

export const VARIANT_PRIMARY = {
    // Strength variants
    axe: 'strength',
    shield: 'strength',
    helmet: 'strength',
    plate: 'strength',
    greaves: 'strength',
    cloak: 'strength',
    
    // Agility variants
    bow: 'agility',
    quiver: 'agility',
    coif: 'agility',
    leather: 'agility',
    leggings: 'agility',
    cape: 'agility',
    
    // Intelligence variants
    wand: 'intelligence',
    tome: 'intelligence',
    hood: 'intelligence',
    robe: 'intelligence',
    skirt: 'intelligence',
    mantle: 'intelligence',
    
    // Accessories (random)
    amulet: null,
    ring: null
};

// === VARIANT POWER STATS (Weapons only) ===
// Which attribute provides bonus damage

export const VARIANT_POWER = {
    axe: 'strength',
    bow: 'agility',
    wand: 'intelligence'
};

// === WEAPON ELEMENTS ===
// Elements that can roll on weapons

export const WEAPON_ELEMENTS = ['physical', 'fire', 'cold', 'lightning', 'chaos'];

// === ELEMENT COLORS ===

export const ELEMENT_COLORS = {
    physical: 0x888888,
    fire: 0xff4500,
    cold: 0x00bfff,
    lightning: 0xffd700,
    chaos: 0x9400d3
};

// === ELEMENT NAMES ===

export const ELEMENT_NAMES = {
    physical: 'Physical',
    fire: 'Fire',
    cold: 'Cold',
    lightning: 'Lightning',
    chaos: 'Chaos'
};

// === RARITY TIERS (for visual styling) ===

export const RARITY_TIERS = {
    1: { name: 'Common', color: 0x888888, minTier: 1, maxTier: 10 },
    2: { name: 'Uncommon', color: 0x1eff00, minTier: 11, maxTier: 30 },
    3: { name: 'Rare', color: 0x0070dd, minTier: 31, maxTier: 50 },
    4: { name: 'Epic', color: 0xa335ee, minTier: 51, maxTier: 75 },
    5: { name: 'Legendary', color: 0xff8000, minTier: 76, maxTier: 100 }
};

/**
 * Get rarity tier from item tier
 */
export function getRarityFromTier(tier) {
    if (tier <= 10) return RARITY_TIERS[1];
    if (tier <= 30) return RARITY_TIERS[2];
    if (tier <= 50) return RARITY_TIERS[3];
    if (tier <= 75) return RARITY_TIERS[4];
    return RARITY_TIERS[5];
}

// === ENEMY VARIANTS ===

export const ENEMY_TYPES = {
    wolf: {
        name: 'Wolf',
        tier: [0, 10],
        moveSpeedMult: 1.0,
        attackSpeedMult: 1.0,
        hpMult: 1.0,
        damageMult: 1.0
    },
    spider: {
        name: 'Spider',
        tier: [5, 25],
        moveSpeedMult: 1.2,
        attackSpeedMult: 1.3,
        hpMult: 0.8,
        damageMult: 0.9
    },
    skeleton: {
        name: 'Skeleton',
        tier: [10, 40],
        moveSpeedMult: 0.9,
        attackSpeedMult: 1.0,
        hpMult: 1.0,
        damageMult: 1.1
    },
    orc: {
        name: 'Orc',
        tier: [20, 50],
        moveSpeedMult: 0.85,
        attackSpeedMult: 0.8,
        hpMult: 1.5,
        damageMult: 1.3
    },
    demon: {
        name: 'Demon',
        tier: [40, 70],
        moveSpeedMult: 1.0,
        attackSpeedMult: 1.1,
        hpMult: 1.2,
        damageMult: 1.2
    },
    dragon: {
        name: 'Dragon',
        tier: [60, 100],
        moveSpeedMult: 0.8,
        attackSpeedMult: 0.7,
        hpMult: 2.0,
        damageMult: 1.5
    }
};

/**
 * Get enemy type for a dungeon tier
 */
export function getEnemyTypeForTier(tier) {
    const validTypes = Object.entries(ENEMY_TYPES)
        .filter(([_, config]) => tier >= config.tier[0] && tier <= config.tier[1])
        .map(([type, _]) => type);
    
    if (validTypes.length === 0) {
        return 'wolf'; // Default fallback
    }
    
    return validTypes[Math.floor(Math.random() * validTypes.length)];
}

// === BOSS VARIANTS ===

export const BOSS_NAMES = [
    'Ravager', 'Destroyer', 'Nightmare', 'Terror', 'Dread',
    'Bane', 'Scourge', 'Havoc', 'Ruin', 'Doom',
    'Wrath', 'Fury', 'Malice', 'Horror', 'Chaos',
    'Shadow', 'Void', 'Abyss', 'Inferno', 'Frost'
];

/**
 * Generate a random boss name
 */
export function generateBossName(baseType) {
    const prefix = BOSS_NAMES[Math.floor(Math.random() * BOSS_NAMES.length)];
    const typeName = ENEMY_TYPES[baseType]?.name || 'Beast';
    return `${prefix} ${typeName}`;
}

// === STAT DISPLAY NAMES ===

export const STAT_NAMES = {
    strength: 'Strength',
    agility: 'Agility',
    intelligence: 'Intelligence',
    endurance: 'Endurance',
    flatHp: 'Health',
    flatMana: 'Mana',
    flatEnergy: 'Energy',
    hpRegen: 'HP Regen',
    manaRegen: 'Mana Regen',
    energyRegen: 'Energy Regen',
    critChance: 'Critical Chance',
    critDamage: 'Critical Damage',
    physicalResist: 'Physical Resist',
    fireResist: 'Fire Resist',
    coldResist: 'Cold Resist',
    lightningResist: 'Lightning Resist'
};

// === SUB-ROLL STAT POOL ===
// Stats that can appear as sub-rolls on items

export const SUB_ROLL_STATS = [
    'strength',
    'agility',
    'intelligence',
    'endurance',
    'flatHp',
    'flatMana',
    'flatEnergy',
    'hpRegen',
    'manaRegen',
    'energyRegen',
    'critChance',
    'critDamage',
    'physicalResist',
    'fireResist',
    'coldResist',
    'lightningResist'
];

/**
 * Get random sub-roll stats (excluding primary)
 */
export function getRandomSubRollStats(count, excludeStat = null) {
    const available = SUB_ROLL_STATS.filter(s => s !== excludeStat);
    const selected = [];
    
    for (let i = 0; i < count && available.length > 0; i++) {
        const index = Math.floor(Math.random() * available.length);
        selected.push(available.splice(index, 1)[0]);
    }
    
    return selected;
}

// === SLOT DISPLAY ORDER ===

export const SLOT_ORDER = [
    'amulet', 'helmet', 'cape',
    'weapon', 'chest', 'offhand',
    'ring1', 'legs', 'ring2'
];

// === VENDOR SLOT ORDER ===

export const VENDOR_SLOT_ORDER = [
    'amulet', 'helmet', 'cape',
    'weapon', 'chest', 'offhand',
    'ring', 'legs'
];

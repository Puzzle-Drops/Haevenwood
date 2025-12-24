// ============================================
// HAEVENWOOD - FORMULAS
// All calculation functions
// ============================================

import * as C from './constants.js';

// === WORLD/SCREEN CONVERSION ===

/**
 * Convert world units to screen units for rendering
 * World units are small (player moves ~10 units/sec)
 * Screen units are larger for visual clarity
 */
export function worldToScreenScale(worldUnits) {
    return worldUnits * C.WORLD_SCALE;
}

/**
 * Convert screen units to world units
 */
export function screenToWorldScale(screenUnits) {
    return screenUnits / C.WORLD_SCALE;
}

// === PLAYER STAT CALCULATIONS ===

/**
 * Calculate derived stats from base + attributes + equipment
 */
export function calculatePlayerStats(player) {
    const attrs = player.attributes;
    
    // Get equipment bonuses (imported dynamically to avoid circular deps)
    let equipBonuses = null;
    try {
        // Try to get equipment bonuses if items system is loaded
        const itemsModule = window.itemsModule;
        if (itemsModule && itemsModule.getEquipmentBonuses) {
            equipBonuses = itemsModule.getEquipmentBonuses();
        }
    } catch (e) {
        // Items system not loaded yet, use defaults
    }
    
    // Default equipment bonuses if not available
    if (!equipBonuses) {
        equipBonuses = {
            strength: 0, agility: 0, intelligence: 0, endurance: 0,
            flatHp: 0, flatMana: 0, flatEnergy: 0,
            hpRegen: 0, manaRegen: 0, energyRegen: 0,
            critChancePoints: 0, critDamagePoints: 0,
            physicalResistPoints: 0, fireResistPoints: 0,
            coldResistPoints: 0, lightningResistPoints: 0
        };
    }
    
    // Total attributes (base + equipment)
    const totalStr = attrs.strength + (equipBonuses.strength || 0);
    const totalAgi = attrs.agility + (equipBonuses.agility || 0);
    const totalInt = attrs.intelligence + (equipBonuses.intelligence || 0);
    const totalEnd = attrs.endurance + (equipBonuses.endurance || 0);
    
    // Start with base stats
    const stats = {
        maxHp: C.BASE_STATS.hp,
        maxMana: C.BASE_STATS.mana,
        maxEnergy: C.BASE_STATS.energy,
        hpRegen: C.BASE_STATS.hpRegen,
        manaRegen: C.BASE_STATS.manaRegen,
        energyRegen: C.BASE_STATS.energyRegen,
        baseDamage: C.BASE_STATS.baseDamage,
        attackSpeed: C.BASE_STATS.attackSpeed,
        moveSpeed: C.BASE_STATS.moveSpeed,
        critChance: C.BASE_STATS.critChance,
        critDamage: C.BASE_STATS.critDamage,
        resists: { physical: 0, fire: 0, cold: 0, lightning: 0 }
    };
    
    // Apply strength scaling (total including equipment)
    stats.maxHp += totalStr * C.ATTRIBUTE_SCALING.strength.hp;
    stats.hpRegen += totalStr * C.ATTRIBUTE_SCALING.strength.hpRegen;
    
    // Apply agility scaling (multiplicative)
    stats.attackSpeed *= (1 + totalAgi * C.ATTRIBUTE_SCALING.agility.attackSpeedPercent);
    stats.moveSpeed *= (1 + totalAgi * C.ATTRIBUTE_SCALING.agility.moveSpeedPercent);
    
    // Apply intelligence scaling
    stats.maxMana += totalInt * C.ATTRIBUTE_SCALING.intelligence.mana;
    stats.manaRegen += totalInt * C.ATTRIBUTE_SCALING.intelligence.manaRegen;
    
    // Apply endurance scaling
    stats.maxEnergy += totalEnd * C.ATTRIBUTE_SCALING.endurance.energy;
    stats.energyRegen += totalEnd * C.ATTRIBUTE_SCALING.endurance.energyRegen;
    
    // Add flat resource bonuses from equipment
    stats.maxHp += equipBonuses.flatHp || 0;
    stats.maxMana += equipBonuses.flatMana || 0;
    stats.maxEnergy += equipBonuses.flatEnergy || 0;
    
    // Add regen bonuses from equipment
    stats.hpRegen += equipBonuses.hpRegen || 0;
    stats.manaRegen += equipBonuses.manaRegen || 0;
    stats.energyRegen += equipBonuses.energyRegen || 0;
    
    // Power stat (from weapon type) - adds to base damage
    const powerStat = player.powerStat || 'strength';
    const totalPowerAttr = powerStat === 'strength' ? totalStr :
                           powerStat === 'agility' ? totalAgi :
                           powerStat === 'intelligence' ? totalInt : totalStr;
    stats.power = totalPowerAttr;
    stats.baseDamage += stats.power;
    
    // Apply scaling stats from equipment (crit, resists)
    const maxPointsT100 = 100 * C.ITEM_TIERS.primaryPointsPerTier; // ~2000 points
    
    if (equipBonuses.critChancePoints > 0) {
        const scaledCrit = getScalingValue(equipBonuses.critChancePoints, maxPointsT100);
        stats.critChance = Math.min(1.0, scaledCrit / 100);
    }
    
    if (equipBonuses.critDamagePoints > 0) {
        const scaledCritDmg = getScalingValue(equipBonuses.critDamagePoints, maxPointsT100);
        stats.critDamage = getCritDamageFromScaling(scaledCritDmg) / 100;
    }
    
    // Apply resist scaling
    if (equipBonuses.physicalResistPoints > 0) {
        stats.resists.physical = Math.min(C.RESIST_CAP, getScalingValue(equipBonuses.physicalResistPoints, maxPointsT100) / 100);
    }
    if (equipBonuses.fireResistPoints > 0) {
        stats.resists.fire = Math.min(C.RESIST_CAP, getScalingValue(equipBonuses.fireResistPoints, maxPointsT100) / 100);
    }
    if (equipBonuses.coldResistPoints > 0) {
        stats.resists.cold = Math.min(C.RESIST_CAP, getScalingValue(equipBonuses.coldResistPoints, maxPointsT100) / 100);
    }
    if (equipBonuses.lightningResistPoints > 0) {
        stats.resists.lightning = Math.min(C.RESIST_CAP, getScalingValue(equipBonuses.lightningResistPoints, maxPointsT100) / 100);
    }
    
    // Store total attributes for display
    stats.totalStrength = totalStr;
    stats.totalAgility = totalAgi;
    stats.totalIntelligence = totalInt;
    stats.totalEndurance = totalEnd;
    
    return stats;
}

/**
 * Calculate energy multiplier for attack/move speed
 * At 100% energy = 100% speed
 * At 0% energy = 25% speed
 */
export function getEnergyMultiplier(currentEnergy, maxEnergy) {
    if (maxEnergy <= 0) return C.ENERGY.minMultiplier;
    const ratio = currentEnergy / maxEnergy;
    return C.ENERGY.minMultiplier + (1 - C.ENERGY.minMultiplier) * ratio;
}

/**
 * Calculate actual attack speed considering energy
 */
export function getEffectiveAttackSpeed(baseAttackSpeed, energyMult) {
    return baseAttackSpeed * energyMult;
}

/**
 * Calculate actual move speed considering energy
 */
export function getEffectiveMoveSpeed(baseMoveSpeed, energyMult) {
    return baseMoveSpeed * energyMult;
}

// === ENEMY STAT CALCULATIONS ===

/**
 * Generate enemy stats from level
 * HP = 10 + 0.2 * level^2
 * Damage = 5 + 0.0002 * level^2
 */
export function calculateEnemyStats(level, isEnraged = false, isBoss = false) {
    let hp = C.ENEMY.baseHp + C.ENEMY.hpPerLevelSq * level * level;
    let damage = C.ENEMY.baseDamage + C.ENEMY.damagePerLevelSq * level * level;
    let moveSpeed = C.ENEMY.moveSpeed;
    
    if (isEnraged) {
        hp *= C.ENEMY.enragedStatMult;
        damage *= C.ENEMY.enragedStatMult;
        moveSpeed *= C.ENEMY.enragedSpeedMult;
    }
    
    if (isBoss) {
        hp *= C.ENEMY.bossStatMult;
        damage *= C.ENEMY.bossStatMult;
    }
    
    return {
        maxHp: hp,
        hp: hp,
        damage: damage,
        moveSpeed: moveSpeed,
        attackSpeed: C.ENEMY.attackSpeed,
        aggroRange: C.ENEMY.aggroRange
    };
}

/**
 * Generate enemy resistances for a dungeon tier
 * Each dungeon has a shuffled element order
 * Highest resist element = 50% + 0.5% * tier
 */
export function generateEnemyResists(tier, elementOrder) {
    const resists = {};
    
    elementOrder.forEach((element, index) => {
        if (element === 'chaos') {
            resists[element] = 0; // Chaos is never resisted
        } else {
            const base = C.RESIST_BASES[index] || 0;
            const scaled = base + tier * C.RESIST_PER_TIER;
            resists[element] = Math.min(C.RESIST_CAP, scaled);
        }
    });
    
    return resists;
}

/**
 * Check if spawn should be enraged (1/100 chance)
 */
export function rollEnraged() {
    return Math.random() < C.ENEMY.enragedChance;
}

// === DAMAGE CALCULATIONS ===

/**
 * Calculate damage dealt to enemy
 */
export function calculateDamage(attacker, defender, element = 'physical') {
    const baseDamage = attacker.baseDamage || attacker.damage || 10;
    
    // Roll for crit
    const critChance = attacker.critChance || 0;
    const isCrit = Math.random() < critChance;
    const critMult = isCrit ? (attacker.critDamage || 1.5) : 1;
    
    // Apply crit
    let damage = baseDamage * critMult;
    
    // Apply resistance (chaos ignores all resist)
    if (element !== 'chaos') {
        const resist = defender.resists?.[element] || 0;
        damage *= (1 - resist);
    }
    
    return {
        damage: Math.max(1, Math.floor(damage)),
        isCrit: isCrit
    };
}

/**
 * Calculate damage dealt to player by enemy
 */
export function calculateEnemyDamage(enemy, player) {
    const baseDamage = enemy.damage || 5;
    // Enemies don't crit in Phase 1
    // Player resists will be implemented with equipment
    return {
        damage: Math.max(1, Math.floor(baseDamage)),
        isCrit: false
    };
}

// === XP CALCULATIONS ===

/**
 * Calculate XP needed for next level
 */
export function getXpToNextLevel(level) {
    const killsNeeded = getKillsToLevel(level);
    const xpPerKill = level * C.XP.xpPerEnemyLevel;
    return killsNeeded * xpPerKill;
}

/**
 * Calculate kills needed at current level
 * Level 1-9: 500 kills
 * Level 10+: 500 + floor((level-10)/5) * 500
 */
export function getKillsToLevel(level) {
    if (level < 10) return C.XP.baseKillsToLevel;
    const tiersPast10 = Math.floor((level - 10) / 5);
    return C.XP.baseKillsToLevel + tiersPast10 * C.XP.killsIncreasePerTier;
}

/**
 * Calculate XP gained from killing an enemy
 * XP = enemy_level * 10 * (1 - penalty)
 */
export function getXpFromKill(playerLevel, enemyLevel, isEnraged = false, isBoss = false) {
    let xp = enemyLevel * C.XP.xpPerEnemyLevel;
    
    // Apply level penalty (if player is higher level than enemy)
    const levelDiff = playerLevel - enemyLevel;
    if (levelDiff > 0) {
        const penalty = Math.min(C.XP.maxPenalty, levelDiff * C.XP.penaltyPerLevelDiff);
        xp *= (1 - penalty);
    }
    
    // Apply bonuses
    if (isEnraged) xp *= C.ENEMY.enragedRewardMult;
    if (isBoss) xp *= C.ENEMY.bossStatMult;
    
    return Math.max(0, Math.floor(xp));
}

// === CURRENCY CALCULATIONS ===

/**
 * Calculate silver dropped by enemy
 * Silver = enemy_level * 2
 */
export function getSilverFromKill(enemyLevel, isEnraged = false, isBoss = false) {
    let silver = enemyLevel * C.CURRENCY.silverPerLevel;
    
    if (isEnraged) silver *= C.CURRENCY.enragedMult;
    if (isBoss) silver *= C.CURRENCY.bossMult;
    
    return Math.floor(silver);
}

// === DUNGEON CALCULATIONS ===

/**
 * Calculate dungeon dimensions for tier
 * Width = 800 + tier * 20
 * Height = 600 + tier * 15
 */
export function getDungeonSize(tier) {
    return {
        width: C.DUNGEON.baseWidth + tier * C.DUNGEON.widthPerTier,
        height: C.DUNGEON.baseHeight + tier * C.DUNGEON.heightPerTier
    };
}

/**
 * Calculate enemy count for tier
 * Count = 50 + tier * 5
 */
export function getEnemyCount(tier) {
    return C.DUNGEON.baseEnemies + tier * C.DUNGEON.enemiesPerTier;
}

/**
 * Get level range for dungeon tier
 * T0 = level 1 only
 * T1 = levels 1-10 (hunt) or 10 only (trial)
 * T2 = levels 11-20, etc.
 */
export function getLevelRange(tier, isHunt = true) {
    if (tier === 0) {
        return { min: 1, max: 1 };
    }
    
    const minLevel = (tier - 1) * 10 + 1;
    const maxLevel = tier * 10;
    
    if (isHunt) {
        return { min: minLevel, max: maxLevel };
    } else {
        // Trial: only max level enemies
        return { min: maxLevel, max: maxLevel };
    }
}

/**
 * Get random level within range
 */
export function getRandomLevel(levelRange) {
    return Math.floor(Math.random() * (levelRange.max - levelRange.min + 1)) + levelRange.min;
}

/**
 * Get tier from level
 * tier = ceil(level / 10), but T0 is special for level 1
 */
export function getTierFromLevel(level) {
    if (level === 1) return 0;
    return Math.ceil(level / 10);
}

// === SCALING STATS (Resist, Crit) ===

/**
 * Convert points invested to resist/crit chance value
 * Uses tiered scaling curve from design doc:
 * T1-T25: 10% to 30% (0.833% per tier)
 * T25-T75: 30% to 90% (1.2% per tier)
 * T75-T100: 90% to 95% (0.2% per tier)
 */
export function getScalingValue(points, maxPointsForT100) {
    const tier = (points / maxPointsForT100) * 100;
    
    if (tier <= 1) return 10;
    if (tier <= 25) return 10 + (tier - 1) * 0.833;
    if (tier <= 75) return 30 + (tier - 25) * 1.2;
    return Math.min(95, 90 + (tier - 75) * 0.2);
}

/**
 * Get crit damage from scaling value
 * Crit Damage = 150 + scalingValue * 3
 */
export function getCritDamageFromScaling(scalingValue) {
    return 150 + scalingValue * 3;
}

// === ITEM CALCULATIONS ===

/**
 * Calculate primary stat points for tier
 */
export function getPrimaryPoints(tier) {
    return tier * C.ITEM_TIERS.primaryPointsPerTier;
}

/**
 * Calculate sub roll points for tier
 */
export function getSubRollPoints(tier) {
    return tier * C.ITEM_TIERS.subRollPointsPerTier;
}

/**
 * Roll a value within range (50% to 200% of base)
 */
export function rollValue(basePoints, minPercent = 0.5, maxPercent = 2.0) {
    const roll = minPercent + Math.random() * (maxPercent - minPercent);
    return Math.floor(basePoints * roll);
}

/**
 * Convert points to stat value using cost
 */
export function pointsToStat(points, statName) {
    const cost = C.STAT_COSTS[statName] || 1;
    return Math.floor(points / cost);
}

/**
 * Calculate item purchase cost
 * Cost = tier^2 * 100 silver
 */
export function getItemCost(tier) {
    return tier * tier * 100;
}

// === UTILITY FUNCTIONS ===

/**
 * Clamp a value between min and max
 */
export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

/**
 * Linear interpolation
 */
export function lerp(start, end, t) {
    return start + (end - start) * t;
}

/**
 * Distance between two points (world units)
 */
export function distance(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Normalize a vector
 */
export function normalize(x, y) {
    const len = Math.sqrt(x * x + y * y);
    if (len === 0) return { x: 0, y: 0 };
    return { x: x / len, y: y / len };
}

/**
 * Generate a UUID
 */
export function generateId() {
    return 'xxxx-xxxx-xxxx'.replace(/x/g, () => {
        return Math.floor(Math.random() * 16).toString(16);
    });
}

/**
 * Random element from array
 */
export function randomElement(array) {
    return array[Math.floor(Math.random() * array.length)];
}

/**
 * Random integer between min and max (inclusive)
 */
export function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Shuffle array in place
 */
export function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

/**
 * Format number with K/M/B suffix
 */
export function formatNumber(num) {
    if (num >= 1000000000) {
        return (num / 1000000000).toFixed(1) + 'B';
    }
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return Math.floor(num).toString();
}

/**
 * Format currency with appropriate suffix
 */
export function formatCurrency(silver) {
    if (silver >= 1000000) {
        return (silver / 1000000).toFixed(1) + 'd';
    }
    if (silver >= 1000) {
        return (silver / 1000).toFixed(1) + 'g';
    }
    return silver + 's';
}

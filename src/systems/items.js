// ============================================
// HAEVENWOOD - ITEM SYSTEM
// Item generation, equipping, and management
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { 
    SLOT_VARIANTS, 
    VARIANT_NAMES, 
    VARIANT_PRIMARY, 
    VARIANT_POWER,
    WEAPON_ELEMENTS,
    ELEMENT_NAMES,
    SUB_ROLL_STATS,
    getRandomSubRollStats,
    getRarityFromTier,
    STAT_NAMES
} from '../config/variants.js';
import { 
    ABILITIES,
    getRandomAbility, 
    getRandomAmuletAbility, 
    getRandomRingAbility,
    getUnarmedAbility 
} from '../config/abilities.js';
import { gameState, recalculatePlayerStats } from '../state/gameState.js';

// === ITEM GENERATION ===

/**
 * Generate a random item for a slot and tier
 */
export function generateItem(tier, slot) {
    // Determine variant based on slot
    const variant = getVariantForSlot(slot);
    
    // Determine primary stat
    const primaryStat = getPrimaryStatForVariant(variant, slot);
    
    // Calculate primary value
    const primaryPoints = F.getPrimaryPoints(tier);
    const primaryValue = F.rollValue(primaryPoints, C.ITEM_TIERS.minRollPercent, C.ITEM_TIERS.maxRollPercent);
    
    // Generate sub-rolls (1-4 random stats)
    const subRollCount = F.randomInt(C.ITEM_TIERS.minSubRolls, C.ITEM_TIERS.maxSubRolls);
    const subRollStats = getRandomSubRollStats(subRollCount, primaryStat);
    const subRolls = generateSubRolls(tier, subRollStats);
    
    // Generate ability
    const ability = getAbilityForSlot(slot, variant);
    
    // Generate element (weapons only)
    let element = null;
    let powerStat = null;
    
    if (slot === 'weapon') {
        element = F.randomElement(WEAPON_ELEMENTS);
        powerStat = VARIANT_POWER[variant] || 'strength';
    }
    
    const item = {
        id: F.generateId(),
        tier: tier,
        slot: slot,
        variant: variant,
        variantName: VARIANT_NAMES[variant] || variant,
        
        // Weapon-specific
        element: element,
        powerStat: powerStat,
        
        // Ability granted
        ability: ability,
        abilityId: ability?.id || null,
        
        // Stats
        primaryStat: primaryStat,
        primaryValue: F.pointsToStat(primaryValue, primaryStat),
        primaryPoints: primaryValue,
        
        subRolls: subRolls,
        
        // Computed display info
        rarity: getRarityFromTier(tier),
        
        // Track min/max for tooltip display
        primaryRange: {
            min: F.pointsToStat(Math.floor(primaryPoints * C.ITEM_TIERS.minRollPercent), primaryStat),
            max: F.pointsToStat(Math.floor(primaryPoints * C.ITEM_TIERS.maxRollPercent), primaryStat)
        }
    };
    
    return item;
}

/**
 * Get variant for a slot
 */
function getVariantForSlot(slot) {
    const slotConfig = SLOT_VARIANTS[slot];
    
    // Amulets and rings have random primary stat
    if (slotConfig === null) {
        if (slot === 'amulet') return 'amulet';
        if (slot === 'ring1' || slot === 'ring2' || slot === 'ring') return 'ring';
        return slot;
    }
    
    // Random archetype for armor/weapons
    const archetypes = ['strength', 'agility', 'intelligence'];
    const archetype = F.randomElement(archetypes);
    
    return slotConfig[archetype] || slot;
}

/**
 * Get primary stat for a variant
 */
function getPrimaryStatForVariant(variant, slot) {
    // Check if variant has a defined primary
    const primary = VARIANT_PRIMARY[variant];
    
    if (primary) {
        return primary;
    }
    
    // Amulet/Ring = random attribute
    const attributes = ['strength', 'agility', 'intelligence', 'endurance'];
    return F.randomElement(attributes);
}

/**
 * Get ability for a slot
 */
function getAbilityForSlot(slot, variant) {
    // Weapons grant weapon abilities
    if (slot === 'weapon') {
        return getRandomAbility(variant);
    }
    
    // Offhands grant offhand abilities
    if (slot === 'offhand') {
        return getRandomAbility(variant);
    }
    
    // Amulets grant amulet passives
    if (slot === 'amulet') {
        return getRandomAmuletAbility();
    }
    
    // Rings grant ring passives
    if (slot === 'ring1' || slot === 'ring2' || slot === 'ring') {
        return getRandomRingAbility();
    }
    
    // Armor has no ability
    return null;
}

/**
 * Generate sub-rolls for an item
 */
function generateSubRolls(tier, stats) {
    const subRollPoints = F.getSubRollPoints(tier);
    
    return stats.map(stat => {
        const points = F.rollValue(subRollPoints, C.ITEM_TIERS.minRollPercent, C.ITEM_TIERS.maxRollPercent);
        
        return {
            stat: stat,
            statName: STAT_NAMES[stat] || stat,
            points: points,
            value: F.pointsToStat(points, stat),
            range: {
                min: F.pointsToStat(Math.floor(subRollPoints * C.ITEM_TIERS.minRollPercent), stat),
                max: F.pointsToStat(Math.floor(subRollPoints * C.ITEM_TIERS.maxRollPercent), stat)
            }
        };
    });
}

/**
 * Generate display name for an item
 */
export function getItemDisplayName(item) {
    let name = `[T${item.tier}] `;
    
    if (item.element && item.element !== 'physical') {
        name += `${ELEMENT_NAMES[item.element]} `;
    }
    
    name += item.variantName;
    
    return name;
}

// === EQUIPPING ITEMS ===

/**
 * Equip an item from stash
 */
export function equipItem(item, targetSlot = null) {
    const slot = targetSlot || item.slot;
    
    // Normalize ring slot
    let actualSlot = slot;
    if (slot === 'ring') {
        // Equip to first empty ring slot, or ring1 by default
        if (!gameState.player.equipment.ring1) {
            actualSlot = 'ring1';
        } else if (!gameState.player.equipment.ring2) {
            actualSlot = 'ring2';
        } else {
            actualSlot = 'ring1'; // Replace ring1 if both full
        }
    }
    
    // Unequip current item if exists
    const currentItem = gameState.player.equipment[actualSlot];
    if (currentItem) {
        unequipItem(actualSlot, false);
    }
    
    // Remove from stash
    const stashIndex = gameState.stash.findIndex(i => i.id === item.id);
    if (stashIndex > -1) {
        gameState.stash.splice(stashIndex, 1);
    }
    
    // Equip new item
    gameState.player.equipment[actualSlot] = item;
    
    // Update player derived values
    updatePlayerFromEquipment();
    
    console.log(`Equipped ${getItemDisplayName(item)} to ${actualSlot}`);
    
    return true;
}

/**
 * Unequip an item to stash
 */
export function unequipItem(slot, updateStats = true) {
    const item = gameState.player.equipment[slot];
    
    if (!item) return false;
    
    // Add to stash
    gameState.stash.push(item);
    
    // Clear slot
    gameState.player.equipment[slot] = null;
    
    // Update stats
    if (updateStats) {
        updatePlayerFromEquipment();
    }
    
    console.log(`Unequipped ${getItemDisplayName(item)} from ${slot}`);
    
    return true;
}

/**
 * Add item directly to stash
 */
export function addToStash(item) {
    gameState.stash.push(item);
    console.log(`Added ${getItemDisplayName(item)} to stash`);
}

/**
 * Update player stats and abilities from equipment
 */
export function updatePlayerFromEquipment() {
    const equipment = gameState.player.equipment;
    
    // Update weapon-derived stats
    if (equipment.weapon) {
        gameState.player.element = equipment.weapon.element || 'physical';
        gameState.player.powerStat = equipment.weapon.powerStat || 'strength';
    } else {
        // No weapon equipped - use physical damage and strength
        gameState.player.element = 'physical';
        gameState.player.powerStat = 'strength';
    }
    
    // Get weapon ability (or unarmed if no weapon)
    let weaponAbilityId = null;
    if (equipment.weapon) {
        weaponAbilityId = equipment.weapon.abilityId || equipment.weapon.ability?.id || null;
    } else {
        // Use unarmed ability when no weapon equipped
        const unarmedAbility = getUnarmedAbility();
        weaponAbilityId = unarmedAbility.id;
    }
    
    // Update abilities from equipment (store ability IDs, not objects)
    gameState.player.abilities = [
        weaponAbilityId,                                                         // Slot 0: Weapon (or unarmed)
        equipment.offhand?.abilityId || equipment.offhand?.ability?.id || null,  // Slot 1: Offhand
        equipment.amulet?.abilityId || equipment.amulet?.ability?.id || null,    // Slot 2: Amulet passive
        equipment.ring1?.abilityId || equipment.ring1?.ability?.id || null,      // Slot 3: Ring 1 passive
        equipment.ring2?.abilityId || equipment.ring2?.ability?.id || null       // Slot 4: Ring 2 passive
    ];
    
    // Reset cooldowns when equipment changes
    gameState.player.cooldowns = [0, 0, 0, 0, 0];
    
    // Recalculate stats with equipment bonuses
    recalculatePlayerStats();
}

/**
 * Calculate total equipment bonuses
 * Called by formulas.js during stat calculation
 */
export function getEquipmentBonuses() {
    const equipment = gameState.player.equipment;
    
    const bonuses = {
        // Flat attributes
        strength: 0,
        agility: 0,
        intelligence: 0,
        endurance: 0,
        
        // Flat resources
        flatHp: 0,
        flatMana: 0,
        flatEnergy: 0,
        
        // Regen
        hpRegen: 0,
        manaRegen: 0,
        energyRegen: 0,
        
        // Scaling stats (accumulated points)
        critChancePoints: 0,
        critDamagePoints: 0,
        physicalResistPoints: 0,
        fireResistPoints: 0,
        coldResistPoints: 0,
        lightningResistPoints: 0
    };
    
    // Sum up all equipment stats
    for (const slot in equipment) {
        const item = equipment[slot];
        if (!item) continue;
        
        // Add primary stat
        addStatBonus(bonuses, item.primaryStat, item.primaryValue);
        
        // Add sub-rolls
        for (const roll of item.subRolls) {
            addStatBonus(bonuses, roll.stat, roll.value);
        }
    }
    
    return bonuses;
}

/**
 * Add a stat bonus to the totals
 */
function addStatBonus(bonuses, stat, value) {
    switch (stat) {
        case 'strength':
        case 'agility':
        case 'intelligence':
        case 'endurance':
        case 'flatHp':
        case 'flatMana':
        case 'flatEnergy':
        case 'hpRegen':
        case 'manaRegen':
        case 'energyRegen':
            bonuses[stat] = (bonuses[stat] || 0) + value;
            break;
            
        // Scaling stats accumulate points
        case 'critChance':
            bonuses.critChancePoints += value;
            break;
        case 'critDamage':
            bonuses.critDamagePoints += value;
            break;
        case 'physicalResist':
            bonuses.physicalResistPoints += value;
            break;
        case 'fireResist':
            bonuses.fireResistPoints += value;
            break;
        case 'coldResist':
            bonuses.coldResistPoints += value;
            break;
        case 'lightningResist':
            bonuses.lightningResistPoints += value;
            break;
    }
}

// === ITEM UTILITY ===

/**
 * Get item cost in silver
 */
export function getItemCost(tier) {
    return F.getItemCost(tier);
}

/**
 * Check if player can afford an item
 */
export function canAfford(tier) {
    const cost = getItemCost(tier);
    const totalSilver = getTotalSilver();
    return totalSilver >= cost;
}

/**
 * Get total silver (converting gold/diamond down)
 */
export function getTotalSilver() {
    const c = gameState.player.currency;
    return c.silver + c.gold * 1000 + c.diamond * 1000000;
}

/**
 * Spend currency (deducts from silver first, then gold, then diamond)
 */
export function spendCurrency(silverAmount) {
    const c = gameState.player.currency;
    
    // Convert needed amount to available denominations
    let remaining = silverAmount;
    
    // Spend silver first
    if (c.silver >= remaining) {
        c.silver -= remaining;
        return true;
    }
    
    remaining -= c.silver;
    c.silver = 0;
    
    // Convert gold to silver as needed
    const goldNeeded = Math.ceil(remaining / 1000);
    if (c.gold >= goldNeeded) {
        c.gold -= goldNeeded;
        c.silver = (goldNeeded * 1000) - remaining;
        return true;
    }
    
    remaining -= c.gold * 1000;
    c.gold = 0;
    
    // Convert diamond to gold/silver as needed
    const diamondNeeded = Math.ceil(remaining / 1000000);
    if (c.diamond >= diamondNeeded) {
        c.diamond -= diamondNeeded;
        const leftover = (diamondNeeded * 1000000) - remaining;
        c.gold = Math.floor(leftover / 1000);
        c.silver = leftover % 1000;
        return true;
    }
    
    // Not enough currency (shouldn't happen if canAfford was checked)
    return false;
}

/**
 * Purchase an item from vendor
 */
export function purchaseItem(tier, slot) {
    const cost = getItemCost(tier);
    
    if (!canAfford(tier)) {
        console.log(`Cannot afford T${tier} item (${cost}s)`);
        return null;
    }
    
    // Deduct cost
    spendCurrency(cost);
    
    // Generate and add item
    const item = generateItem(tier, slot);
    addToStash(item);
    
    console.log(`Purchased ${getItemDisplayName(item)} for ${F.formatCurrency(cost)}`);
    
    return item;
}

/**
 * Sort stash by various criteria
 */
export function sortStash(criteria = 'tier') {
    const stash = gameState.stash;
    
    switch (criteria) {
        case 'tier':
            stash.sort((a, b) => b.tier - a.tier);
            break;
        case 'slot':
            const slotOrder = ['weapon', 'offhand', 'helmet', 'chest', 'legs', 'cape', 'amulet', 'ring'];
            stash.sort((a, b) => {
                const aIdx = slotOrder.indexOf(a.slot);
                const bIdx = slotOrder.indexOf(b.slot);
                return aIdx - bIdx;
            });
            break;
        case 'name':
            stash.sort((a, b) => a.variantName.localeCompare(b.variantName));
            break;
        case 'primary':
            stash.sort((a, b) => b.primaryValue - a.primaryValue);
            break;
    }
}

/**
 * Get formatted stat display string
 */
export function formatStatValue(stat, value) {
    // Percentage stats
    if (stat.includes('Resist') || stat === 'critChance') {
        return `${value.toFixed(1)}%`;
    }
    
    // Regen stats
    if (stat.includes('Regen')) {
        return `${value.toFixed(1)}/s`;
    }
    
    // Crit damage
    if (stat === 'critDamage') {
        return `${value.toFixed(0)}%`;
    }
    
    // Default: integer
    return Math.floor(value).toString();
}

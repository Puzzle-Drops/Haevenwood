// ============================================
// HAEVENWOOD - GAME STATE
// Single source of truth for all game data
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';

// === INITIAL STATE ===

function createInitialPlayer() {
    return {
        // Identity
        level: 1,
        xp: 0,
        
        // Currency
        currency: {
            silver: 0,
            gold: 0,
            diamond: 0
        },
        
        // Base attributes (start at 1 each at level 1)
        attributes: {
            strength: 1,
            agility: 1,
            intelligence: 1,
            endurance: 1
        },
        
        // Equipment (9 slots)
        equipment: {
            weapon: null,
            offhand: null,
            helmet: null,
            chest: null,
            legs: null,
            cape: null,
            amulet: null,
            ring1: null,
            ring2: null
        },
        
        // Derived from weapon
        powerStat: 'strength',
        element: 'physical',
        
        // Position (world coordinates)
        position: { x: 0, y: 0 },
        targetPosition: null,
        
        // Combat state
        target: null,
        attackCooldown: 0,
        abilities: [null, null, null, null, null],
        cooldowns: [0, 0, 0, 0, 0],
        inCombat: false,
        
        // Flags
        isDead: false
    };
}

function createInitialDungeon() {
    return {
        active: false,
        tier: 0,
        type: 'hunt',  // 'hunt' or 'trial'
        
        // Level range for enemy spawns
        levelRange: { min: 1, max: 1 },
        
        // Dungeon data (in world units)
        width: 0,
        height: 0,
        rooms: [],
        corridors: [],
        bounds: null,
        
        // Enemy management
        totalEnemies: 0,
        enemiesKilled: 0,
        enemies: [],
        respawnQueue: [],
        
        // Boss state (for trials)
        bossSpawned: false,
        boss: null,
        
        // Spawn point
        spawnPoint: { x: 0, y: 0 }
    };
}

// === GAME STATE SINGLETON ===

export const gameState = {
    // Current scene
    scene: 'village',  // 'village' or 'dungeon'
    
    // Player
    player: createInitialPlayer(),
    
    // Derived player stats (recalculated when needed)
    playerStats: null,
    
    // Current resources
    resources: {
        hp: 110,
        mana: 110,
        energy: 110
    },
    
    // Dungeon state
    dungeon: createInitialDungeon(),
    
    // Stash (items not equipped)
    stash: [],
    
    // Game time tracking
    time: {
        total: 0,
        delta: 0,
        lastUpdate: 0
    },
    
    // UI state
    ui: {
        portalPanelOpen: false,
        selectedPortalTier: 1,
        vendorOpen: false,
        stashOpen: false
    },
    
    // Settings
    settings: {
        soundEnabled: true,
        musicEnabled: true,
        autoSaveEnabled: true,
        showDamageNumbers: true,
        showParticles: true,
        screenShakeEnabled: true
    },
    
    // Statistics
    statistics: {
        totalPlayTime: 0,
        totalKills: 0,
        totalDeaths: 0,
        highestTierCleared: 0
    }
};

// === STATE FUNCTIONS ===

/**
 * Initialize or reset game state
 */
export function initGameState() {
    gameState.player = createInitialPlayer();
    gameState.dungeon = createInitialDungeon();
    gameState.scene = 'village';
    gameState.stash = [];
    
    // Calculate initial stats
    recalculatePlayerStats();
    
    // Set resources to max
    gameState.resources.hp = gameState.playerStats.maxHp;
    gameState.resources.mana = gameState.playerStats.maxMana;
    gameState.resources.energy = gameState.playerStats.maxEnergy;
    
    // Set spawn position in village center
    gameState.player.position = { x: 0, y: 0 };
    
    // Initialize abilities (including unarmed if no weapon)
    // This is deferred to allow items module to load first
    setTimeout(() => {
        if (window.itemsModule && window.itemsModule.updatePlayerFromEquipment) {
            window.itemsModule.updatePlayerFromEquipment();
        }
    }, 0);
}

/**
 * Recalculate derived player stats
 */
export function recalculatePlayerStats() {
    gameState.playerStats = F.calculatePlayerStats(gameState.player);
}

/**
 * Add XP to player, handle leveling
 */
export function addXp(amount) {
    if (amount <= 0) return;
    
    gameState.player.xp += amount;
    
    let xpNeeded = F.getXpToNextLevel(gameState.player.level);
    
    // Level up loop (can level multiple times)
    while (gameState.player.xp >= xpNeeded && gameState.player.level < C.LEVEL_CAP) {
        gameState.player.xp -= xpNeeded;
        levelUp();
        xpNeeded = F.getXpToNextLevel(gameState.player.level);
    }
}

/**
 * Level up the player
 */
export function levelUp() {
    gameState.player.level++;
    
    // +1 to each attribute per level
    gameState.player.attributes.strength++;
    gameState.player.attributes.agility++;
    gameState.player.attributes.intelligence++;
    gameState.player.attributes.endurance++;
    
    // Recalculate stats
    recalculatePlayerStats();
    
    // Heal to full on level up
    gameState.resources.hp = gameState.playerStats.maxHp;
    gameState.resources.mana = gameState.playerStats.maxMana;
    gameState.resources.energy = gameState.playerStats.maxEnergy;
    
    console.log(`Level up! Now level ${gameState.player.level}`);
}

/**
 * Add currency (silver, auto-converts to gold/diamond)
 */
export function addCurrency(silver) {
    if (silver <= 0) return;
    
    gameState.player.currency.silver += silver;
    
    // Auto-convert to gold
    while (gameState.player.currency.silver >= C.CURRENCY.conversionRate) {
        gameState.player.currency.silver -= C.CURRENCY.conversionRate;
        gameState.player.currency.gold++;
    }
    
    // Auto-convert to diamond
    while (gameState.player.currency.gold >= C.CURRENCY.conversionRate) {
        gameState.player.currency.gold -= C.CURRENCY.conversionRate;
        gameState.player.currency.diamond++;
    }
}

/**
 * Damage the player
 */
export function damagePlayer(amount) {
    gameState.resources.hp -= amount;
    
    if (gameState.resources.hp <= 0) {
        gameState.resources.hp = 0;
        gameState.player.isDead = true;
    }
}

/**
 * Heal the player
 */
export function healPlayer(amount) {
    gameState.resources.hp = Math.min(
        gameState.playerStats.maxHp,
        gameState.resources.hp + amount
    );
}

/**
 * Use mana
 */
export function useMana(amount) {
    if (gameState.resources.mana >= amount) {
        gameState.resources.mana -= amount;
        return true;
    }
    return false;
}

/**
 * Use energy
 */
export function useEnergy(amount) {
    if (gameState.resources.energy >= amount) {
        gameState.resources.energy -= amount;
        return true;
    }
    return false;
}

/**
 * Regenerate resources (called each frame)
 */
export function regenerateResources(delta) {
    const stats = gameState.playerStats;
    
    // HP regen
    if (gameState.resources.hp < stats.maxHp) {
        gameState.resources.hp = Math.min(
            stats.maxHp,
            gameState.resources.hp + stats.hpRegen * delta
        );
    }
    
    // Mana regen
    if (gameState.resources.mana < stats.maxMana) {
        gameState.resources.mana = Math.min(
            stats.maxMana,
            gameState.resources.mana + stats.manaRegen * delta
        );
    }
    
    // Energy regen
    if (gameState.resources.energy < stats.maxEnergy) {
        gameState.resources.energy = Math.min(
            stats.maxEnergy,
            gameState.resources.energy + stats.energyRegen * delta
        );
    }
}

/**
 * On-kill resource refund
 */
export function onKillRegen() {
    const stats = gameState.playerStats;
    
    gameState.resources.hp = Math.min(stats.maxHp, gameState.resources.hp + stats.hpRegen);
    gameState.resources.mana = Math.min(stats.maxMana, gameState.resources.mana + stats.manaRegen);
    gameState.resources.energy = Math.min(stats.maxEnergy, gameState.resources.energy + stats.energyRegen);
}

/**
 * Fully restore resources (fountain)
 */
export function fullRestore() {
    const stats = gameState.playerStats;
    gameState.resources.hp = stats.maxHp;
    gameState.resources.mana = stats.maxMana;
    gameState.resources.energy = stats.maxEnergy;
}

/**
 * Respawn player after death
 */
export function respawnPlayer() {
    gameState.player.isDead = false;
    fullRestore();
    
    // Return to village
    gameState.scene = 'village';
    gameState.player.position = { x: 0, y: 0 };
    gameState.player.target = null;
    gameState.player.targetPosition = null;
    
    // Clear dungeon
    gameState.dungeon = createInitialDungeon();
}

/**
 * Enter a dungeon
 * Dungeon sizes are scaled for playability:
 * - Phase 1: Use smaller sizes (40-60 world units)
 * - Phase 3+ will use full BSP generation with larger sizes
 */
export function enterDungeon(tier, type = 'hunt') {
    // For Phase 1, use smaller dungeon sizes for performance
    // Full sizes (800+) will be used in Phase 3 with optimized rendering
    const baseWidth = 40;
    const baseHeight = 30;
    const width = baseWidth + tier * 2;
    const height = baseHeight + tier * 1.5;
    
    const levelRange = F.getLevelRange(tier, type === 'hunt');
    const enemyCount = Math.min(20 + tier * 3, 50); // Cap enemies for Phase 1
    
    gameState.dungeon = {
        active: true,
        tier: tier,
        type: type,
        levelRange: levelRange,
        width: width,
        height: height,
        rooms: [],
        corridors: [],
        bounds: null,
        totalEnemies: enemyCount,
        enemiesKilled: 0,
        enemies: [],
        respawnQueue: [],
        bossSpawned: false,
        boss: null,
        spawnPoint: { x: width / 2, y: height / 2 }
    };
    
    gameState.scene = 'dungeon';
    gameState.player.position = { ...gameState.dungeon.spawnPoint };
    gameState.player.target = null;
    gameState.player.targetPosition = null;
}

/**
 * Leave dungeon and return to village
 */
export function leaveDungeon() {
    gameState.scene = 'village';
    gameState.player.position = { x: 0, y: 0 };
    gameState.player.target = null;
    gameState.player.targetPosition = null;
    gameState.dungeon = createInitialDungeon();
    
    // Restore at fountain
    fullRestore();
}

/**
 * Get current energy multiplier
 */
export function getEnergyMult() {
    return F.getEnergyMultiplier(
        gameState.resources.energy,
        gameState.playerStats.maxEnergy
    );
}

/**
 * Update game time
 */
export function updateTime(timestamp) {
    if (gameState.time.lastUpdate === 0) {
        gameState.time.lastUpdate = timestamp;
    }
    
    gameState.time.delta = (timestamp - gameState.time.lastUpdate) / 1000;
    gameState.time.total += gameState.time.delta;
    gameState.time.lastUpdate = timestamp;
}

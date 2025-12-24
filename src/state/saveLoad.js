// ============================================
// HAEVENWOOD - SAVE/LOAD SYSTEM
// localStorage persistence for game progress
// ============================================

import { gameState, recalculatePlayerStats } from './gameState.js';

// === CONSTANTS ===

const SAVE_KEY = 'haevenwood_save';
const SAVE_VERSION = 1;
const AUTO_SAVE_INTERVAL = 30000; // 30 seconds

// === SAVE/LOAD MANAGER ===

export class SaveLoadManager {
    constructor() {
        this.autoSaveTimer = null;
        this.lastSaveTime = 0;
        this.isDirty = false; // Track if state has changed
    }
    
    /**
     * Initialize the save system
     */
    init() {
        // Try to load existing save
        const loaded = this.load();
        
        if (loaded) {
            console.log('Save data loaded successfully');
            this.showNotification('Progress loaded!', 'success');
        } else {
            console.log('No save data found, starting fresh');
        }
        
        // Start auto-save
        this.startAutoSave();
        
        // Save on page unload
        window.addEventListener('beforeunload', () => {
            this.save();
        });
        
        // Mark state as dirty when relevant changes occur
        this.setupDirtyTracking();
        
        return loaded;
    }
    
    /**
     * Start auto-save timer
     */
    startAutoSave() {
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
        }
        
        this.autoSaveTimer = setInterval(() => {
            if (gameState.settings.autoSaveEnabled !== false) {
                this.autoSave();
            }
        }, AUTO_SAVE_INTERVAL);
    }
    
    /**
     * Stop auto-save timer
     */
    stopAutoSave() {
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }
    }
    
    /**
     * Perform auto-save if state has changed
     */
    autoSave() {
        if (this.isDirty) {
            this.save(true);
            this.isDirty = false;
        }
    }
    
    /**
     * Setup tracking for state changes
     */
    setupDirtyTracking() {
        // Listen for relevant game events
        window.addEventListener('playerLevelUp', () => this.markDirty());
        window.addEventListener('itemEquipped', () => this.markDirty());
        window.addEventListener('itemUnequipped', () => this.markDirty());
        window.addEventListener('itemPurchased', () => this.markDirty());
        window.addEventListener('dungeonComplete', () => this.markDirty());
    }
    
    /**
     * Mark state as needing save
     */
    markDirty() {
        this.isDirty = true;
    }
    
    /**
     * Create save data from current game state
     */
    createSaveData() {
        return {
            version: SAVE_VERSION,
            timestamp: Date.now(),
            
            // Player progress
            player: {
                level: gameState.player.level,
                xp: gameState.player.xp,
                
                // Currency
                currency: {
                    silver: gameState.player.currency.silver,
                    gold: gameState.player.currency.gold,
                    diamond: gameState.player.currency.diamond
                },
                
                // Base attributes (not including equipment)
                attributes: { ...gameState.player.attributes }
            },
            
            // Equipment (just item data, not sprites)
            equipment: this.serializeEquipment(),
            
            // Stash items
            stash: this.serializeStash(),
            
            // Settings
            settings: { ...gameState.settings },
            
            // Statistics
            statistics: {
                totalPlayTime: gameState.statistics?.totalPlayTime || 0,
                totalKills: gameState.statistics?.totalKills || 0,
                totalDeaths: gameState.statistics?.totalDeaths || 0,
                highestTierCleared: gameState.statistics?.highestTierCleared || 0
            }
        };
    }
    
    /**
     * Serialize equipped items
     */
    serializeEquipment() {
        const equipment = {};
        
        for (const [slot, item] of Object.entries(gameState.player.equipment)) {
            if (item) {
                equipment[slot] = this.serializeItem(item);
            }
        }
        
        return equipment;
    }
    
    /**
     * Serialize stash items
     */
    serializeStash() {
        return gameState.stash.map(item => this.serializeItem(item));
    }
    
    /**
     * Serialize a single item (remove non-essential data)
     */
    serializeItem(item) {
        return {
            id: item.id,
            tier: item.tier,
            slot: item.slot,
            variant: item.variant,
            element: item.element,
            powerStat: item.powerStat,
            ability: item.ability,
            primaryStat: { ...item.primaryStat },
            subRolls: item.subRolls.map(roll => ({ ...roll }))
        };
    }
    
    /**
     * Save game to localStorage
     */
    save(isAutoSave = false) {
        try {
            const saveData = this.createSaveData();
            const json = JSON.stringify(saveData);
            
            localStorage.setItem(SAVE_KEY, json);
            
            this.lastSaveTime = Date.now();
            
            if (!isAutoSave) {
                console.log('Game saved successfully');
                this.showNotification('Game saved!', 'success');
            } else {
                console.log('Auto-saved');
            }
            
            // Emit save event
            window.dispatchEvent(new CustomEvent('gameSaved', { detail: { auto: isAutoSave } }));
            
            return true;
        } catch (error) {
            console.error('Failed to save game:', error);
            this.showNotification('Failed to save game!', 'error');
            return false;
        }
    }
    
    /**
     * Load game from localStorage
     */
    load() {
        try {
            const json = localStorage.getItem(SAVE_KEY);
            
            if (!json) {
                return false;
            }
            
            const saveData = JSON.parse(json);
            
            // Version check
            if (saveData.version !== SAVE_VERSION) {
                console.warn('Save version mismatch, may need migration');
                // Could add migration logic here
            }
            
            // Restore player data
            this.restorePlayerData(saveData);
            
            // Restore equipment
            this.restoreEquipment(saveData);
            
            // Restore stash
            this.restoreStash(saveData);
            
            // Restore settings
            if (saveData.settings) {
                Object.assign(gameState.settings, saveData.settings);
            }
            
            // Restore statistics
            if (saveData.statistics) {
                gameState.statistics = { ...saveData.statistics };
            }
            
            // Recalculate stats after loading equipment
            recalculatePlayerStats();
            
            // Set resources to max after loading
            gameState.resources.hp = gameState.playerStats.maxHp;
            gameState.resources.mana = gameState.playerStats.maxMana;
            gameState.resources.energy = gameState.playerStats.maxEnergy;
            
            // Emit load event
            window.dispatchEvent(new CustomEvent('gameLoaded'));
            
            return true;
        } catch (error) {
            console.error('Failed to load game:', error);
            return false;
        }
    }
    
    /**
     * Restore player data from save
     */
    restorePlayerData(saveData) {
        if (!saveData.player) return;
        
        gameState.player.level = saveData.player.level || 1;
        gameState.player.xp = saveData.player.xp || 0;
        
        // Currency
        if (saveData.player.currency) {
            gameState.player.currency.silver = saveData.player.currency.silver || 0;
            gameState.player.currency.gold = saveData.player.currency.gold || 0;
            gameState.player.currency.diamond = saveData.player.currency.diamond || 0;
        }
        
        // Attributes
        if (saveData.player.attributes) {
            Object.assign(gameState.player.attributes, saveData.player.attributes);
        }
    }
    
    /**
     * Restore equipment from save
     */
    restoreEquipment(saveData) {
        if (!saveData.equipment) return;
        
        // Clear existing equipment
        for (const slot of Object.keys(gameState.player.equipment)) {
            gameState.player.equipment[slot] = null;
        }
        
        // Restore saved equipment
        for (const [slot, itemData] of Object.entries(saveData.equipment)) {
            if (itemData) {
                gameState.player.equipment[slot] = this.deserializeItem(itemData);
            }
        }
        
        // Update abilities from equipment
        if (window.itemsModule && window.itemsModule.updatePlayerFromEquipment) {
            window.itemsModule.updatePlayerFromEquipment();
        }
    }
    
    /**
     * Restore stash from save
     */
    restoreStash(saveData) {
        if (!saveData.stash) return;
        
        gameState.stash = saveData.stash.map(itemData => this.deserializeItem(itemData));
    }
    
    /**
     * Deserialize an item from save data
     */
    deserializeItem(itemData) {
        // Item data is stored directly, just ensure it has an ID
        if (!itemData.id) {
            itemData.id = `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
        return itemData;
    }
    
    /**
     * Delete save data
     */
    deleteSave() {
        try {
            localStorage.removeItem(SAVE_KEY);
            console.log('Save data deleted');
            this.showNotification('Save data deleted', 'warning');
            return true;
        } catch (error) {
            console.error('Failed to delete save:', error);
            return false;
        }
    }
    
    /**
     * Export save as JSON string (for backup)
     */
    exportSave() {
        const saveData = this.createSaveData();
        return JSON.stringify(saveData, null, 2);
    }
    
    /**
     * Import save from JSON string
     */
    importSave(json) {
        try {
            const saveData = JSON.parse(json);
            localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
            this.load();
            this.showNotification('Save imported successfully!', 'success');
            return true;
        } catch (error) {
            console.error('Failed to import save:', error);
            this.showNotification('Failed to import save!', 'error');
            return false;
        }
    }
    
    /**
     * Check if save exists
     */
    hasSave() {
        return localStorage.getItem(SAVE_KEY) !== null;
    }
    
    /**
     * Get save info without loading
     */
    getSaveInfo() {
        try {
            const json = localStorage.getItem(SAVE_KEY);
            if (!json) return null;
            
            const saveData = JSON.parse(json);
            return {
                timestamp: saveData.timestamp,
                level: saveData.player?.level || 1,
                totalGold: (saveData.player?.currency?.gold || 0) + 
                          Math.floor((saveData.player?.currency?.silver || 0) / 1000),
                itemCount: (saveData.stash?.length || 0) + 
                          Object.values(saveData.equipment || {}).filter(Boolean).length
            };
        } catch (error) {
            return null;
        }
    }
    
    /**
     * Show notification (if notification system exists)
     */
    showNotification(message, type = 'info') {
        const container = document.getElementById('notification-container');
        if (!container) return;
        
        const notif = document.createElement('div');
        notif.className = `notification notification-${type}`;
        notif.textContent = message;
        container.appendChild(notif);
        
        setTimeout(() => {
            if (notif.parentNode) {
                notif.classList.add('fade-out');
                setTimeout(() => notif.remove(), 300);
            }
        }, 2500);
    }
}

// === SINGLETON ===
export const saveLoadManager = new SaveLoadManager();

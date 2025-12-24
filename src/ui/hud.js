// ============================================
// HAEVENWOOD - HUD
// User interface updates and management
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { gameState } from '../state/gameState.js';
import { getRarityFromTier, STAT_NAMES } from '../config/variants.js';
import { tooltipManager } from './tooltip.js';
import { unequipItem } from '../systems/items.js';
import { getAbilityById } from '../config/abilities.js';

// === HUD MANAGER ===

export class HUD {
    constructor() {
        this.elements = {};
        this.initialized = false;
        this.notificationQueue = [];
    }
    
    /**
     * Initialize HUD element references
     */
    init() {
        // Stats panel
        this.elements.level = document.getElementById('stat-level');
        this.elements.str = document.getElementById('stat-str');
        this.elements.agi = document.getElementById('stat-agi');
        this.elements.int = document.getElementById('stat-int');
        this.elements.end = document.getElementById('stat-end');
        
        // Resource orbs
        this.elements.hpFill = document.getElementById('hp-fill');
        this.elements.hpCurrent = document.getElementById('hp-current');
        
        this.elements.manaFill = document.getElementById('mana-fill');
        this.elements.manaCurrent = document.getElementById('mana-current');
        
        this.elements.energyFill = document.getElementById('energy-fill');
        this.elements.energyCurrent = document.getElementById('energy-current');
        
        // Currency
        this.elements.silver = document.getElementById('silver-display');
        this.elements.gold = document.getElementById('gold-display');
        this.elements.diamond = document.getElementById('diamond-display');
        
        // XP bar
        this.elements.xpFill = document.getElementById('xp-fill');
        this.elements.xpText = document.getElementById('xp-text');
        
        // Location
        this.elements.location = document.getElementById('location-display');
        
        // Dungeon UI
        this.elements.dungeonUI = document.getElementById('dungeon-ui');
        this.elements.leaveDungeonBtn = document.getElementById('leave-dungeon-btn');
        this.elements.killCounter = document.getElementById('kill-counter');
        
        // Ability slots
        this.elements.abilitySlots = document.querySelectorAll('.ability-slot');
        
        // Gear slots
        this.elements.gearSlots = document.querySelectorAll('.gear-slot');
        
        // Create notification container if it doesn't exist
        this.createNotificationContainer();
        
        this.initialized = true;
        
        // Setup gear slot interactions
        this.setupGearSlotInteractions();
        
        // Setup ability slot tooltips
        this.setupAbilitySlotInteractions();
        
        // Initial update
        this.update();
        
        console.log('HUD initialized');
    }
    
    /**
     * Create notification container
     */
    createNotificationContainer() {
        let container = document.getElementById('notification-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'notification-container';
            container.style.cssText = `
                position: absolute;
                top: 80px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 1000;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 5px;
                pointer-events: none;
            `;
            document.getElementById('game-container')?.appendChild(container);
        }
        this.elements.notificationContainer = container;
    }
    
    /**
     * Setup gear slot hover and click interactions
     */
    setupGearSlotInteractions() {
        this.elements.gearSlots.forEach(slot => {
            const slotName = slot.dataset.slot;
            
            // Hover for tooltip
            slot.addEventListener('mouseenter', (e) => {
                const item = gameState.player.equipment[slotName];
                if (!item) return;
                
                const rect = slot.getBoundingClientRect();
                const container = document.getElementById('game-container');
                const containerRect = container.getBoundingClientRect();
                const scale = containerRect.width / C.GAME_WIDTH;
                
                const x = (rect.left - containerRect.left) / scale;
                const y = (rect.top - containerRect.top) / scale;
                
                // Import tooltip manager dynamically to avoid circular deps
                import('./tooltip.js').then(({ tooltipManager }) => {
                    tooltipManager.showItemTooltip(item, x - 230, y, false);
                });
            });
            
            slot.addEventListener('mouseleave', () => {
                import('./tooltip.js').then(({ tooltipManager }) => {
                    tooltipManager.hide();
                });
            });
            
            // Right-click to unequip
            slot.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                
                const item = gameState.player.equipment[slotName];
                if (!item) return;
                
                // Only allow unequipping in village
                if (gameState.scene !== 'village') {
                    this.showNotification('Can only unequip in village!', 'error');
                    return;
                }
                
                // Import unequip function dynamically
                import('../systems/items.js').then(({ unequipItem }) => {
                    unequipItem(slotName);
                    this.updateGearSlots();
                    this.update();
                    this.showNotification(`Unequipped ${item.variantName}`, 'info');
                });
            });
        });
    }
    
    /**
     * Setup ability slot tooltips
     */
    setupAbilitySlotInteractions() {
        this.elements.abilitySlots.forEach((slot, index) => {
            slot.addEventListener('mouseenter', () => {
                const abilityId = gameState.player.abilities[index];
                if (!abilityId) return;
                
                const ability = getAbilityById(abilityId);
                if (!ability) return;
                
                // Show ability tooltip
                const rect = slot.getBoundingClientRect();
                const container = document.getElementById('game-container');
                const containerRect = container.getBoundingClientRect();
                const scale = containerRect.width / C.GAME_WIDTH;
                
                const x = (rect.left - containerRect.left) / scale;
                const y = (rect.top - containerRect.top) / scale;
                
                import('./tooltip.js').then(({ tooltipManager }) => {
                    tooltipManager.showAbilityTooltip(ability, x, y - 150);
                });
            });
            
            slot.addEventListener('mouseleave', () => {
                import('./tooltip.js').then(({ tooltipManager }) => {
                    tooltipManager.hide();
                });
            });
        });
    }
    
    /**
     * Safely set element text content
     */
    setText(element, value) {
        if (element) {
            element.textContent = value;
        }
    }
    
    /**
     * Safely set element style
     */
    setStyle(element, property, value) {
        if (element) {
            element.style[property] = value;
        }
    }
    
    /**
     * Update all HUD elements
     */
    update() {
        if (!this.initialized) return;
        
        this.updateStats();
        this.updateResources();
        this.updateCurrency();
        this.updateXP();
        this.updateLocation();
        this.updateDungeonUI();
        this.updateAbilitySlots();
    }
    
    /**
     * Update stats panel
     */
    updateStats() {
        const player = gameState.player;
        const stats = gameState.playerStats;
        if (!player || !stats) return;
        
        // Use total attributes (base + equipment) if available
        const str = stats.totalStrength || player.attributes.strength;
        const agi = stats.totalAgility || player.attributes.agility;
        const int = stats.totalIntelligence || player.attributes.intelligence;
        const end = stats.totalEndurance || player.attributes.endurance;
        
        this.setText(this.elements.level, player.level);
        this.setText(this.elements.str, str);
        this.setText(this.elements.agi, agi);
        this.setText(this.elements.int, int);
        this.setText(this.elements.end, end);
    }
    
    /**
     * Update resource orbs
     */
    updateResources() {
        const resources = gameState.resources;
        const stats = gameState.playerStats;
        
        if (!stats) return;
        
        // HP
        const hpPercent = Math.max(0, Math.min(100, (resources.hp / stats.maxHp) * 100));
        this.setStyle(this.elements.hpFill, 'height', `${hpPercent}%`);
        this.setText(this.elements.hpCurrent, Math.floor(resources.hp));
        
        // Mana
        const manaPercent = Math.max(0, Math.min(100, (resources.mana / stats.maxMana) * 100));
        this.setStyle(this.elements.manaFill, 'height', `${manaPercent}%`);
        this.setText(this.elements.manaCurrent, Math.floor(resources.mana));
        
        // Energy
        const energyPercent = Math.max(0, Math.min(100, (resources.energy / stats.maxEnergy) * 100));
        this.setStyle(this.elements.energyFill, 'height', `${energyPercent}%`);
        this.setText(this.elements.energyCurrent, Math.floor(resources.energy));
    }
    
    /**
     * Update currency display
     */
    updateCurrency() {
        const currency = gameState.player?.currency;
        if (!currency) return;
        
        this.setText(this.elements.silver, `${this.formatNumber(currency.silver)}s`);
        this.setText(this.elements.gold, `${this.formatNumber(currency.gold)}g`);
        this.setText(this.elements.diamond, `${this.formatNumber(currency.diamond)}d`);
    }
    
    /**
     * Update XP bar
     */
    updateXP() {
        const player = gameState.player;
        if (!player) return;
        
        const xpNeeded = F.getXpToNextLevel(player.level);
        const xpPercent = Math.max(0, Math.min(100, (player.xp / xpNeeded) * 100));
        
        this.setStyle(this.elements.xpFill, 'width', `${xpPercent}%`);
        this.setText(this.elements.xpText, `${this.formatNumber(player.xp)} / ${this.formatNumber(xpNeeded)}`);
    }
    
    /**
     * Update location display
     */
    updateLocation() {
        if (gameState.scene === 'village') {
            this.setText(this.elements.location, 'Village');
        } else {
            const dungeon = gameState.dungeon;
            const typeLabel = dungeon.type === 'hunt' ? 'Hunt' : 'Trial';
            this.setText(this.elements.location, `T${dungeon.tier} ${typeLabel}`);
        }
    }
    
    /**
     * Update dungeon-specific UI
     */
    updateDungeonUI() {
        if (!this.elements.dungeonUI) return;
        
        if (gameState.scene === 'dungeon') {
            this.elements.dungeonUI.classList.remove('hidden');
            this.setText(this.elements.killCounter, `Kills: ${gameState.dungeon.enemiesKilled}`);
        } else {
            this.elements.dungeonUI.classList.add('hidden');
        }
    }
    
    /**
     * Update all ability slots with cooldowns
     */
    updateAbilitySlots() {
        const abilities = gameState.player.abilities;
        const cooldowns = gameState.player.cooldowns;
        
        this.elements.abilitySlots.forEach((slot, index) => {
            const abilityId = abilities[index];
            const cooldown = cooldowns[index] || 0;
            
            const icon = slot.querySelector('.ability-icon');
            const cooldownOverlay = slot.querySelector('.ability-cooldown');
            
            if (abilityId) {
                const ability = getAbilityById(abilityId);
                
                if (icon) {
                    // Show ability initial or icon
                    icon.textContent = ability?.name?.[0] || (index + 1);
                    
                    // Color based on ability type
                    if (ability) {
                        if (ability.type === 'passive') {
                            icon.style.color = '#aaa';
                        } else if (ability.manaCost > 0) {
                            icon.style.color = '#66f';
                        } else if (ability.energyCost > 0) {
                            icon.style.color = '#fa0';
                        } else {
                            icon.style.color = '#fff';
                        }
                    }
                }
                
                slot.classList.add('active');
                
                // Update cooldown overlay
                if (cooldownOverlay) {
                    const maxCd = ability?.cooldown || 1;
                    const cdPercent = cooldown / maxCd;
                    cooldownOverlay.style.height = `${cdPercent * 100}%`;
                }
                
                if (cooldown > 0) {
                    slot.classList.add('on-cooldown');
                    slot.title = `${ability?.name || 'Ability'} (${cooldown.toFixed(1)}s)`;
                } else {
                    slot.classList.remove('on-cooldown');
                    slot.title = ability?.name || 'Ability';
                }
            } else {
                if (icon) {
                    icon.textContent = index + 1;
                    icon.style.color = '#666';
                }
                slot.classList.remove('active', 'on-cooldown');
                slot.title = 'Empty';
                
                if (cooldownOverlay) {
                    cooldownOverlay.style.height = '0%';
                }
            }
        });
    }
    
    /**
     * Update a single ability slot
     */
    updateAbilitySlot(slotIndex, ability, cooldownPercent = 0) {
        const slot = this.elements.abilitySlots?.[slotIndex];
        if (!slot) return;
        
        const icon = slot.querySelector('.ability-icon');
        const cooldown = slot.querySelector('.ability-cooldown');
        
        if (icon) {
            if (ability) {
                icon.textContent = ability.name?.[0] || (slotIndex + 1);
                slot.classList.add('active');
            } else {
                icon.textContent = slotIndex + 1;
                slot.classList.remove('active');
            }
        }
        
        // Update cooldown overlay
        if (cooldown) {
            cooldown.style.height = `${cooldownPercent * 100}%`;
        }
        
        if (cooldownPercent > 0) {
            slot.classList.add('on-cooldown');
        } else {
            slot.classList.remove('on-cooldown');
        }
    }
    
    /**
     * Update a gear slot
     */
    updateGearSlot(slotName, item) {
        const slot = document.querySelector(`.gear-slot[data-slot="${slotName}"]`);
        if (!slot) return;
        
        // Clear previous content
        slot.innerHTML = '';
        
        if (item) {
            slot.classList.add('equipped');
            
            // Get rarity color
            const rarity = getRarityFromTier(item.tier);
            const rarityColor = `#${rarity.color.toString(16).padStart(6, '0')}`;
            
            // Create tier badge
            const tierBadge = document.createElement('div');
            tierBadge.className = 'gear-tier-badge';
            tierBadge.textContent = `T${item.tier}`;
            tierBadge.style.color = rarityColor;
            slot.appendChild(tierBadge);
            
            // Set border color based on rarity
            slot.style.borderColor = rarityColor;
            
            // Set title for native tooltip
            slot.title = `${item.variantName} (T${item.tier})`;
        } else {
            slot.classList.remove('equipped');
            slot.style.borderColor = '';
            slot.title = slotName;
        }
    }
    
    /**
     * Update all gear slots
     */
    updateGearSlots() {
        const equipment = gameState.player.equipment;
        
        for (const slotName in equipment) {
            this.updateGearSlot(slotName, equipment[slotName]);
        }
    }
    
    /**
     * Format large numbers
     */
    formatNumber(num) {
        if (num === undefined || num === null) return '0';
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
     * Show a notification
     */
    showNotification(message, type = 'info') {
        console.log(`[${type}] ${message}`);
        
        if (!this.elements.notificationContainer) return;
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Style based on type
        const colors = {
            info: '#4a86c7',
            success: '#44aa44',
            warning: '#ffaa00',
            error: '#cc4444'
        };
        
        notification.style.cssText = `
            padding: 8px 16px;
            background: ${colors[type] || colors.info};
            color: white;
            border-radius: 4px;
            font-size: 14px;
            font-weight: bold;
            text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
            animation: notificationSlide 0.3s ease-out;
            opacity: 1;
            transition: opacity 0.3s;
        `;
        
        this.elements.notificationContainer.appendChild(notification);
        
        // Remove after delay
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, 2500);
    }
    
    /**
     * Show level up effect
     */
    showLevelUp() {
        this.showNotification(`Level Up! Now level ${gameState.player.level}`, 'success');
    }
}

// === SINGLETON ===
export const hud = new HUD();

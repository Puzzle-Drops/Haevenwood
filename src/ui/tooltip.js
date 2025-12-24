// ============================================
// HAEVENWOOD - TOOLTIP SYSTEM
// Item and ability tooltips
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { ELEMENT_NAMES, STAT_NAMES, getRarityFromTier } from '../config/variants.js';
import { getItemDisplayName, formatStatValue, getItemCost } from '../systems/items.js';

// === TOOLTIP MANAGER ===

class TooltipManager {
    constructor() {
        this.tooltip = null;
        this.currentItem = null;
        this.isShiftHeld = false;
    }
    
    /**
     * Initialize tooltip system
     */
    init() {
        // Create tooltip element
        this.tooltip = document.createElement('div');
        this.tooltip.id = 'item-tooltip';
        this.tooltip.className = 'item-tooltip hidden';
        document.getElementById('hud').appendChild(this.tooltip);
        
        // Track shift key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Shift') {
                this.isShiftHeld = true;
                if (this.currentItem) {
                    this.showItemTooltip(this.currentItem, this.lastX, this.lastY, this.isVendorItem);
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            if (e.key === 'Shift') {
                this.isShiftHeld = false;
                if (this.currentItem) {
                    this.showItemTooltip(this.currentItem, this.lastX, this.lastY, this.isVendorItem);
                }
            }
        });
    }
    
    /**
     * Show tooltip for an item
     */
    showItemTooltip(item, x, y, isVendorPreview = false) {
        this.currentItem = item;
        this.lastX = x;
        this.lastY = y;
        this.isVendorItem = isVendorPreview;
        
        let html = '';
        
        if (isVendorPreview) {
            html = this.buildVendorTooltip(item);
        } else if (this.isShiftHeld) {
            html = this.buildDetailedTooltip(item);
        } else {
            html = this.buildSimpleTooltip(item);
        }
        
        this.tooltip.innerHTML = html;
        this.tooltip.classList.remove('hidden');
        
        // Position tooltip
        this.positionTooltip(x, y);
    }
    
    /**
     * Position tooltip near cursor but within screen bounds
     */
    positionTooltip(x, y) {
        const tooltip = this.tooltip;
        const padding = 15;
        
        // Position to the right of cursor by default
        let left = x + padding;
        let top = y + padding;
        
        // Get tooltip dimensions
        const rect = tooltip.getBoundingClientRect();
        const tooltipWidth = rect.width || 250;
        const tooltipHeight = rect.height || 200;
        
        // Keep within game container (1920x1080)
        if (left + tooltipWidth > C.GAME_WIDTH - padding) {
            left = x - tooltipWidth - padding;
        }
        
        if (top + tooltipHeight > C.GAME_HEIGHT - padding) {
            top = C.GAME_HEIGHT - tooltipHeight - padding;
        }
        
        if (left < padding) left = padding;
        if (top < padding) top = padding;
        
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
    }
    
    /**
     * Build simple tooltip HTML (normal hover)
     */
    buildSimpleTooltip(item) {
        const rarity = getRarityFromTier(item.tier);
        const rarityColor = `#${rarity.color.toString(16).padStart(6, '0')}`;
        
        let html = `
            <div class="tooltip-header" style="color: ${rarityColor}">
                ${getItemDisplayName(item)}
            </div>
        `;
        
        // Ability
        if (item.ability) {
            html += `<div class="tooltip-ability">Ability: ${item.ability.name}</div>`;
        }
        
        // Element and power (weapons)
        if (item.element) {
            html += `<div class="tooltip-element">Element: ${ELEMENT_NAMES[item.element]}</div>`;
        }
        
        if (item.powerStat) {
            html += `<div class="tooltip-power">Power: ${STAT_NAMES[item.powerStat]}</div>`;
        }
        
        // Primary stat
        html += `
            <div class="tooltip-divider"></div>
            <div class="tooltip-stat primary">
                +${item.primaryValue} ${STAT_NAMES[item.primaryStat]} (PRIMARY)
            </div>
        `;
        
        // Sub-rolls
        for (const roll of item.subRolls) {
            html += `
                <div class="tooltip-stat">
                    +${formatStatValue(roll.stat, roll.value)} ${roll.statName}
                </div>
            `;
        }
        
        return html;
    }
    
    /**
     * Build detailed tooltip HTML (shift hover)
     */
    buildDetailedTooltip(item) {
        const rarity = getRarityFromTier(item.tier);
        const rarityColor = `#${rarity.color.toString(16).padStart(6, '0')}`;
        
        let html = `
            <div class="tooltip-header" style="color: ${rarityColor}">
                ${getItemDisplayName(item)}
            </div>
        `;
        
        // Ability with description
        if (item.ability) {
            html += `
                <div class="tooltip-ability">Ability: ${item.ability.name}</div>
                <div class="tooltip-ability-desc">${item.ability.description || ''}</div>
            `;
        }
        
        // Element and power (weapons)
        if (item.element) {
            html += `<div class="tooltip-element">Element: ${ELEMENT_NAMES[item.element]}</div>`;
        }
        
        if (item.powerStat) {
            html += `<div class="tooltip-power">Power: ${STAT_NAMES[item.powerStat]}</div>`;
        }
        
        // Primary stat with range
        const primaryRange = item.primaryRange || { min: '?', max: '?' };
        html += `
            <div class="tooltip-divider"></div>
            <div class="tooltip-stat primary">
                +${item.primaryValue}<span class="tooltip-range">(${primaryRange.min}-${primaryRange.max})</span> 
                ${STAT_NAMES[item.primaryStat]} PRIMARY
            </div>
        `;
        
        // Sub-rolls with ranges
        for (const roll of item.subRolls) {
            const range = roll.range || { min: '?', max: '?' };
            html += `
                <div class="tooltip-stat">
                    +${formatStatValue(roll.stat, roll.value)}<span class="tooltip-range">(${range.min}-${range.max})</span> 
                    ${roll.statName}
                </div>
            `;
        }
        
        return html;
    }
    
    /**
     * Build vendor preview tooltip HTML
     */
    buildVendorTooltip(slotInfo) {
        const { tier, slot } = slotInfo;
        const cost = getItemCost(tier);
        
        let html = `
            <div class="tooltip-header vendor-preview">
                [T${tier}] ${slot.charAt(0).toUpperCase() + slot.slice(1)}
            </div>
            <div class="tooltip-vendor-info">
                Type: Random Variant
            </div>
        `;
        
        if (slot === 'weapon') {
            html += `
                <div class="tooltip-vendor-info">Element: Random</div>
                <div class="tooltip-vendor-info">Ability: Random</div>
            `;
        } else if (slot === 'offhand' || slot === 'amulet' || slot === 'ring') {
            html += `
                <div class="tooltip-vendor-info">Ability: Random</div>
            `;
        }
        
        const primaryPoints = F.getPrimaryPoints(tier);
        const subRollPoints = F.getSubRollPoints(tier);
        
        html += `
            <div class="tooltip-divider"></div>
            <div class="tooltip-vendor-stats">
                PRIMARY: ${Math.floor(primaryPoints * 0.5)}-${Math.floor(primaryPoints * 2.0)} points
            </div>
            <div class="tooltip-vendor-stats">
                SUB 1-4: ${Math.floor(subRollPoints * 0.5)}-${Math.floor(subRollPoints * 2.0)} points each
            </div>
            <div class="tooltip-divider"></div>
            <div class="tooltip-cost">
                Cost: ${F.formatCurrency(cost)}
            </div>
        `;
        
        return html;
    }
    
    /**
     * Hide tooltip
     */
    hide() {
        this.currentItem = null;
        this.tooltip.classList.add('hidden');
    }
    
    /**
     * Show ability tooltip
     */
    showAbilityTooltip(ability, x, y) {
        if (!ability) {
            this.hide();
            return;
        }
        
        let html = `
            <div class="tooltip-header ability-header">
                ${ability.name}
            </div>
        `;
        
        if (ability.type !== 'passive') {
            // Active ability stats
            if (ability.damagePercent) {
                html += `<div class="tooltip-stat">Damage: ${Math.floor(ability.damagePercent * 100)}%</div>`;
            }
            if (ability.cooldown) {
                html += `<div class="tooltip-stat">Cooldown: ${ability.cooldown}s</div>`;
            }
            if (ability.manaCost) {
                html += `<div class="tooltip-stat">Mana Cost: ${ability.manaCost}</div>`;
            }
            if (ability.energyCost) {
                html += `<div class="tooltip-stat">Energy Cost: ${ability.energyCost}</div>`;
            }
        }
        
        if (ability.description) {
            html += `<div class="tooltip-divider"></div>`;
            html += `<div class="tooltip-ability-desc">${ability.description}</div>`;
        }
        
        this.tooltip.innerHTML = html;
        this.tooltip.classList.remove('hidden');
        this.positionTooltip(x, y);
    }
}

// === SINGLETON ===
export const tooltipManager = new TooltipManager();

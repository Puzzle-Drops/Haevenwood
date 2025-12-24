// ============================================
// HAEVENWOOD - VENDOR UI
// Item shop interface
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { gameState } from '../state/gameState.js';
import { VENDOR_SLOT_ORDER } from '../config/variants.js';
import { purchaseItem, canAfford, getItemCost } from '../systems/items.js';
import { tooltipManager } from './tooltip.js';
import { hud } from './hud.js';

// === VENDOR MANAGER ===

class VendorManager {
    constructor() {
        this.panel = null;
        this.isOpen = false;
        this.currentTierGroup = 0; // 0 = T1-T10, 1 = T11-T20, etc.
    }
    
    /**
     * Initialize vendor UI
     */
    init() {
        // Vendor panel will be created when opened
    }
    
    /**
     * Open vendor panel
     */
    open() {
        if (this.isOpen) return;
        
        this.createPanel();
        this.isOpen = true;
        gameState.ui.vendorOpen = true;
        
        console.log('Vendor opened');
    }
    
    /**
     * Close vendor panel
     */
    close() {
        if (!this.isOpen) return;
        
        if (this.panel) {
            this.panel.remove();
            this.panel = null;
        }
        
        this.isOpen = false;
        gameState.ui.vendorOpen = false;
        
        tooltipManager.hide();
        console.log('Vendor closed');
    }
    
    /**
     * Toggle vendor panel
     */
    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }
    
    /**
     * Create vendor panel
     */
    createPanel() {
        // Remove existing panel
        if (this.panel) {
            this.panel.remove();
        }
        
        this.panel = document.createElement('div');
        this.panel.id = 'vendor-panel';
        this.panel.className = 'vendor-panel';
        
        // Header
        const header = document.createElement('div');
        header.className = 'vendor-header';
        header.innerHTML = `
            <h2>Item Vendor</h2>
            <button class="panel-close">&times;</button>
        `;
        this.panel.appendChild(header);
        
        // Tier selector
        const tierSelector = document.createElement('div');
        tierSelector.className = 'vendor-tier-selector';
        
        const tierDropdown = document.createElement('select');
        tierDropdown.id = 'vendor-tier-dropdown';
        
        // Create tier group options (T1-T10, T11-T20, etc.)
        for (let i = 0; i < 10; i++) {
            const option = document.createElement('option');
            option.value = i;
            const minTier = i * 10 + 1;
            const maxTier = (i + 1) * 10;
            option.textContent = `Tier ${minTier}-${maxTier}`;
            tierDropdown.appendChild(option);
        }
        
        tierDropdown.value = this.currentTierGroup;
        tierDropdown.onchange = (e) => {
            this.currentTierGroup = parseInt(e.target.value);
            this.updateItemGrid();
        };
        
        tierSelector.appendChild(tierDropdown);
        this.panel.appendChild(tierSelector);
        
        // Currency display
        const currencyDisplay = document.createElement('div');
        currencyDisplay.className = 'vendor-currency';
        currencyDisplay.id = 'vendor-currency';
        this.panel.appendChild(currencyDisplay);
        
        // Item grid container
        const gridContainer = document.createElement('div');
        gridContainer.className = 'vendor-grid-container';
        gridContainer.id = 'vendor-grid';
        this.panel.appendChild(gridContainer);
        
        // Add to HUD
        document.getElementById('hud').appendChild(this.panel);
        
        // Event listeners
        header.querySelector('.panel-close').onclick = () => this.close();
        
        // Populate grid
        this.updateItemGrid();
        this.updateCurrency();
    }
    
    /**
     * Update item grid
     */
    updateItemGrid() {
        const grid = document.getElementById('vendor-grid');
        if (!grid) return;
        
        grid.innerHTML = '';
        
        const baseTier = this.currentTierGroup * 10;
        
        // Create row for each slot type
        for (const slot of VENDOR_SLOT_ORDER) {
            const row = document.createElement('div');
            row.className = 'vendor-row';
            
            // Slot label
            const label = document.createElement('div');
            label.className = 'vendor-slot-label';
            label.textContent = slot.charAt(0).toUpperCase() + slot.slice(1) + 's';
            row.appendChild(label);
            
            // Items for each tier
            const itemsContainer = document.createElement('div');
            itemsContainer.className = 'vendor-items';
            
            for (let t = 1; t <= 10; t++) {
                const tier = baseTier + t;
                const itemSlot = document.createElement('div');
                itemSlot.className = 'vendor-item-slot';
                itemSlot.dataset.tier = tier;
                itemSlot.dataset.slot = slot;
                
                // Tier label
                const tierLabel = document.createElement('span');
                tierLabel.className = 'vendor-tier-label';
                tierLabel.textContent = `T${tier}`;
                itemSlot.appendChild(tierLabel);
                
                // Cost indicator
                const cost = getItemCost(tier);
                const costLabel = document.createElement('span');
                costLabel.className = 'vendor-cost-label';
                costLabel.textContent = F.formatCurrency(cost);
                itemSlot.appendChild(costLabel);
                
                // Affordability styling
                if (!canAfford(tier)) {
                    itemSlot.classList.add('cannot-afford');
                }
                
                // Click to purchase
                itemSlot.onclick = () => this.onItemClick(tier, slot);
                
                // Hover for tooltip
                itemSlot.onmouseenter = (e) => {
                    const rect = itemSlot.getBoundingClientRect();
                    const container = document.getElementById('game-container');
                    const containerRect = container.getBoundingClientRect();
                    const scale = containerRect.width / C.GAME_WIDTH;
                    
                    const x = (rect.left - containerRect.left) / scale;
                    const y = (rect.top - containerRect.top) / scale;
                    
                    tooltipManager.showItemTooltip({ tier, slot }, x + 60, y, true);
                };
                
                itemSlot.onmouseleave = () => {
                    tooltipManager.hide();
                };
                
                itemsContainer.appendChild(itemSlot);
            }
            
            row.appendChild(itemsContainer);
            grid.appendChild(row);
        }
    }
    
    /**
     * Update currency display
     */
    updateCurrency() {
        const display = document.getElementById('vendor-currency');
        if (!display) return;
        
        const c = gameState.player.currency;
        display.innerHTML = `
            <span class="currency-silver">${F.formatNumber(c.silver)}s</span>
            <span class="currency-gold">${F.formatNumber(c.gold)}g</span>
            <span class="currency-diamond">${F.formatNumber(c.diamond)}d</span>
        `;
    }
    
    /**
     * Handle item click (purchase)
     */
    onItemClick(tier, slot) {
        if (!canAfford(tier)) {
            console.log('Cannot afford this item!');
            hud.showNotification('Not enough currency!', 'error');
            return;
        }
        
        // Purchase item
        const item = purchaseItem(tier, slot);
        
        if (item) {
            hud.showNotification(`Purchased ${item.variantName}!`, 'success');
            
            // Update UI
            this.updateCurrency();
            this.updateItemGrid();
            hud.update();
        }
    }
    
    /**
     * Update UI (called from game loop if needed)
     */
    update() {
        if (this.isOpen) {
            this.updateCurrency();
        }
    }
}

// === SINGLETON ===
export const vendorManager = new VendorManager();

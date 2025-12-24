// ============================================
// HAEVENWOOD - STASH UI
// Inventory management interface
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { gameState } from '../state/gameState.js';
import { STAT_NAMES, getRarityFromTier } from '../config/variants.js';
import { 
    getItemDisplayName, 
    equipItem, 
    sortStash, 
    formatStatValue 
} from '../systems/items.js';
import { tooltipManager } from './tooltip.js';
import { hud } from './hud.js';

// === STASH MANAGER ===

class StashManager {
    constructor() {
        this.panel = null;
        this.isOpen = false;
        this.sortCriteria = 'tier';
    }
    
    /**
     * Initialize stash UI
     */
    init() {
        // Stash panel will be created when opened
    }
    
    /**
     * Open stash panel
     */
    open() {
        if (this.isOpen) return;
        
        this.createPanel();
        this.isOpen = true;
        gameState.ui.stashOpen = true;
        
        console.log('Stash opened');
    }
    
    /**
     * Close stash panel
     */
    close() {
        if (!this.isOpen) return;
        
        if (this.panel) {
            this.panel.remove();
            this.panel = null;
        }
        
        this.isOpen = false;
        gameState.ui.stashOpen = false;
        
        tooltipManager.hide();
        console.log('Stash closed');
    }
    
    /**
     * Toggle stash panel
     */
    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }
    
    /**
     * Create stash panel
     */
    createPanel() {
        // Remove existing panel
        if (this.panel) {
            this.panel.remove();
        }
        
        this.panel = document.createElement('div');
        this.panel.id = 'stash-panel';
        this.panel.className = 'stash-panel';
        
        // Header
        const header = document.createElement('div');
        header.className = 'stash-header';
        header.innerHTML = `
            <h2>Stash (${gameState.stash.length} items)</h2>
            <button class="panel-close">&times;</button>
        `;
        this.panel.appendChild(header);
        
        // Sort controls
        const sortControls = document.createElement('div');
        sortControls.className = 'stash-sort-controls';
        sortControls.innerHTML = `
            <span>Sort by:</span>
            <button class="sort-btn ${this.sortCriteria === 'tier' ? 'active' : ''}" data-sort="tier">Tier</button>
            <button class="sort-btn ${this.sortCriteria === 'slot' ? 'active' : ''}" data-sort="slot">Slot</button>
            <button class="sort-btn ${this.sortCriteria === 'name' ? 'active' : ''}" data-sort="name">Name</button>
            <button class="sort-btn ${this.sortCriteria === 'primary' ? 'active' : ''}" data-sort="primary">Primary</button>
        `;
        this.panel.appendChild(sortControls);
        
        // Item list container
        const listContainer = document.createElement('div');
        listContainer.className = 'stash-list-container';
        listContainer.id = 'stash-list';
        this.panel.appendChild(listContainer);
        
        // Add to HUD
        document.getElementById('hud').appendChild(this.panel);
        
        // Event listeners
        header.querySelector('.panel-close').onclick = () => this.close();
        
        sortControls.querySelectorAll('.sort-btn').forEach(btn => {
            btn.onclick = () => {
                this.sortCriteria = btn.dataset.sort;
                sortStash(this.sortCriteria);
                this.updateItemList();
                
                // Update active button
                sortControls.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            };
        });
        
        // Populate list
        sortStash(this.sortCriteria);
        this.updateItemList();
    }
    
    /**
     * Update item list
     */
    updateItemList() {
        const list = document.getElementById('stash-list');
        if (!list) return;
        
        list.innerHTML = '';
        
        if (gameState.stash.length === 0) {
            list.innerHTML = '<div class="stash-empty">Your stash is empty</div>';
            return;
        }
        
        for (const item of gameState.stash) {
            const itemRow = this.createItemRow(item);
            list.appendChild(itemRow);
        }
        
        // Update header count
        const header = this.panel?.querySelector('h2');
        if (header) {
            header.textContent = `Stash (${gameState.stash.length} items)`;
        }
    }
    
    /**
     * Create a stash item row
     */
    createItemRow(item) {
        const row = document.createElement('div');
        row.className = 'stash-item';
        row.dataset.itemId = item.id;
        
        const rarity = getRarityFromTier(item.tier);
        const rarityColor = `#${rarity.color.toString(16).padStart(6, '0')}`;
        
        // Item info
        const info = document.createElement('div');
        info.className = 'stash-item-info';
        
        const name = document.createElement('div');
        name.className = 'stash-item-name';
        name.style.color = rarityColor;
        name.textContent = getItemDisplayName(item);
        info.appendChild(name);
        
        const details = document.createElement('div');
        details.className = 'stash-item-details';
        
        // Show primary stat
        const primaryText = `+${item.primaryValue} ${STAT_NAMES[item.primaryStat]}`;
        
        // Show ability if exists
        const abilityText = item.ability ? ` | ${item.ability.name}` : '';
        
        details.textContent = primaryText + abilityText;
        info.appendChild(details);
        
        row.appendChild(info);
        
        // Equip button
        const equipBtn = document.createElement('button');
        equipBtn.className = 'stash-equip-btn';
        equipBtn.textContent = 'Equip';
        equipBtn.onclick = (e) => {
            e.stopPropagation();
            this.onEquipClick(item);
        };
        row.appendChild(equipBtn);
        
        // Hover for tooltip
        row.onmouseenter = (e) => {
            const rect = row.getBoundingClientRect();
            const container = document.getElementById('game-container');
            const containerRect = container.getBoundingClientRect();
            const scale = containerRect.width / C.GAME_WIDTH;
            
            const x = (rect.right - containerRect.left) / scale;
            const y = (rect.top - containerRect.top) / scale;
            
            tooltipManager.showItemTooltip(item, x + 10, y, false);
        };
        
        row.onmouseleave = () => {
            tooltipManager.hide();
        };
        
        return row;
    }
    
    /**
     * Handle equip button click
     */
    onEquipClick(item) {
        // Only allow equipping in village
        if (gameState.scene !== 'village') {
            hud.showNotification('Can only equip items in village!', 'error');
            return;
        }
        
        equipItem(item);
        
        hud.showNotification(`Equipped ${item.variantName}!`, 'success');
        
        // Update UI
        this.updateItemList();
        hud.updateGearSlots();
        hud.update();
    }
    
    /**
     * Refresh stash display
     */
    refresh() {
        if (this.isOpen) {
            sortStash(this.sortCriteria);
            this.updateItemList();
        }
    }
}

// === SINGLETON ===
export const stashManager = new StashManager();

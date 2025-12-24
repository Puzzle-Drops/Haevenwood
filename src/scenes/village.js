// ============================================
// HAEVENWOOD - VILLAGE SCENE
// Village area with fountain, vendors, portals
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { gameState, fullRestore, enterDungeon } from '../state/gameState.js';
import { renderer } from '../rendering/renderer.js';
import { worldToScreen, getSortDepth } from '../rendering/isometric.js';
import { 
    createFountainSprite, 
    createVendorSprite, 
    createPortalSprite,
    updatePortalSprite,
    createFloorTile
} from '../rendering/sprites.js';
import { vendorManager } from '../ui/vendor.js';
import { exchangeManager } from '../ui/exchange.js';

// === VILLAGE SCENE ===

export class VillageScene {
    constructor() {
        this.fountain = null;
        this.vendor = null;
        this.exchangeVendor = null;
        this.portals = [];
        this.floor = null;
        this.portalPanel = null;
        
        // 10 portals total (each covering 10 tiers)
        this.totalPortals = 10;
        
        this.interactables = [];
    }
    
    /**
     * Initialize the village scene
     */
    init() {
        this.createFloor();
        this.createFountain();
        this.createVendor();
        this.createExchangeVendor();
        this.createPortals();
        
        console.log('Village scene initialized');
    }
    
    /**
     * Create floor tiles
     * Village is roughly 20x15 world units centered on 0,0
     */
    createFloor() {
        this.floor = renderer.createContainer();
        
        // Create a grid of floor tiles in world units
        const tileSize = 1; // 1 world unit per tile
        const rangeX = 20;
        const rangeY = 14;
        
        for (let x = -rangeX; x <= rangeX; x++) {
            for (let y = -rangeY; y <= rangeY; y++) {
                const worldX = x * tileSize;
                const worldY = y * tileSize;
                const isAlt = (x + y) % 2 === 0;
                
                const tile = createFloorTile(worldX, worldY, isAlt);
                this.floor.addChild(tile);
            }
        }
        
        renderer.addToLayer('floor', this.floor);
    }
    
    /**
     * Create the fountain at center
     */
    createFountain() {
        this.fountain = createFountainSprite();
        
        // Position at world origin
        const screen = worldToScreen(0, 0);
        this.fountain.x = screen.x;
        this.fountain.y = screen.y;
        
        renderer.addToLayer('entities', this.fountain);
        
        // Add to interactables (world units)
        this.interactables.push({
            type: 'fountain',
            position: { x: 0, y: 0 },
            radius: C.VILLAGE.fountainRadius, // World units
            sprite: this.fountain
        });
    }
    
    /**
     * Create vendor NPC
     */
    createVendor() {
        this.vendor = createVendorSprite();
        
        // Position to the right of fountain (in world units)
        const vendorPos = { x: 8, y: 3 };
        const screen = worldToScreen(vendorPos.x, vendorPos.y);
        this.vendor.x = screen.x;
        this.vendor.y = screen.y;
        this.vendor.sortDepth = getSortDepth(vendorPos.x, vendorPos.y);
        
        renderer.addToLayer('entities', this.vendor);
        
        // Add to interactables
        this.interactables.push({
            type: 'vendor',
            position: vendorPos,
            radius: 2, // World units
            sprite: this.vendor
        });
    }
    
    /**
     * Create exchange vendor NPC
     */
    createExchangeVendor() {
        this.exchangeVendor = createVendorSprite();
        
        // Position to the left of fountain (in world units)
        const exchangePos = { x: -8, y: 3 };
        const screen = worldToScreen(exchangePos.x, exchangePos.y);
        this.exchangeVendor.x = screen.x;
        this.exchangeVendor.y = screen.y;
        this.exchangeVendor.sortDepth = getSortDepth(exchangePos.x, exchangePos.y);
        
        // Tint the exchange vendor gold to distinguish from item vendor
        if (this.exchangeVendor.body) {
            this.exchangeVendor.body.tint = 0xffd700;
        }
        
        renderer.addToLayer('entities', this.exchangeVendor);
        
        // Add to interactables
        this.interactables.push({
            type: 'exchange',
            position: exchangePos,
            radius: 2, // World units
            sprite: this.exchangeVendor
        });
    }
    
    /**
     * Create dungeon portals (10 portals, each covering 10 tiers)
     */
    createPortals() {
        // Clear existing portals
        this.clearPortals();
        
        // Create 10 portals in two rows
        const spacing = 4;
        const rowY1 = -6;
        const rowY2 = -10;
        
        for (let i = 0; i < this.totalPortals; i++) {
            const portalIndex = i + 1; // 1-10
            const portal = createPortalSprite(portalIndex);
            
            // First row: Portals 1-5, Second row: Portals 6-10
            const row = i < 5 ? 0 : 1;
            const col = i % 5;
            const totalWidth = 4 * spacing;
            const startX = -totalWidth / 2;
            
            const portalPos = { 
                x: startX + col * spacing, 
                y: row === 0 ? rowY1 : rowY2 
            };
            const screen = worldToScreen(portalPos.x, portalPos.y);
            portal.x = screen.x;
            portal.y = screen.y;
            portal.sortDepth = getSortDepth(portalPos.x, portalPos.y);
            
            renderer.addToLayer('entities', portal);
            this.portals.push(portal);
            
            // Add to interactables
            this.interactables.push({
                type: 'portal',
                portalIndex: portalIndex,
                tierStart: portal.tierStart,
                tierEnd: portal.tierEnd,
                position: portalPos,
                radius: 1.8, // World units
                sprite: portal
            });
        }
    }
    
    /**
     * Clear existing portals
     */
    clearPortals() {
        // Remove portal interactables
        this.interactables = this.interactables.filter(i => i.type !== 'portal');
        
        // Remove portal sprites
        for (const portal of this.portals) {
            renderer.removeFromLayer('entities', portal);
            portal.destroy();
        }
        this.portals = [];
    }
    
    /**
     * Update the scene
     */
    update(delta) {
        // Animate fountain
        if (this.fountain && this.fountain.spout) {
            this.fountain.spout.y = -50 + Math.sin(gameState.time.total * 3) * 3;
        }
        
        // Animate portals
        for (const portal of this.portals) {
            updatePortalSprite(portal, delta);
        }
        
        // Check fountain interaction for healing
        this.checkFountainHealing();
    }
    
    /**
     * Heal player when near fountain
     */
    checkFountainHealing() {
        const player = gameState.player;
        const fountainDist = F.distance(player.position.x, player.position.y, 0, 0);
        
        if (fountainDist < C.VILLAGE.fountainRadius) {
            fullRestore();
        }
    }
    
    /**
     * Check for interactions at a world position
     */
    getInteractableAt(worldX, worldY) {
        for (const interactable of this.interactables) {
            const dist = F.distance(worldX, worldY, interactable.position.x, interactable.position.y);
            if (dist <= interactable.radius) {
                return interactable;
            }
        }
        return null;
    }
    
    /**
     * Handle click on interactable
     */
    interact(interactable) {
        switch (interactable.type) {
            case 'fountain':
                fullRestore();
                console.log('Restored at fountain');
                break;
                
            case 'vendor':
                this.openVendor();
                break;
                
            case 'exchange':
                this.openExchange();
                break;
                
            case 'portal':
                this.openPortalPanel(interactable.portalIndex, interactable.tierStart, interactable.tierEnd);
                break;
        }
    }
    
    /**
     * Open vendor UI
     */
    openVendor() {
        vendorManager.open();
    }
    
    /**
     * Open exchange UI
     */
    openExchange() {
        exchangeManager.open();
    }
    
    /**
     * Open portal selection panel with tier selector
     */
    openPortalPanel(portalIndex, tierStart, tierEnd) {
        // Remove existing panel if any
        this.closePortalPanel();
        
        const playerLevel = gameState.player.level;
        
        // Create tier options HTML
        let tierOptionsHtml = '';
        for (let tier = tierStart; tier <= tierEnd; tier++) {
            const levelMin = tier === 1 ? 1 : (tier - 1) * 10 + 1;
            const levelMax = tier * 10;
            const levelRange = tier === 1 ? '1-10' : `${levelMin}-${levelMax}`;
            const recommendedLevel = levelMax;
            const levelDiff = recommendedLevel - playerLevel;
            
            let diffClass = '';
            let diffIcon = '';
            if (levelDiff > 20) {
                diffClass = 'tier-danger';
                diffIcon = '💀';
            } else if (levelDiff > 10) {
                diffClass = 'tier-warning';
                diffIcon = '⚠️';
            } else if (levelDiff > 5) {
                diffClass = 'tier-caution';
                diffIcon = '⚡';
            } else {
                diffClass = 'tier-safe';
                diffIcon = '✓';
            }
            
            tierOptionsHtml += `
                <div class="tier-option ${diffClass}" data-tier="${tier}">
                    <span class="tier-label">T${tier}</span>
                    <span class="tier-levels">Lv ${levelRange}</span>
                    <span class="tier-diff">${diffIcon}</span>
                </div>
            `;
        }
        
        // Create panel
        const panel = document.createElement('div');
        panel.className = 'portal-panel';
        panel.innerHTML = `
            <button class="portal-close">&times;</button>
            <h3>Portal ${portalIndex}</h3>
            <p class="portal-subtitle">Tiers ${tierStart} - ${tierEnd}</p>
            
            <div class="tier-selector">
                <p class="tier-selector-label">Select Tier:</p>
                <div class="tier-options">
                    ${tierOptionsHtml}
                </div>
            </div>
            
            <div class="selected-tier-info hidden">
                <p class="selected-tier-text"></p>
            </div>
            
            <div class="portal-buttons hidden">
                <button class="portal-btn hunt">
                    <span class="btn-icon">🗡️</span>
                    <span class="btn-text">Hunt</span>
                    <span class="btn-desc">Endless enemies</span>
                </button>
                <button class="portal-btn trial">
                    <span class="btn-icon">👑</span>
                    <span class="btn-text">Trial</span>
                    <span class="btn-desc">Clear + Boss</span>
                </button>
            </div>
            
            <p class="portal-hint">
                Select a tier, then choose Hunt or Trial
            </p>
        `;
        
        document.getElementById('hud').appendChild(panel);
        this.portalPanel = panel;
        
        // Track selected tier
        let selectedTier = null;
        
        // Add event listeners for tier selection
        const tierOptions = panel.querySelectorAll('.tier-option');
        const portalButtons = panel.querySelector('.portal-buttons');
        const selectedInfo = panel.querySelector('.selected-tier-info');
        const selectedText = panel.querySelector('.selected-tier-text');
        const huntBtn = panel.querySelector('.hunt');
        const trialBtn = panel.querySelector('.trial');
        
        tierOptions.forEach(option => {
            option.onclick = () => {
                // Remove selection from others
                tierOptions.forEach(o => o.classList.remove('selected'));
                // Select this one
                option.classList.add('selected');
                selectedTier = parseInt(option.dataset.tier);
                
                // Show buttons and info
                portalButtons.classList.remove('hidden');
                selectedInfo.classList.remove('hidden');
                
                // Update info text
                const levelMin = selectedTier === 1 ? 1 : (selectedTier - 1) * 10 + 1;
                const levelMax = selectedTier * 10;
                selectedText.textContent = `Tier ${selectedTier}: Enemy Levels ${levelMin}-${levelMax}`;
                
                // Update hint
                panel.querySelector('.portal-hint').innerHTML = `
                    Hunt: Grind for XP & gold<br>
                    Trial: 25% item drop on clear
                `;
            };
        });
        
        // Add event listeners for buttons
        panel.querySelector('.portal-close').onclick = () => this.closePortalPanel();
        
        huntBtn.onclick = () => {
            if (selectedTier !== null) {
                this.enterDungeon(selectedTier, 'hunt');
            }
        };
        
        trialBtn.onclick = () => {
            if (selectedTier !== null) {
                this.enterDungeon(selectedTier, 'trial');
            }
        };
        
        gameState.ui.portalPanelOpen = true;
        gameState.ui.selectedPortalIndex = portalIndex;
    }
    
    /**
     * Close portal panel
     */
    closePortalPanel() {
        if (this.portalPanel) {
            this.portalPanel.remove();
            this.portalPanel = null;
        }
        gameState.ui.portalPanelOpen = false;
    }
    
    /**
     * Enter a dungeon
     */
    enterDungeon(tier, type) {
        this.closePortalPanel();
        enterDungeon(tier, type);
        
        // Trigger scene change
        window.dispatchEvent(new CustomEvent('sceneChange', { 
            detail: { scene: 'dungeon', tier, type } 
        }));
    }
    
    /**
     * Show the village scene
     */
    show() {
        if (this.floor) this.floor.visible = true;
        if (this.fountain) this.fountain.visible = true;
        if (this.vendor) this.vendor.visible = true;
        if (this.exchangeVendor) this.exchangeVendor.visible = true;
        this.portals.forEach(p => p.visible = true);
    }
    
    /**
     * Hide the village scene
     */
    hide() {
        if (this.floor) this.floor.visible = false;
        if (this.fountain) this.fountain.visible = false;
        if (this.vendor) this.vendor.visible = false;
        if (this.exchangeVendor) this.exchangeVendor.visible = false;
        this.portals.forEach(p => p.visible = false);
        this.closePortalPanel();
    }
    
    /**
     * Clean up
     */
    destroy() {
        this.hide();
        
        if (this.floor) {
            renderer.removeFromLayer('floor', this.floor);
            this.floor.destroy();
        }
        
        if (this.fountain) {
            renderer.removeFromLayer('entities', this.fountain);
            this.fountain.destroy();
        }
        
        if (this.vendor) {
            renderer.removeFromLayer('entities', this.vendor);
            this.vendor.destroy();
        }
        
        if (this.exchangeVendor) {
            renderer.removeFromLayer('entities', this.exchangeVendor);
            this.exchangeVendor.destroy();
        }
        
        for (const portal of this.portals) {
            renderer.removeFromLayer('entities', portal);
            portal.destroy();
        }
        
        this.interactables = [];
    }
}

// === SINGLETON ===
export const villageScene = new VillageScene();

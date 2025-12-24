// ============================================
// HAEVENWOOD - MAIN ENTRY POINT
// Game initialization and main loop
// ============================================

import * as C from './config/constants.js';
import { gameState, initGameState, updateTime, recalculatePlayerStats, respawnPlayer } from './state/gameState.js';
import { saveLoadManager } from './state/saveLoad.js';
import { renderer } from './rendering/renderer.js';
import { vfxManager } from './rendering/vfx.js';
import { player } from './entities/player.js';
import { enemyManager } from './entities/enemy.js';
import { combatManager } from './systems/combat.js';
import { abilitySystem } from './systems/abilities.js';
import { hud } from './ui/hud.js';
import { villageScene } from './scenes/village.js';
import { dungeonScene } from './scenes/dungeonScene.js';
import { tooltipManager } from './ui/tooltip.js';
import { vendorManager } from './ui/vendor.js';
import { stashManager } from './ui/stash.js';
import { exchangeManager } from './ui/exchange.js';
import { settingsManager } from './ui/settings.js';
import * as itemsModule from './systems/items.js';

// Expose items module to window for formulas.js to access
window.itemsModule = itemsModule;

// === GAME CLASS ===

class Game {
    constructor() {
        this.currentScene = null;
        this.isRunning = false;
        this.lastSortTime = 0;
        
        // Statistics tracking
        this.initStatistics();
    }
    
    /**
     * Initialize statistics tracking
     */
    initStatistics() {
        if (!gameState.statistics) {
            gameState.statistics = {
                totalPlayTime: 0,
                totalKills: 0,
                totalDeaths: 0,
                highestTierCleared: 0
            };
        }
    }
    
    /**
     * Initialize the game
     */
    async init() {
        console.log('Initializing Haevenwood...');
        console.log('Phase 5: Polish & Save System');
        
        // Initialize renderer
        await renderer.init();
        
        // Initialize VFX system
        vfxManager.init();
        
        // Initialize game state (before loading save)
        initGameState();
        
        // Initialize save/load system and load save if exists
        const hadSave = saveLoadManager.init();
        
        // If we loaded a save, stats are already set
        // Otherwise, recalculate for fresh start
        if (!hadSave) {
            recalculatePlayerStats();
        }
        
        // Initialize HUD
        hud.init();
        
        // Initialize UI systems
        tooltipManager.init();
        vendorManager.init();
        stashManager.init();
        exchangeManager.init();
        settingsManager.init();
        
        // Setup stash button
        this.setupStashButton();
        
        // Initialize player
        player.init();
        
        // Initialize village scene
        villageScene.init();
        this.currentScene = 'village';
        
        // Center camera on player
        renderer.camera.setTarget(0, 0);
        renderer.camera.snapToTarget();
        
        // Setup input handlers
        this.setupInput();
        
        // Setup scene change listener
        window.addEventListener('sceneChange', (e) => this.onSceneChange(e.detail));
        
        // Setup game event listeners
        this.setupGameEvents();
        
        // Add CSS for notifications and effects
        this.addDynamicStyles();
        
        // Start game loop
        this.isRunning = true;
        renderer.startLoop((delta) => this.update(delta));
        
        console.log('Haevenwood initialized successfully!');
        console.log('Right-click to move in village, click portals to enter dungeons');
    }
    
    /**
     * Setup game event listeners for VFX, sound hooks, etc.
     */
    setupGameEvents() {
        // Enemy death event
        window.addEventListener('enemyDeath', (e) => {
            const { x, y, isEnraged, isBoss } = e.detail;
            
            // Create death particles if particles enabled
            if (gameState.settings.showParticles !== false) {
                vfxManager.createDeathParticles(x, y, { isEnraged, isBoss });
            }
            
            // Update statistics
            gameState.statistics.totalKills++;
            saveLoadManager.markDirty();
        });
        
        // Player death event
        window.addEventListener('playerDeath', () => {
            gameState.statistics.totalDeaths++;
            saveLoadManager.markDirty();
            
            if (gameState.settings.showParticles !== false) {
                vfxManager.addScreenShake(10, 0.5);
            }
        });
        
        // Level up event
        window.addEventListener('playerLevelUp', (e) => {
            const { x, y } = e.detail || gameState.player.position;
            
            if (gameState.settings.showParticles !== false) {
                vfxManager.createLevelUpEffect(x, y);
            }
        });
        
        // Damage dealt event (for hit particles)
        window.addEventListener('damageDealt', (e) => {
            const { x, y, isCrit, element } = e.detail;
            
            if (gameState.settings.showParticles !== false) {
                vfxManager.createHitParticles(x, y, { isCrit, color: vfxManager.getElementColor(element) });
            }
            
            if (isCrit && gameState.settings.screenShakeEnabled !== false) {
                vfxManager.addScreenShake(3, 0.1);
            }
        });
        
        // Ability use event
        window.addEventListener('abilityUsed', (e) => {
            const { x, y, type, element } = e.detail;
            
            if (gameState.settings.showParticles !== false) {
                vfxManager.createAbilityParticles(x, y, type, element);
            }
        });
        
        // Dungeon complete event
        window.addEventListener('dungeonComplete', (e) => {
            const { tier, type } = e.detail;
            
            if (type === 'trial' && tier > (gameState.statistics.highestTierCleared || 0)) {
                gameState.statistics.highestTierCleared = tier;
            }
            
            saveLoadManager.markDirty();
        });
        
        // Boss spawn event
        window.addEventListener('bossSpawn', (e) => {
            if (gameState.settings.screenShakeEnabled !== false) {
                vfxManager.addScreenShake(6, 0.4);
            }
        });
        
        // Heal event
        window.addEventListener('playerHealed', (e) => {
            const { x, y, amount } = e.detail;
            
            if (gameState.settings.showParticles !== false) {
                vfxManager.createHealEffect(x, y, amount);
            }
        });
        
        // Sound event hook (for future audio implementation)
        window.addEventListener('soundEvent', (e) => {
            const { type } = e.detail;
            
            // Sound events are logged but not played (no audio in Phase 5)
            // This provides hook points for future audio implementation
            if (gameState.settings.soundEnabled) {
                // console.log(`Sound event: ${type}`, e.detail);
            }
        });
        
        // Setting changed event
        window.addEventListener('settingChanged', (e) => {
            const { key, value } = e.detail;
            console.log(`Setting changed: ${key} = ${value}`);
        });
    }
    
    /**
     * Add dynamic CSS styles
     */
    addDynamicStyles() {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes notificationSlide {
                from {
                    transform: translateY(-20px);
                    opacity: 0;
                }
                to {
                    transform: translateY(0);
                    opacity: 1;
                }
            }
            
            .ability-effect {
                position: absolute;
                font-size: 24px;
                animation: abilityPop 0.5s ease-out forwards;
                pointer-events: none;
            }
            
            @keyframes abilityPop {
                0% {
                    transform: translate(-50%, -50%) scale(0.5);
                    opacity: 1;
                }
                100% {
                    transform: translate(-50%, -50%) scale(2);
                    opacity: 0;
                }
            }
            
            .ability-slot.on-cooldown .ability-icon {
                opacity: 0.5;
            }
            
            .ability-slot .ability-cooldown {
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                background: rgba(0, 0, 0, 0.7);
                pointer-events: none;
            }
            
            .ability-slot.active {
                border-color: #666;
            }
            
            .tooltip-header.ability-header {
                color: #99ccff;
            }
            
            .notification.fade-out {
                opacity: 0;
                transition: opacity 0.3s ease-out;
            }
        `;
        document.head.appendChild(style);
    }
    
    /**
     * Setup stash toggle button
     */
    setupStashButton() {
        // Create stash button in top-right
        const stashBtn = document.createElement('button');
        stashBtn.id = 'stash-toggle-btn';
        stashBtn.className = 'stash-toggle-btn';
        stashBtn.textContent = 'Stash';
        stashBtn.onclick = () => stashManager.toggle();
        
        document.getElementById('top-bar').appendChild(stashBtn);
    }
    
    /**
     * Setup input handlers
     */
    setupInput() {
        const canvas = renderer.getCanvas();
        
        // Right-click for movement (village only)
        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            
            if (gameState.scene !== 'village') return;
            if (gameState.ui.portalPanelOpen) return;
            if (gameState.ui.settingsOpen) return;
            
            const worldPos = renderer.getMouseWorldPosition(e);
            player.setMoveTarget(worldPos.x, worldPos.y);
        });
        
        // Left-click for interactions
        canvas.addEventListener('click', (e) => {
            if (gameState.scene !== 'village') return;
            if (gameState.ui.portalPanelOpen) return;
            if (gameState.ui.settingsOpen) return;
            
            const worldPos = renderer.getMouseWorldPosition(e);
            const playerPos = gameState.player.position;
            
            // Check if clicking on an interactable
            const interactable = villageScene.getInteractableAt(worldPos.x, worldPos.y);
            
            if (interactable) {
                // Check if player is close enough
                const interactDist = Math.sqrt(
                    Math.pow(interactable.position.x - playerPos.x, 2) + 
                    Math.pow(interactable.position.y - playerPos.y, 2)
                );
                
                if (interactDist <= C.VILLAGE.interactionRange) {
                    villageScene.interact(interactable);
                } else {
                    // Move toward the interactable
                    player.setMoveTarget(interactable.position.x, interactable.position.y);
                }
            }
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Don't process shortcuts if typing in an input
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }
            
            switch (e.key) {
                case 'Escape':
                    // Close panels in priority order
                    if (gameState.ui.settingsOpen) {
                        settingsManager.close();
                    } else if (gameState.ui.portalPanelOpen) {
                        villageScene.closePortalPanel();
                    } else if (gameState.ui.vendorOpen) {
                        vendorManager.close();
                    } else if (gameState.ui.stashOpen) {
                        stashManager.close();
                    } else if (gameState.ui.exchangeOpen) {
                        exchangeManager.close();
                    }
                    break;
                    
                case ' ': // Spacebar - return to village from dungeon
                    if (gameState.scene === 'dungeon') {
                        e.preventDefault();
                        dungeonScene.leave();
                    }
                    break;
                    
                case 'i': // I key - toggle stash
                case 'I':
                    if (gameState.scene === 'village' && !gameState.ui.settingsOpen) {
                        stashManager.toggle();
                    }
                    break;
                    
                case 'v': // V key - toggle vendor (only near vendor)
                case 'V':
                    if (gameState.scene === 'village' && !gameState.ui.settingsOpen) {
                        // Check if near vendor
                        const vendorPos = { x: 8, y: 3 };
                        const playerPos = gameState.player.position;
                        const dist = Math.sqrt(
                            Math.pow(vendorPos.x - playerPos.x, 2) + 
                            Math.pow(vendorPos.y - playerPos.y, 2)
                        );
                        if (dist <= 5 || gameState.ui.vendorOpen) {
                            vendorManager.toggle();
                        }
                    }
                    break;
                    
                case 'e': // E key - toggle exchange (only near exchange vendor)
                case 'E':
                    if (gameState.scene === 'village' && !gameState.ui.settingsOpen) {
                        // Check if near exchange vendor
                        const exchangePos = { x: -8, y: 3 };
                        const playerPosE = gameState.player.position;
                        const distE = Math.sqrt(
                            Math.pow(exchangePos.x - playerPosE.x, 2) + 
                            Math.pow(exchangePos.y - playerPosE.y, 2)
                        );
                        if (distE <= 5 || gameState.ui.exchangeOpen) {
                            exchangeManager.toggle();
                        }
                    }
                    break;
                    
                case 's': // S key - quick save
                case 'S':
                    if (e.ctrlKey) {
                        e.preventDefault();
                        saveLoadManager.save();
                    }
                    break;
            }
        });
    }
    
    /**
     * Handle scene changes
     */
    onSceneChange(detail) {
        const { scene, tier, type } = detail;
        
        console.log(`Scene change: ${this.currentScene} -> ${scene}`);
        
        if (scene === 'dungeon') {
            // Hide village
            villageScene.hide();
            
            // Initialize dungeon
            dungeonScene.init();
            
            // Snap camera to player position in dungeon
            renderer.camera.setTarget(
                gameState.player.position.x,
                gameState.player.position.y
            );
            renderer.camera.snapToTarget();
            
            this.currentScene = 'dungeon';
        } else if (scene === 'village') {
            // Cleanup dungeon
            dungeonScene.cleanup();
            
            // Show village
            villageScene.show();
            
            // Reset camera to village center
            renderer.camera.setTarget(0, 0);
            renderer.camera.snapToTarget();
            renderer.camera.clearBounds();
            
            this.currentScene = 'village';
            
            // Clear any lingering particles
            vfxManager.clearAll();
        }
    }
    
    /**
     * Main update loop
     */
    update(delta) {
        if (!this.isRunning) return;
        
        // Update time
        updateTime(performance.now());
        
        // Clamp delta to prevent huge jumps (e.g., after tab switch)
        delta = Math.min(delta, 0.1);
        
        // Track play time
        if (gameState.statistics) {
            gameState.statistics.totalPlayTime += delta;
        }
        
        // Update combat system (handles regen, death check)
        combatManager.update(delta);
        
        // Handle death respawn timer
        if (gameState.player.isDead) {
            // Death is handled in combat.js with setTimeout
        }
        
        // Update current scene
        if (this.currentScene === 'village') {
            villageScene.update(delta);
        } else if (this.currentScene === 'dungeon') {
            dungeonScene.update(delta);
        }
        
        // Update player
        if (!gameState.player.isDead) {
            player.update(delta);
            
            // Update player buff timers
            if (player.updateBuffs) {
                player.updateBuffs(delta);
            }
        }
        
        // Update VFX
        vfxManager.update(delta);
        
        // Update camera to follow player
        renderer.camera.setTarget(
            gameState.player.position.x,
            gameState.player.position.y
        );
        renderer.updateCamera(delta);
        
        // Sort entities periodically (not every frame for performance)
        const now = performance.now();
        if (now - this.lastSortTime > C.RENDER.sortUpdateInterval) {
            renderer.sortEntities();
            this.lastSortTime = now;
        }
        
        // Update HUD
        hud.update();
    }
    
    /**
     * Pause the game
     */
    pause() {
        this.isRunning = false;
    }
    
    /**
     * Resume the game
     */
    resume() {
        this.isRunning = true;
    }
    
    /**
     * Cleanup and destroy
     */
    destroy() {
        this.isRunning = false;
        renderer.stopLoop();
        saveLoadManager.stopAutoSave();
        
        player.destroy();
        villageScene.destroy();
        dungeonScene.cleanup();
        vfxManager.destroy();
    }
}

// === START GAME ===

const game = new Game();

// Wait for DOM and PixiJS to be ready
window.addEventListener('DOMContentLoaded', () => {
    game.init().catch(err => {
        console.error('Failed to initialize game:', err);
    });
});

// Export for debugging
window.game = game;
window.gameState = gameState;
window.saveLoadManager = saveLoadManager;
window.vfxManager = vfxManager;

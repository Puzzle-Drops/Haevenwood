// ============================================
// HAEVENWOOD - DUNGEON SCENE
// Procedural BSP dungeon with combat
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { gameState, leaveDungeon } from '../state/gameState.js';
import { renderer } from '../rendering/renderer.js';
import { worldToScreen, getSortDepth } from '../rendering/isometric.js';
import { createFloorTile, createWallTile, createCorridorTile } from '../rendering/sprites.js';
import { enemyManager } from '../entities/enemy.js';
import { dungeonGenerator } from '../systems/dungeon.js';
import { abilitySystem } from '../systems/abilities.js';
import { generateItem, addToStash, getItemDisplayName } from '../systems/items.js';
import { hud } from '../ui/hud.js';

// === DUNGEON SCENE ===

export class DungeonScene {
    constructor() {
        this.floor = null;
        this.walls = null;
        this.initialized = false;
        this.dungeonData = null;
    }
    
    /**
     * Initialize dungeon for current tier/type
     */
    init() {
        const dungeon = gameState.dungeon;
        
        // Clear any existing content
        this.cleanup();
        
        // Generate BSP dungeon
        this.dungeonData = dungeonGenerator.generate(dungeon.tier);
        
        // Update dungeon state with generated data
        dungeon.width = this.dungeonData.width;
        dungeon.height = this.dungeonData.height;
        dungeon.bounds = this.dungeonData.bounds;
        dungeon.rooms = this.dungeonData.rooms;
        dungeon.corridors = this.dungeonData.corridors;
        dungeon.spawnPoint = this.dungeonData.spawnPoint;
        
        // Render the dungeon
        this.renderDungeon();
        
        // Set player spawn position
        gameState.player.position = { ...this.dungeonData.spawnPoint };
        
        // Spawn enemies using calculated spawn positions
        this.spawnEnemies();
        
        // Setup leave button
        this.setupLeaveButton();
        
        // Set camera bounds
        renderer.camera.setBounds(0, 0, dungeon.width, dungeon.height);
        
        this.initialized = true;
        console.log(`BSP Dungeon initialized: T${dungeon.tier} ${dungeon.type}`);
        console.log(`  Size: ${dungeon.width}x${dungeon.height} world units`);
        console.log(`  Rooms: ${dungeon.rooms.length}`);
        console.log(`  Corridors: ${dungeon.corridors.length}`);
        console.log(`  Enemies: ${dungeon.totalEnemies}`);
    }
    
    /**
     * Render the BSP dungeon
     */
    renderDungeon() {
        this.floor = renderer.createContainer();
        this.walls = renderer.createContainer();
        
        const { rooms, corridors, width, height } = this.dungeonData;
        
        // Create a grid to track which tiles have been placed
        const tileGrid = {};
        
        // Render rooms
        for (const room of rooms) {
            this.renderRoom(room, tileGrid);
        }
        
        // Render corridors
        for (const corridor of corridors) {
            this.renderCorridor(corridor, tileGrid);
        }
        
        // Render walls around the dungeon edges and gaps
        this.renderWalls(width, height, tileGrid);
        
        renderer.addToLayer('floor', this.floor);
        renderer.addToLayer('entities', this.walls);
    }
    
    /**
     * Render a room
     */
    renderRoom(room, tileGrid) {
        const tileSize = 1;
        
        for (let x = Math.floor(room.x); x < Math.ceil(room.x + room.width); x++) {
            for (let y = Math.floor(room.y); y < Math.ceil(room.y + room.height); y++) {
                const key = `${x},${y}`;
                if (!tileGrid[key]) {
                    const isAlt = (x + y) % 2 === 0;
                    const tile = createFloorTile(x, y, isAlt);
                    this.floor.addChild(tile);
                    tileGrid[key] = 'floor';
                }
            }
        }
    }
    
    /**
     * Render a corridor
     */
    renderCorridor(corridor, tileGrid) {
        for (let x = Math.floor(corridor.x); x < Math.ceil(corridor.x + corridor.width); x++) {
            for (let y = Math.floor(corridor.y); y < Math.ceil(corridor.y + corridor.height); y++) {
                const key = `${x},${y}`;
                if (!tileGrid[key]) {
                    const tile = createCorridorTile(x, y);
                    this.floor.addChild(tile);
                    tileGrid[key] = 'corridor';
                }
            }
        }
    }
    
    /**
     * Render walls around the dungeon
     */
    renderWalls(width, height, tileGrid) {
        // Place walls at edges and where there's no floor
        const margin = 1;
        
        // Create walls around the perimeter
        for (let x = -margin; x <= width + margin; x++) {
            for (let y = -margin; y <= height + margin; y++) {
                const key = `${x},${y}`;
                
                // Skip if already has floor/corridor
                if (tileGrid[key]) continue;
                
                // Check if adjacent to a floor tile
                const hasFloorNeighbor = [
                    tileGrid[`${x-1},${y}`],
                    tileGrid[`${x+1},${y}`],
                    tileGrid[`${x},${y-1}`],
                    tileGrid[`${x},${y+1}`]
                ].some(t => t === 'floor' || t === 'corridor');
                
                // Only place walls adjacent to floor
                if (hasFloorNeighbor || x < 0 || y < 0 || x >= width || y >= height) {
                    const wall = createWallTile(x, y);
                    this.walls.addChild(wall);
                    tileGrid[key] = 'wall';
                }
            }
        }
    }
    
    /**
     * Spawn enemies in the dungeon
     */
    spawnEnemies() {
        const dungeon = gameState.dungeon;
        const spawnPositions = this.dungeonData.spawnPositions;
        const count = dungeon.totalEnemies;
        const levelRange = dungeon.levelRange;
        
        // Shuffle spawn positions
        const shuffled = F.shuffleArray([...spawnPositions]);
        
        // Spawn enemies at random positions
        for (let i = 0; i < count && i < shuffled.length; i++) {
            const pos = shuffled[i];
            
            // Random level in range (trial uses max level only)
            let level;
            if (dungeon.type === 'trial') {
                level = levelRange.max;
            } else {
                level = F.getRandomLevel(levelRange);
            }
            
            // Check for enraged (1% chance)
            const isEnraged = F.rollEnraged();
            
            enemyManager.createEnemy(pos.x, pos.y, level, isEnraged, false);
        }
        
        console.log(`Spawned ${enemyManager.enemies.length} enemies`);
    }
    
    /**
     * Setup the leave dungeon button
     */
    setupLeaveButton() {
        const btn = document.getElementById('leave-dungeon-btn');
        if (btn) {
            btn.onclick = () => this.leave();
        }
    }
    
    /**
     * Update dungeon scene
     */
    update(delta) {
        if (!this.initialized) return;
        
        const dungeon = gameState.dungeon;
        
        // Update ability system
        abilitySystem.update(delta);
        
        // Update enemies
        enemyManager.update(delta);
        
        // Check for trial completion
        if (dungeon.type === 'trial' && !dungeon.bossSpawned) {
            const livingCount = enemyManager.getLivingCount();
            
            if (livingCount === 0) {
                // Spawn boss
                this.spawnBoss();
            }
        }
        
        // Check for trial victory (boss killed)
        if (dungeon.type === 'trial' && dungeon.bossSpawned && dungeon.boss) {
            if (dungeon.boss.isDead || dungeon.boss.hp <= 0) {
                this.onTrialComplete();
            }
        }
        
        // Update kill counter UI
        const killCounter = document.getElementById('kill-counter');
        if (killCounter) {
            const totalKills = dungeon.enemiesKilled;
            const remaining = enemyManager.getLivingCount();
            
            if (dungeon.type === 'trial') {
                killCounter.textContent = `Enemies: ${remaining}`;
            } else {
                killCounter.textContent = `Kills: ${totalKills}`;
            }
        }
        
        // Clamp player to dungeon bounds
        this.clampPlayerPosition();
    }
    
    /**
     * Spawn boss in the largest room
     */
    spawnBoss() {
        const dungeon = gameState.dungeon;
        const rooms = this.dungeonData.rooms;
        
        // Find largest room
        let largestRoom = rooms[0];
        for (const room of rooms) {
            if (room.width * room.height > largestRoom.width * largestRoom.height) {
                largestRoom = room;
            }
        }
        
        // Spawn boss at room center
        const level = dungeon.levelRange.max;
        const boss = enemyManager.createEnemy(
            largestRoom.centerX,
            largestRoom.centerY,
            level,
            false,
            true // isBoss
        );
        
        dungeon.boss = boss;
        dungeon.bossSpawned = true;
        
        console.log(`Boss spawned at (${largestRoom.centerX.toFixed(1)}, ${largestRoom.centerY.toFixed(1)})`);
        hud.showNotification('BOSS SPAWNED!', 'warning');
    }
    
    /**
     * Clamp player position to dungeon bounds
     */
    clampPlayerPosition() {
        const player = gameState.player;
        const bounds = gameState.dungeon.bounds;
        
        if (!bounds) return;
        
        // Check if player is inside a valid area (room or corridor)
        const { rooms, corridors } = this.dungeonData;
        const isInside = dungeonGenerator.isInsideDungeon(
            player.position.x,
            player.position.y,
            rooms,
            corridors
        );
        
        // If outside, push back toward nearest valid position
        if (!isInside) {
            // Find nearest room center
            let nearestDist = Infinity;
            let nearestPos = player.position;
            
            for (const room of rooms) {
                const dist = F.distance(
                    player.position.x, player.position.y,
                    room.centerX, room.centerY
                );
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nearestPos = { x: room.centerX, y: room.centerY };
                }
            }
            
            // Move toward valid position
            const dx = nearestPos.x - player.position.x;
            const dy = nearestPos.y - player.position.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            if (len > 0) {
                player.position.x += (dx / len) * 0.5;
                player.position.y += (dy / len) * 0.5;
            }
        }
        
        // Also clamp to overall bounds
        const margin = 1;
        player.position.x = F.clamp(player.position.x, bounds.minX + margin, bounds.maxX - margin);
        player.position.y = F.clamp(player.position.y, bounds.minY + margin, bounds.maxY - margin);
    }
    
    /**
     * Handle trial completion (boss killed)
     */
    onTrialComplete() {
        console.log('Trial completed!');
        
        // Calculate item drop chance (base 25%)
        let dropChance = C.TRIAL.itemDropChance;
        
        // Check for Fortune amulet passive
        const amuletAbility = gameState.player.abilities[2];
        if (amuletAbility === 'amu_fortune') {
            dropChance += C.TRIAL.fortuneBonus;
        }
        
        const rolled = Math.random() < dropChance;
        
        if (rolled) {
            // Get random slot to drop
            const slots = ['weapon', 'offhand', 'helmet', 'chest', 'legs', 'cape', 'amulet', 'ring'];
            const slot = slots[Math.floor(Math.random() * slots.length)];
            
            // Generate item at dungeon tier
            const tier = gameState.dungeon.tier;
            const item = generateItem(tier, slot);
            
            // Add to stash
            addToStash(item);
            
            console.log(`Item dropped: ${getItemDisplayName(item)}`);
            hud.showNotification(`Loot: ${getItemDisplayName(item)}!`, 'success');
        } else {
            console.log('No item dropped');
            hud.showNotification('Trial Complete!', 'info');
        }
        
        // Return to village after short delay
        setTimeout(() => {
            this.leave();
        }, 2000);
    }
    
    /**
     * Leave dungeon and return to village
     */
    leave() {
        this.cleanup();
        leaveDungeon();
        
        // Trigger scene change
        window.dispatchEvent(new CustomEvent('sceneChange', { 
            detail: { scene: 'village' } 
        }));
    }
    
    /**
     * Cleanup dungeon resources
     */
    cleanup() {
        // Clear ability system
        abilitySystem.clearAll();
        
        // Clear enemies
        enemyManager.clearAll();
        
        // Remove floor
        if (this.floor) {
            renderer.removeFromLayer('floor', this.floor);
            this.floor.destroy({ children: true });
            this.floor = null;
        }
        
        // Remove walls
        if (this.walls) {
            renderer.removeFromLayer('entities', this.walls);
            this.walls.destroy({ children: true });
            this.walls = null;
        }
        
        // Clear dungeon data
        this.dungeonData = null;
        
        // Clear camera bounds
        renderer.camera.clearBounds();
        
        this.initialized = false;
    }
    
    /**
     * Show dungeon scene
     */
    show() {
        if (this.floor) this.floor.visible = true;
        if (this.walls) this.walls.visible = true;
    }
    
    /**
     * Hide dungeon scene
     */
    hide() {
        if (this.floor) this.floor.visible = false;
        if (this.walls) this.walls.visible = false;
    }
    
    /**
     * Check if a point is inside the dungeon
     */
    isPointInDungeon(x, y) {
        if (!this.dungeonData) return false;
        
        return dungeonGenerator.isInsideDungeon(
            x, y,
            this.dungeonData.rooms,
            this.dungeonData.corridors
        );
    }
}

// === SINGLETON ===
export const dungeonScene = new DungeonScene();

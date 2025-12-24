// ============================================
// HAEVENWOOD - ENEMY ENTITY
// Enemy spawning, AI, and behavior
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { gameState, damagePlayer } from '../state/gameState.js';
import { renderer } from '../rendering/renderer.js';
import { 
    createEnemySprite, 
    updateEnemySprite, 
    updateEnemyHpBar,
    createDamageNumber 
} from '../rendering/sprites.js';

// === ENEMY MANAGER ===

export class EnemyManager {
    constructor() {
        this.enemies = [];
        this.respawnTimer = 0;
    }
    
    /**
     * Create a new enemy at world position
     */
    createEnemy(x, y, level, isEnraged = false, isBoss = false) {
        const stats = F.calculateEnemyStats(level, isEnraged, isBoss);
        
        // Generate resistances based on dungeon tier
        const tier = gameState.dungeon.tier;
        const elementOrder = this.getElementOrder(tier);
        const resists = F.generateEnemyResists(tier, elementOrder);
        
        // Add boss resist bonus
        if (isBoss) {
            for (const element in resists) {
                resists[element] = Math.min(C.RESIST_CAP, resists[element] + C.ENEMY.bossResistBonus);
            }
        }
        
        const enemy = {
            id: F.generateId(),
            type: 'wolf', // TODO: Vary by tier in Phase 3
            level: level,
            tier: tier,
            
            isEnraged: isEnraged,
            isBoss: isBoss,
            isDead: false,
            
            ...stats,
            baseMoveSpeed: stats.moveSpeed, // Store for slow effects
            resists: resists,
            
            // World position
            position: { x, y },
            
            // AI state
            target: null,
            state: 'idle',
            attackCooldown: 0,
            
            // Status effects
            isStunned: false,
            stunTimeRemaining: 0,
            slowPercent: 0,
            slowTimeRemaining: 0,
            debuffs: [],
            
            // Sprite reference
            sprite: null
        };
        
        // Create sprite
        enemy.sprite = createEnemySprite(enemy.type, isEnraged, isBoss);
        renderer.addToLayer('entities', enemy.sprite);
        
        // Position sprite
        updateEnemySprite(enemy.sprite, x, y);
        
        this.enemies.push(enemy);
        gameState.dungeon.enemies.push(enemy);
        
        return enemy;
    }
    
    /**
     * Get element order for dungeon (determines resist priorities)
     * Shuffled based on tier for variety
     */
    getElementOrder(tier) {
        const elements = ['physical', 'fire', 'cold', 'lightning'];
        
        // Use tier as seed for consistent ordering per dungeon
        const shuffled = [...elements];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(((tier * 7 + i * 13) % 100) / 100 * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        
        shuffled.push('chaos'); // Chaos always last (never resisted)
        return shuffled;
    }
    
    /**
     * Spawn initial enemies for dungeon
     */
    spawnInitialEnemies(dungeonWidth, dungeonHeight) {
        const count = gameState.dungeon.totalEnemies;
        const levelRange = gameState.dungeon.levelRange;
        
        // Spawn point (player starts here)
        const spawnX = dungeonWidth / 2;
        const spawnY = dungeonHeight / 2;
        
        for (let i = 0; i < count; i++) {
            // Random position in dungeon (in world units)
            // Keep some margin from edges
            const margin = 2;
            const x = margin + Math.random() * (dungeonWidth - margin * 2);
            const y = margin + Math.random() * (dungeonHeight - margin * 2);
            
            // Avoid spawning too close to player spawn
            const distFromSpawn = F.distance(x, y, spawnX, spawnY);
            if (distFromSpawn < 10) {
                // Skip this spawn and try a different position
                i--;
                continue;
            }
            
            // Random level in range
            const level = F.getRandomLevel(levelRange);
            
            // Check for enraged (1% chance)
            const isEnraged = F.rollEnraged();
            
            this.createEnemy(x, y, level, isEnraged, false);
        }
    }
    
    /**
     * Update all enemies
     */
    update(delta) {
        const player = gameState.player;
        
        // Update respawn timer for hunts
        if (gameState.dungeon.type === 'hunt') {
            this.handleRespawns(delta);
        }
        
        // Update each enemy
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            
            if (enemy.isDead) {
                this.removeEnemy(i);
                continue;
            }
            
            this.updateEnemy(enemy, delta);
        }
    }
    
    /**
     * Update single enemy AI and behavior
     */
    updateEnemy(enemy, delta) {
        const player = gameState.player;
        
        // Don't act if player is dead
        if (player.isDead) {
            enemy.state = 'idle';
            enemy.target = null;
            return;
        }
        
        // Update status effects
        this.updateStatusEffects(enemy, delta);
        
        // Don't act if stunned
        if (enemy.isStunned) {
            updateEnemySprite(enemy.sprite, enemy.position.x, enemy.position.y, delta);
            return;
        }
        
        // Update attack cooldown
        if (enemy.attackCooldown > 0) {
            enemy.attackCooldown -= delta;
        }
        
        // Calculate distance to player (in world units)
        const dist = F.distance(
            enemy.position.x, enemy.position.y,
            player.position.x, player.position.y
        );
        
        // State machine
        switch (enemy.state) {
            case 'idle':
                // Check for aggro
                if (dist <= enemy.aggroRange) {
                    enemy.state = 'chasing';
                    enemy.target = player;
                }
                break;
                
            case 'chasing':
                // Move toward player
                if (dist > C.COMBAT.meleeRange) {
                    this.moveToward(enemy, player.position, delta);
                } else {
                    enemy.state = 'attacking';
                }
                break;
                
            case 'attacking':
                // Check if player moved away
                if (dist > C.COMBAT.meleeRange * 1.5) {
                    enemy.state = 'chasing';
                    break;
                }
                
                // Attack if cooldown ready
                if (enemy.attackCooldown <= 0) {
                    this.attack(enemy);
                }
                break;
        }
        
        // Update sprite position
        updateEnemySprite(enemy.sprite, enemy.position.x, enemy.position.y, delta);
        
        // Update HP bar
        const hpPercent = enemy.hp / enemy.maxHp;
        updateEnemyHpBar(enemy.sprite, hpPercent);
    }
    
    /**
     * Update status effects on enemy
     */
    updateStatusEffects(enemy, delta) {
        // Update stun
        if (enemy.isStunned) {
            enemy.stunTimeRemaining -= delta;
            if (enemy.stunTimeRemaining <= 0) {
                enemy.isStunned = false;
                enemy.stunTimeRemaining = 0;
            }
        }
        
        // Update slow
        if (enemy.slowTimeRemaining > 0) {
            enemy.slowTimeRemaining -= delta;
            if (enemy.slowTimeRemaining <= 0) {
                enemy.slowPercent = 0;
                enemy.slowTimeRemaining = 0;
                enemy.moveSpeed = enemy.baseMoveSpeed;
            } else {
                // Apply slow to move speed
                enemy.moveSpeed = enemy.baseMoveSpeed * (1 - enemy.slowPercent);
            }
        }
        
        // Update debuffs
        for (let i = enemy.debuffs.length - 1; i >= 0; i--) {
            const debuff = enemy.debuffs[i];
            debuff.remainingTime -= delta;
            
            if (debuff.remainingTime <= 0) {
                enemy.debuffs.splice(i, 1);
            }
        }
    }
    
    /**
     * Apply stun to enemy
     */
    applyStun(enemy, duration) {
        enemy.isStunned = true;
        enemy.stunTimeRemaining = Math.max(enemy.stunTimeRemaining, duration);
    }
    
    /**
     * Apply slow to enemy
     */
    applySlow(enemy, percent, duration) {
        // Take the stronger slow
        if (percent > enemy.slowPercent || duration > enemy.slowTimeRemaining) {
            enemy.slowPercent = percent;
            enemy.slowTimeRemaining = duration;
            enemy.moveSpeed = enemy.baseMoveSpeed * (1 - percent);
        }
    }
    
    /**
     * Apply debuff to enemy
     */
    applyDebuff(enemy, stat, amount, duration) {
        // Check if debuff already exists
        const existing = enemy.debuffs.find(d => d.stat === stat);
        if (existing) {
            // Refresh duration and take stronger amount
            existing.remainingTime = Math.max(existing.remainingTime, duration);
            existing.amount = Math.max(existing.amount, amount);
        } else {
            enemy.debuffs.push({
                stat,
                amount,
                remainingTime: duration
            });
        }
    }
    
    /**
     * Get total debuff amount for a stat
     */
    getDebuffAmount(enemy, stat) {
        return enemy.debuffs
            .filter(d => d.stat === stat)
            .reduce((sum, d) => sum + d.amount, 0);
    }
    
    /**
     * Move enemy toward a position
     */
    moveToward(enemy, targetPos, delta) {
        const dx = targetPos.x - enemy.position.x;
        const dy = targetPos.y - enemy.position.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < 0.1) return;
        
        const speed = enemy.moveSpeed;
        const moveAmount = speed * delta;
        
        // Don't overshoot
        const actualMove = Math.min(moveAmount, dist - C.COMBAT.meleeRange * 0.5);
        
        if (actualMove <= 0) return;
        
        const moveX = (dx / dist) * actualMove;
        const moveY = (dy / dist) * actualMove;
        
        enemy.position.x += moveX;
        enemy.position.y += moveY;
    }
    
    /**
     * Enemy attacks player
     */
    attack(enemy) {
        const player = gameState.player;
        
        // Set cooldown
        enemy.attackCooldown = 1 / enemy.attackSpeed;
        
        // Calculate damage
        const result = F.calculateEnemyDamage(enemy, player);
        
        // Apply damage
        damagePlayer(result.damage);
        
        // Show damage number
        const screenPos = renderer.camera.worldToScreen(
            player.position.x, 
            player.position.y
        );
        createDamageNumber(result.damage, screenPos.x, screenPos.y - 30, false, 'player');
    }
    
    /**
     * Handle enemy respawns in hunt mode
     */
    handleRespawns(delta) {
        this.respawnTimer += delta;
        
        const aliveCount = this.enemies.filter(e => !e.isDead).length;
        const targetCount = gameState.dungeon.totalEnemies;
        
        // Respawn if below target and timer ready
        if (aliveCount < targetCount && this.respawnTimer >= C.DUNGEON.respawnTime) {
            this.respawnTimer = 0;
            
            // Find a spawn position away from player
            const spawnPos = this.findRespawnPosition();
            
            if (spawnPos) {
                const levelRange = gameState.dungeon.levelRange;
                const level = F.getRandomLevel(levelRange);
                const isEnraged = F.rollEnraged();
                
                this.createEnemy(spawnPos.x, spawnPos.y, level, isEnraged, false);
            }
        }
    }
    
    /**
     * Find a valid respawn position
     */
    findRespawnPosition() {
        const player = gameState.player;
        const dungeon = gameState.dungeon;
        
        const margin = 2;
        const minDistFromPlayer = 10; // World units
        
        // Try to find a position away from player
        for (let attempts = 0; attempts < 10; attempts++) {
            const x = margin + Math.random() * (dungeon.width - margin * 2);
            const y = margin + Math.random() * (dungeon.height - margin * 2);
            
            const dist = F.distance(x, y, player.position.x, player.position.y);
            
            if (dist > minDistFromPlayer) {
                return { x, y };
            }
        }
        
        // Fallback: any valid position
        return {
            x: margin + Math.random() * (dungeon.width - margin * 2),
            y: margin + Math.random() * (dungeon.height - margin * 2)
        };
    }
    
    /**
     * Remove an enemy
     */
    removeEnemy(index) {
        const enemy = this.enemies[index];
        
        // Remove sprite
        if (enemy.sprite) {
            renderer.removeFromLayer('entities', enemy.sprite);
            enemy.sprite.destroy();
        }
        
        // Remove from arrays
        this.enemies.splice(index, 1);
        
        const dungeonIndex = gameState.dungeon.enemies.indexOf(enemy);
        if (dungeonIndex > -1) {
            gameState.dungeon.enemies.splice(dungeonIndex, 1);
        }
    }
    
    /**
     * Clear all enemies
     */
    clearAll() {
        for (const enemy of this.enemies) {
            if (enemy.sprite) {
                renderer.removeFromLayer('entities', enemy.sprite);
                enemy.sprite.destroy();
            }
        }
        
        this.enemies = [];
        gameState.dungeon.enemies = [];
        this.respawnTimer = 0;
    }
    
    /**
     * Spawn boss (for trials)
     */
    spawnBoss() {
        const dungeon = gameState.dungeon;
        const level = dungeon.levelRange.max;
        
        // Spawn at center
        const x = dungeon.width / 2;
        const y = dungeon.height / 2;
        
        const boss = this.createEnemy(x, y, level, false, true);
        dungeon.boss = boss;
        dungeon.bossSpawned = true;
        
        console.log(`Boss spawned! Level ${level}`);
        
        return boss;
    }
    
    /**
     * Check if all enemies are dead (for trials)
     */
    areAllEnemiesDead() {
        return this.enemies.every(e => e.isDead || e.hp <= 0);
    }
    
    /**
     * Get living enemy count
     */
    getLivingCount() {
        return this.enemies.filter(e => !e.isDead && e.hp > 0).length;
    }
}

// === SINGLETON ===
export const enemyManager = new EnemyManager();

// ============================================
// HAEVENWOOD - COMBAT SYSTEM
// Damage calculations and combat management
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { gameState, regenerateResources, respawnPlayer } from '../state/gameState.js';

// === COMBAT MANAGER ===

export class CombatManager {
    constructor() {
        this.combatLog = [];
        this.maxLogEntries = 100;
        this.respawnTimer = null;
    }
    
    /**
     * Process combat for a frame
     */
    update(delta) {
        // Regenerate resources (only when alive)
        if (!gameState.player.isDead) {
            regenerateResources(delta);
        }
        
        // Check for player death
        if (gameState.resources.hp <= 0 && !gameState.player.isDead) {
            this.onPlayerDeath();
        }
        
        // Update in-combat status
        const hasTarget = gameState.player.target !== null;
        const wasInCombat = gameState.player.inCombat;
        gameState.player.inCombat = hasTarget;
        
        // Log combat state changes
        if (hasTarget && !wasInCombat) {
            this.log('Entered combat');
        } else if (!hasTarget && wasInCombat) {
            this.log('Left combat');
        }
    }
    
    /**
     * Handle player death
     */
    onPlayerDeath() {
        gameState.player.isDead = true;
        gameState.player.target = null;
        gameState.player.targetPosition = null;
        
        this.log('Player died!');
        console.log('Player died! Respawning in 2 seconds...');
        
        // Clear any existing respawn timer
        if (this.respawnTimer) {
            clearTimeout(this.respawnTimer);
        }
        
        // Trigger respawn after delay
        this.respawnTimer = setTimeout(() => {
            respawnPlayer();
            
            // Trigger scene change to village
            window.dispatchEvent(new CustomEvent('sceneChange', { 
                detail: { scene: 'village' } 
            }));
            
            this.log('Respawned at fountain');
            console.log('Respawned at village fountain');
        }, 2000);
    }
    
    /**
     * Calculate if an attack hits (for future dodge/accuracy systems)
     */
    rollHit(attacker, defender) {
        // For Phase 1, all attacks hit
        return true;
    }
    
    /**
     * Apply damage over time effect
     */
    applyDoT(target, damagePerTick, duration, tickRate, element = 'physical') {
        // TODO: Implement in later phase
    }
    
    /**
     * Apply a buff
     */
    applyBuff(target, stat, value, duration) {
        // TODO: Implement in later phase
    }
    
    /**
     * Apply a debuff
     */
    applyDebuff(target, stat, value, duration) {
        // TODO: Implement in later phase
    }
    
    /**
     * Log a combat event
     */
    log(message) {
        const entry = {
            time: gameState.time.total,
            message: message
        };
        
        this.combatLog.push(entry);
        
        // Trim log if too long
        if (this.combatLog.length > this.maxLogEntries) {
            this.combatLog.shift();
        }
    }
    
    /**
     * Get recent combat log entries
     */
    getRecentLog(count = 10) {
        return this.combatLog.slice(-count);
    }
    
    /**
     * Clear combat log
     */
    clearLog() {
        this.combatLog = [];
    }
    
    /**
     * Calculate effective DPS
     */
    calculatePlayerDPS() {
        const stats = gameState.playerStats;
        if (!stats) return 0;
        
        const avgCritMult = 1 + (stats.critChance * (stats.critDamage - 1));
        const avgDamage = stats.baseDamage * avgCritMult;
        const dps = avgDamage * stats.attackSpeed;
        
        return dps;
    }
    
    /**
     * Calculate effective HP (considering regen)
     */
    calculateEffectiveHP(duration = 10) {
        const stats = gameState.playerStats;
        if (!stats) return 0;
        return stats.maxHp + (stats.hpRegen * duration);
    }
    
    /**
     * Estimate time to kill enemy
     */
    estimateTimeToKill(enemy) {
        const dps = this.calculatePlayerDPS();
        if (dps <= 0) return Infinity;
        
        // Account for enemy resistance (use lowest as best case)
        const playerElement = gameState.player.element || 'physical';
        const resist = enemy.resists?.[playerElement] || 0;
        const effectiveDps = dps * (1 - resist);
        
        if (effectiveDps <= 0) return Infinity;
        return enemy.hp / effectiveDps;
    }
}

// === SINGLETON ===
export const combatManager = new CombatManager();

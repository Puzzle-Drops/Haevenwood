// ============================================
// HAEVENWOOD - ABILITY SYSTEM
// Ability execution, cooldowns, and effects
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { ABILITIES, getAbilityById } from '../config/abilities.js';
import { gameState, useMana, useEnergy, getEnergyMult } from '../state/gameState.js';
import { renderer } from '../rendering/renderer.js';
import { createDamageNumber, createAbilityEffect } from '../rendering/sprites.js';

// === ABILITY SYSTEM ===

export class AbilitySystem {
    constructor() {
        this.activeEffects = [];     // Active DoTs, buffs, debuffs
        this.activeProjectiles = []; // Active projectiles in flight
        this.activeSummons = [];     // Active summoned entities
        this.effectIdCounter = 0;
    }
    
    /**
     * Update ability system each frame
     */
    update(delta) {
        // Update cooldowns
        this.updateCooldowns(delta);
        
        // Update active effects (DoTs, buffs, debuffs)
        this.updateEffects(delta);
        
        // Update projectiles
        this.updateProjectiles(delta);
        
        // Update summons
        this.updateSummons(delta);
    }
    
    /**
     * Update ability cooldowns
     */
    updateCooldowns(delta) {
        const cooldowns = gameState.player.cooldowns;
        for (let i = 0; i < cooldowns.length; i++) {
            if (cooldowns[i] > 0) {
                cooldowns[i] = Math.max(0, cooldowns[i] - delta);
            }
        }
    }
    
    /**
     * Try to use an ability (returns true if successful)
     */
    useAbility(slotIndex, target = null) {
        const abilities = gameState.player.abilities;
        const cooldowns = gameState.player.cooldowns;
        const abilityId = abilities[slotIndex];
        
        if (!abilityId) return false;
        
        const ability = getAbilityById(abilityId);
        if (!ability) return false;
        
        // Check cooldown
        if (cooldowns[slotIndex] > 0) return false;
        
        // Check resources
        if (ability.manaCost > 0 && gameState.resources.mana < ability.manaCost) {
            return false;
        }
        if (ability.energyCost > 0 && gameState.resources.energy < ability.energyCost) {
            return false;
        }
        
        // Check range if target provided
        if (target && ability.range > 0) {
            const dist = F.distance(
                gameState.player.position.x, gameState.player.position.y,
                target.position.x, target.position.y
            );
            if (dist > ability.range / C.WORLD_SCALE) {
                return false;
            }
        }
        
        // Use resources
        if (ability.manaCost > 0) {
            useMana(ability.manaCost);
        }
        if (ability.energyCost > 0) {
            useEnergy(ability.energyCost);
        }
        
        // Set cooldown (modified by energy for physical abilities)
        let cooldown = ability.cooldown;
        if (ability.energyCost > 0) {
            // Energy-based abilities are affected by energy multiplier
            cooldown /= getEnergyMult();
        }
        cooldowns[slotIndex] = cooldown;
        
        // Execute the ability
        this.executeAbility(ability, target);
        
        // Trigger on_ability passives
        import('../entities/player.js').then(mod => {
            mod.player.triggerOnAbilityPassives(ability, slotIndex);
        });
        
        return true;
    }
    
    /**
     * Execute an ability's effect
     */
    executeAbility(ability, target) {
        const player = gameState.player;
        const stats = gameState.playerStats;
        
        // Calculate base damage
        const baseDamage = stats.baseDamage * (ability.damagePercent || 0);
        
        switch (ability.type) {
            case 'single':
                this.executeSingleTarget(ability, target, baseDamage);
                break;
            
            case 'aoe_cone':
                this.executeAoeCone(ability, target, baseDamage);
                break;
            
            case 'aoe_self':
                this.executeAoeSelf(ability, baseDamage);
                break;
            
            case 'aoe_ground':
                this.executeAoeGround(ability, target, baseDamage);
                break;
            
            case 'line':
                this.executeLine(ability, target, baseDamage);
                break;
            
            case 'chain':
                this.executeChain(ability, target, baseDamage);
                break;
            
            case 'multi':
                this.executeMulti(ability, target, baseDamage);
                break;
            
            case 'dot':
                this.executeDoT(ability, target, baseDamage);
                break;
            
            case 'buff':
                this.executeBuff(ability);
                break;
            
            case 'dash':
                this.executeDash(ability, target, baseDamage);
                break;
            
            case 'summon':
                this.executeSummon(ability);
                break;
        }
    }
    
    /**
     * Single target ability
     */
    executeSingleTarget(ability, target, baseDamage) {
        if (!target || target.isDead) return;
        
        let damage = baseDamage;
        const stats = gameState.playerStats;
        
        // Check for execute bonus (axe_execute)
        if (ability.bonusDamagePercent && ability.bonusThreshold) {
            const hpPercent = target.hp / target.maxHp;
            if (hpPercent < ability.bonusThreshold) {
                damage *= (1 + ability.bonusDamagePercent);
            }
        }
        
        // Check for armor penetration (axe_stab)
        let armorPen = ability.armorPen || 0;
        
        // Check for bonus crit chance (quiver_headshot)
        let bonusCritChance = ability.bonusCritChance || 0;
        
        // Calculate final damage
        const result = this.calculateAbilityDamage(damage, target, armorPen, bonusCritChance);
        
        // Apply damage
        this.applyDamage(target, result.damage, result.isCrit);
        
        // Apply slow if present (wand_frost, quiver_cripple)
        if (ability.slowPercent && ability.slowDuration) {
            this.applySlow(target, ability.slowPercent, ability.slowDuration);
        }
        
        // Apply stun if present (shield_bash)
        if (ability.stunDuration) {
            this.applyStun(target, ability.stunDuration);
        }
        
        // Apply debuff if present (shield_pummel, tome_curse)
        if (ability.debuffStat && ability.debuffPercent && ability.debuffDuration) {
            this.applyDebuff(target, ability.debuffStat, ability.debuffPercent, ability.debuffDuration);
        }
        
        // Mana restore (tome_burn)
        if (ability.manaRestore) {
            const manaGain = result.damage * ability.manaRestore;
            gameState.resources.mana = Math.min(
                stats.maxMana,
                gameState.resources.mana + manaGain
            );
        }
        
        // Create visual effect
        this.createAbilityVisual(ability, target.position);
    }
    
    /**
     * Cone AOE ability (axe_cleave)
     */
    executeAoeCone(ability, target, baseDamage) {
        const player = gameState.player;
        const enemies = gameState.dungeon.enemies;
        
        // Determine direction (toward target or last movement direction)
        let dirX = 1, dirY = 0;
        if (target) {
            const dx = target.position.x - player.position.x;
            const dy = target.position.y - player.position.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            if (len > 0) {
                dirX = dx / len;
                dirY = dy / len;
            }
        }
        
        const coneAngle = (ability.aoeAngle || 90) * Math.PI / 180;
        const range = (ability.aoeRange || 80) / C.WORLD_SCALE;
        
        // Find all enemies in cone
        for (const enemy of enemies) {
            if (enemy.isDead || enemy.hp <= 0) continue;
            
            const dx = enemy.position.x - player.position.x;
            const dy = enemy.position.y - player.position.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > range) continue;
            
            // Check if in cone
            const enemyDirX = dx / dist;
            const enemyDirY = dy / dist;
            const dot = dirX * enemyDirX + dirY * enemyDirY;
            const angle = Math.acos(F.clamp(dot, -1, 1));
            
            if (angle <= coneAngle / 2) {
                const result = this.calculateAbilityDamage(baseDamage, enemy);
                this.applyDamage(enemy, result.damage, result.isCrit);
            }
        }
        
        // Visual effect
        this.createAbilityVisual(ability, player.position);
    }
    
    /**
     * Self-centered AOE (axe_whirlwind, shield_slam, tome_nova)
     */
    executeAoeSelf(ability, baseDamage) {
        const player = gameState.player;
        const enemies = gameState.dungeon.enemies;
        const range = (ability.aoeRange || 100) / C.WORLD_SCALE;
        
        for (const enemy of enemies) {
            if (enemy.isDead || enemy.hp <= 0) continue;
            
            const dist = F.distance(
                player.position.x, player.position.y,
                enemy.position.x, enemy.position.y
            );
            
            if (dist <= range) {
                const result = this.calculateAbilityDamage(baseDamage, enemy);
                this.applyDamage(enemy, result.damage, result.isCrit);
                
                // Apply slow if present (shield_slam)
                if (ability.slowPercent && ability.slowDuration) {
                    this.applySlow(enemy, ability.slowPercent, ability.slowDuration);
                }
            }
        }
        
        // Visual effect
        this.createAbilityVisual(ability, player.position);
    }
    
    /**
     * Ground-targeted AOE (bow_rain, wand_fireball, tome_meteor, quiver_volley, quiver_explosive)
     */
    executeAoeGround(ability, target, baseDamage) {
        const targetPos = target ? target.position : gameState.player.position;
        const enemies = gameState.dungeon.enemies;
        const range = (ability.aoeRange || 60) / C.WORLD_SCALE;
        const delay = ability.delay || 0;
        
        // If there's a delay, schedule the effect
        if (delay > 0) {
            setTimeout(() => {
                this.executeAoeGroundImmediate(ability, targetPos, baseDamage, enemies, range);
            }, delay * 1000);
            
            // Show targeting indicator
            this.createTargetingIndicator(targetPos, range, delay);
        } else {
            this.executeAoeGroundImmediate(ability, targetPos, baseDamage, enemies, range);
        }
    }
    
    /**
     * Execute ground AOE immediately
     */
    executeAoeGroundImmediate(ability, targetPos, baseDamage, enemies, range) {
        for (const enemy of enemies) {
            if (enemy.isDead || enemy.hp <= 0) continue;
            
            const dist = F.distance(
                targetPos.x, targetPos.y,
                enemy.position.x, enemy.position.y
            );
            
            if (dist <= range) {
                // Main target (for explosive arrow)
                let damage = baseDamage;
                
                // Splash damage reduction for secondary targets
                if (ability.splashPercent && dist > 0.5) {
                    damage *= ability.splashPercent;
                }
                
                const result = this.calculateAbilityDamage(damage, enemy);
                this.applyDamage(enemy, result.damage, result.isCrit);
            }
        }
        
        // Visual effect
        this.createAbilityVisual(ability, targetPos);
    }
    
    /**
     * Line/piercing ability (bow_pierce, wand_ray)
     */
    executeLine(ability, target, baseDamage) {
        if (!target) return;
        
        const player = gameState.player;
        const enemies = gameState.dungeon.enemies;
        
        // Calculate line direction
        const dx = target.position.x - player.position.x;
        const dy = target.position.y - player.position.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len === 0) return;
        
        const dirX = dx / len;
        const dirY = dy / len;
        const lineRange = (ability.range || 400) / C.WORLD_SCALE;
        const lineWidth = (ability.lineWidth || 20) / C.WORLD_SCALE;
        
        // Check all enemies along the line
        for (const enemy of enemies) {
            if (enemy.isDead || enemy.hp <= 0) continue;
            
            // Calculate perpendicular distance to line
            const ex = enemy.position.x - player.position.x;
            const ey = enemy.position.y - player.position.y;
            
            // Project onto line
            const projection = ex * dirX + ey * dirY;
            
            // Check if in range (along the line)
            if (projection < 0 || projection > lineRange) continue;
            
            // Calculate perpendicular distance
            const perpDist = Math.abs(ex * (-dirY) + ey * dirX);
            
            if (perpDist <= lineWidth / 2) {
                const result = this.calculateAbilityDamage(baseDamage, enemy);
                this.applyDamage(enemy, result.damage, result.isCrit);
            }
        }
        
        // Visual effect (draw line)
        this.createLineEffect(player.position, {
            x: player.position.x + dirX * lineRange,
            y: player.position.y + dirY * lineRange
        }, ability);
    }
    
    /**
     * Chain ability (wand_chain)
     */
    executeChain(ability, target, baseDamage) {
        if (!target || target.isDead) return;
        
        const enemies = gameState.dungeon.enemies;
        const chainCount = ability.chainCount || 5;
        const chainDecay = ability.chainDecay || 0.2;
        const chainRange = (ability.chainRange || 150) / C.WORLD_SCALE;
        
        let currentTarget = target;
        let currentDamage = baseDamage;
        const hitTargets = new Set();
        hitTargets.add(currentTarget.id);
        
        for (let i = 0; i < chainCount; i++) {
            // Apply damage to current target
            const result = this.calculateAbilityDamage(currentDamage, currentTarget);
            this.applyDamage(currentTarget, result.damage, result.isCrit);
            
            // Find next target
            let nextTarget = null;
            let nearestDist = chainRange;
            
            for (const enemy of enemies) {
                if (enemy.isDead || enemy.hp <= 0) continue;
                if (hitTargets.has(enemy.id)) continue;
                
                const dist = F.distance(
                    currentTarget.position.x, currentTarget.position.y,
                    enemy.position.x, enemy.position.y
                );
                
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nextTarget = enemy;
                }
            }
            
            if (!nextTarget) break;
            
            // Chain visual
            this.createChainEffect(currentTarget.position, nextTarget.position, ability);
            
            hitTargets.add(nextTarget.id);
            currentTarget = nextTarget;
            currentDamage *= (1 - chainDecay);
        }
    }
    
    /**
     * Multi-projectile ability (bow_multi)
     */
    executeMulti(ability, target, baseDamage) {
        if (!target) return;
        
        const player = gameState.player;
        const projectileCount = ability.projectileCount || 3;
        const spreadAngle = (ability.spreadAngle || 30) * Math.PI / 180;
        
        // Calculate base direction
        const dx = target.position.x - player.position.x;
        const dy = target.position.y - player.position.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len === 0) return;
        
        const baseAngle = Math.atan2(dy, dx);
        
        // Fire multiple projectiles
        for (let i = 0; i < projectileCount; i++) {
            const offset = (i - (projectileCount - 1) / 2) * (spreadAngle / (projectileCount - 1 || 1));
            const angle = baseAngle + offset;
            
            const dirX = Math.cos(angle);
            const dirY = Math.sin(angle);
            
            // Create projectile
            this.createProjectile({
                x: player.position.x,
                y: player.position.y,
                dirX,
                dirY,
                speed: 20, // World units per second
                damage: baseDamage,
                range: (ability.range || 300) / C.WORLD_SCALE,
                ability
            });
        }
    }
    
    /**
     * Damage over time ability (quiver_poison)
     */
    executeDoT(ability, target, baseDamage) {
        if (!target || target.isDead) return;
        
        // Apply initial damage
        const initialDamage = baseDamage;
        const result = this.calculateAbilityDamage(initialDamage, target);
        this.applyDamage(target, result.damage, result.isCrit);
        
        // Apply DoT effect
        if (ability.dotPercent && ability.dotDuration && ability.dotTicks) {
            const dotTotalDamage = gameState.playerStats.baseDamage * ability.dotPercent;
            const damagePerTick = dotTotalDamage / ability.dotTicks;
            const tickInterval = ability.dotDuration / ability.dotTicks;
            
            this.activeEffects.push({
                id: this.effectIdCounter++,
                type: 'dot',
                target: target,
                damage: damagePerTick,
                ticksRemaining: ability.dotTicks,
                tickInterval: tickInterval,
                timeUntilTick: tickInterval
            });
        }
        
        this.createAbilityVisual(ability, target.position);
    }
    
    /**
     * Buff ability (shield_revenge)
     */
    executeBuff(ability) {
        if (!ability.buffStat || !ability.buffPercent || !ability.buffDuration) return;
        
        this.activeEffects.push({
            id: this.effectIdCounter++,
            type: 'buff',
            stat: ability.buffStat,
            value: ability.buffPercent,
            duration: ability.buffDuration,
            timeRemaining: ability.buffDuration
        });
        
        this.createAbilityVisual(ability, gameState.player.position);
    }
    
    /**
     * Dash ability (shield_charge)
     */
    executeDash(ability, target, baseDamage) {
        if (!target) return;
        
        const player = gameState.player;
        const dashRange = Math.min(
            (ability.range || 150) / C.WORLD_SCALE,
            F.distance(player.position.x, player.position.y, target.position.x, target.position.y)
        );
        
        // Calculate dash direction
        const dx = target.position.x - player.position.x;
        const dy = target.position.y - player.position.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len === 0) return;
        
        // Move player
        player.position.x += (dx / len) * dashRange;
        player.position.y += (dy / len) * dashRange;
        
        // Damage target
        const result = this.calculateAbilityDamage(baseDamage, target);
        this.applyDamage(target, result.damage, result.isCrit);
        
        // Apply knockback
        if (ability.knockback) {
            const knockbackDist = ability.knockback / C.WORLD_SCALE;
            target.position.x += (dx / len) * knockbackDist;
            target.position.y += (dy / len) * knockbackDist;
        }
        
        this.createAbilityVisual(ability, target.position);
    }
    
    /**
     * Summon ability (tome_familiar)
     */
    executeSummon(ability) {
        const player = gameState.player;
        const stats = gameState.playerStats;
        
        // Create summon entity
        const summon = {
            id: this.effectIdCounter++,
            type: 'familiar',
            position: { 
                x: player.position.x + 2, 
                y: player.position.y + 2 
            },
            damage: stats.baseDamage * (ability.damagePercent || 0.2),
            attackSpeed: ability.summonAttackSpeed || 1.0,
            duration: ability.summonDuration || 10,
            timeRemaining: ability.summonDuration || 10,
            attackCooldown: 0,
            sprite: null
        };
        
        this.activeSummons.push(summon);
        
        // Create visual for summon
        this.createSummonSprite(summon);
        
        this.createAbilityVisual(ability, player.position);
    }
    
    /**
     * Calculate damage with crit and resist
     */
    calculateAbilityDamage(baseDamage, target, armorPen = 0, bonusCritChance = 0) {
        const stats = gameState.playerStats;
        const element = gameState.player.element || 'physical';
        
        // Crit roll
        const critChance = Math.min(1, stats.critChance + bonusCritChance);
        const isCrit = Math.random() < critChance;
        const critMult = isCrit ? stats.critDamage : 1;
        
        // Apply crit
        let damage = baseDamage * critMult;
        
        // Apply resistance (with armor pen)
        if (element !== 'chaos') {
            let resist = target.resists?.[element] || 0;
            resist *= (1 - armorPen); // Armor pen reduces effective resist
            damage *= (1 - resist);
        }
        
        return {
            damage: Math.max(1, Math.floor(damage)),
            isCrit
        };
    }
    
    /**
     * Apply damage to target
     */
    applyDamage(target, damage, isCrit) {
        target.hp -= damage;
        
        // Show damage number
        const screenPos = renderer.camera.worldToScreen(target.position.x, target.position.y);
        createDamageNumber(damage, screenPos.x, screenPos.y - 30, isCrit, 'enemy');
        
        // Trigger on_damage and on_hit passives
        import('../entities/player.js').then(mod => {
            mod.player.triggerOnDamagePassives(target, damage, isCrit);
            mod.player.triggerOnHitPassives(target, damage);
            
            // Check for kill
            if (target.hp <= 0 && !target.isDead) {
                mod.player.onEnemyKill(target);
            }
        });
    }
    
    /**
     * Apply slow effect to target
     */
    applySlow(target, percent, duration) {
        target.slowPercent = percent;
        target.slowDuration = duration;
        target.slowTimeRemaining = duration;
        target.moveSpeed = target.baseMoveSpeed * (1 - percent);
    }
    
    /**
     * Apply stun effect to target
     */
    applyStun(target, duration) {
        target.isStunned = true;
        target.stunDuration = duration;
        target.stunTimeRemaining = duration;
    }
    
    /**
     * Apply debuff to target
     */
    applyDebuff(target, stat, percent, duration) {
        if (!target.debuffs) target.debuffs = [];
        target.debuffs.push({
            stat,
            percent,
            duration,
            timeRemaining: duration
        });
    }
    
    /**
     * Update active effects
     */
    updateEffects(delta) {
        // Update DoTs
        for (let i = this.activeEffects.length - 1; i >= 0; i--) {
            const effect = this.activeEffects[i];
            
            if (effect.type === 'dot') {
                effect.timeUntilTick -= delta;
                
                if (effect.timeUntilTick <= 0) {
                    // Apply tick damage
                    if (effect.target && !effect.target.isDead) {
                        this.applyDamage(effect.target, effect.damage, false);
                    }
                    
                    effect.ticksRemaining--;
                    effect.timeUntilTick = effect.tickInterval;
                    
                    if (effect.ticksRemaining <= 0) {
                        this.activeEffects.splice(i, 1);
                    }
                }
            } else if (effect.type === 'buff') {
                effect.timeRemaining -= delta;
                
                if (effect.timeRemaining <= 0) {
                    this.activeEffects.splice(i, 1);
                }
            }
        }
    }
    
    /**
     * Update projectiles
     */
    updateProjectiles(delta) {
        const enemies = gameState.dungeon.enemies;
        
        for (let i = this.activeProjectiles.length - 1; i >= 0; i--) {
            const proj = this.activeProjectiles[i];
            
            // Move projectile
            proj.x += proj.dirX * proj.speed * delta;
            proj.y += proj.dirY * proj.speed * delta;
            proj.distanceTraveled += proj.speed * delta;
            
            // Check if out of range
            if (proj.distanceTraveled >= proj.range) {
                this.removeProjectile(i);
                continue;
            }
            
            // Check for collision with enemies
            let hit = false;
            for (const enemy of enemies) {
                if (enemy.isDead || enemy.hp <= 0) continue;
                
                const dist = F.distance(proj.x, proj.y, enemy.position.x, enemy.position.y);
                
                if (dist < 1) { // Hit radius
                    const result = this.calculateAbilityDamage(proj.damage, enemy);
                    this.applyDamage(enemy, result.damage, result.isCrit);
                    hit = true;
                    break;
                }
            }
            
            if (hit) {
                this.removeProjectile(i);
                continue;
            }
            
            // Update sprite position
            if (proj.sprite) {
                const screenPos = renderer.camera.worldToScreen(proj.x, proj.y);
                proj.sprite.position.set(screenPos.x, screenPos.y);
            }
        }
    }
    
    /**
     * Create a projectile
     */
    createProjectile(config) {
        const proj = {
            x: config.x,
            y: config.y,
            dirX: config.dirX,
            dirY: config.dirY,
            speed: config.speed,
            damage: config.damage,
            range: config.range,
            distanceTraveled: 0,
            ability: config.ability,
            sprite: null
        };
        
        // Create sprite
        try {
            import('../rendering/sprites.js').then(sprites => {
                if (sprites.createProjectileSprite) {
                    proj.sprite = sprites.createProjectileSprite(config.ability);
                    renderer.addToLayer('effects', proj.sprite);
                }
            });
        } catch (e) {
            // Sprites module may not have projectile support yet
        }
        
        this.activeProjectiles.push(proj);
        return proj;
    }
    
    /**
     * Remove a projectile
     */
    removeProjectile(index) {
        const proj = this.activeProjectiles[index];
        if (proj.sprite) {
            renderer.removeFromLayer('effects', proj.sprite);
            proj.sprite.destroy();
        }
        this.activeProjectiles.splice(index, 1);
    }
    
    /**
     * Update summons
     */
    updateSummons(delta) {
        const enemies = gameState.dungeon.enemies;
        
        for (let i = this.activeSummons.length - 1; i >= 0; i--) {
            const summon = this.activeSummons[i];
            
            summon.timeRemaining -= delta;
            
            if (summon.timeRemaining <= 0) {
                this.removeSummon(i);
                continue;
            }
            
            // Simple AI: find nearest enemy and attack
            summon.attackCooldown -= delta;
            
            if (summon.attackCooldown <= 0) {
                let nearestEnemy = null;
                let nearestDist = 10; // Attack range
                
                for (const enemy of enemies) {
                    if (enemy.isDead || enemy.hp <= 0) continue;
                    
                    const dist = F.distance(
                        summon.position.x, summon.position.y,
                        enemy.position.x, enemy.position.y
                    );
                    
                    if (dist < nearestDist) {
                        nearestDist = dist;
                        nearestEnemy = enemy;
                    }
                }
                
                if (nearestEnemy) {
                    // Attack
                    this.applyDamage(nearestEnemy, summon.damage, false);
                    summon.attackCooldown = 1 / summon.attackSpeed;
                }
            }
            
            // Move toward player
            const player = gameState.player;
            const dist = F.distance(
                summon.position.x, summon.position.y,
                player.position.x, player.position.y
            );
            
            if (dist > 3) {
                const dx = player.position.x - summon.position.x;
                const dy = player.position.y - summon.position.y;
                summon.position.x += (dx / dist) * 5 * delta;
                summon.position.y += (dy / dist) * 5 * delta;
            }
            
            // Update sprite
            if (summon.sprite) {
                const screenPos = renderer.camera.worldToScreen(summon.position.x, summon.position.y);
                summon.sprite.position.set(screenPos.x, screenPos.y);
            }
        }
    }
    
    /**
     * Create summon sprite
     */
    createSummonSprite(summon) {
        try {
            import('../rendering/sprites.js').then(sprites => {
                if (sprites.createSummonSprite) {
                    summon.sprite = sprites.createSummonSprite(summon.type);
                    renderer.addToLayer('entities', summon.sprite);
                }
            });
        } catch (e) {
            // Sprites module may not have summon support yet
        }
    }
    
    /**
     * Remove a summon
     */
    removeSummon(index) {
        const summon = this.activeSummons[index];
        if (summon.sprite) {
            renderer.removeFromLayer('entities', summon.sprite);
            summon.sprite.destroy();
        }
        this.activeSummons.splice(index, 1);
    }
    
    /**
     * Create visual effect for ability
     */
    createAbilityVisual(ability, position) {
        try {
            createAbilityEffect(ability, position.x, position.y);
        } catch (e) {
            // Visual effects are optional
        }
    }
    
    /**
     * Create targeting indicator for delayed abilities
     */
    createTargetingIndicator(position, radius, duration) {
        // TODO: Implement targeting circle visual
    }
    
    /**
     * Create line effect for piercing abilities
     */
    createLineEffect(start, end, ability) {
        // TODO: Implement line visual
    }
    
    /**
     * Create chain effect for chain lightning
     */
    createChainEffect(start, end, ability) {
        // TODO: Implement chain visual
    }
    
    /**
     * Get active buff value for a stat
     */
    getBuffValue(stat) {
        let total = 0;
        for (const effect of this.activeEffects) {
            if (effect.type === 'buff' && effect.stat === stat) {
                total += effect.value;
            }
        }
        return total;
    }
    
    /**
     * Check if player has a specific buff active
     */
    hasActiveBuff(stat) {
        return this.activeEffects.some(e => e.type === 'buff' && e.stat === stat);
    }
    
    /**
     * Clear all effects (on death, scene change)
     */
    clearAll() {
        // Clear effects
        this.activeEffects = [];
        
        // Clear projectiles
        for (const proj of this.activeProjectiles) {
            if (proj.sprite) {
                renderer.removeFromLayer('effects', proj.sprite);
                proj.sprite.destroy();
            }
        }
        this.activeProjectiles = [];
        
        // Clear summons
        for (const summon of this.activeSummons) {
            if (summon.sprite) {
                renderer.removeFromLayer('entities', summon.sprite);
                summon.sprite.destroy();
            }
        }
        this.activeSummons = [];
    }
    
    /**
     * Get cooldown percentage for UI display
     */
    getCooldownPercent(slotIndex) {
        const abilities = gameState.player.abilities;
        const cooldowns = gameState.player.cooldowns;
        const abilityId = abilities[slotIndex];
        
        if (!abilityId) return 0;
        
        const ability = getAbilityById(abilityId);
        if (!ability) return 0;
        
        const currentCd = cooldowns[slotIndex] || 0;
        const maxCd = ability.cooldown || 1;
        
        return currentCd / maxCd;
    }
}

// === SINGLETON ===
export const abilitySystem = new AbilitySystem();

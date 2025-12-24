// ============================================
// HAEVENWOOD - PLAYER ENTITY
// Player movement, input, and behavior
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { gameState, useEnergy, getEnergyMult, addXp, addCurrency, onKillRegen } from '../state/gameState.js';
import { renderer } from '../rendering/renderer.js';
import { createPlayerSprite, updatePlayerSprite, createDamageNumber, createXpNumber, createCurrencyNumber } from '../rendering/sprites.js';
import { abilitySystem } from '../systems/abilities.js';
import { getAbilityById, getUnarmedAbility } from '../config/abilities.js';

// === PLAYER CONTROLLER ===

export class Player {
    constructor() {
        this.sprite = null;
        this.isMoving = false;
    }
    
    /**
     * Initialize player sprite
     */
    init() {
        this.sprite = createPlayerSprite();
        renderer.addToLayer('entities', this.sprite);
        
        // Position at spawn
        this.updateSpritePosition();
    }
    
    /**
     * Update player each frame
     */
    update(delta) {
        const player = gameState.player;
        
        if (player.isDead) return;
        
        // Movement (only in village with manual control)
        if (gameState.scene === 'village' && player.targetPosition) {
            this.handleMovement(delta);
        }
        
        // Combat (auto in dungeon)
        if (gameState.scene === 'dungeon') {
            this.handleAutoCombat(delta);
        }
        
        // Update attack cooldown (legacy - now using ability cooldowns)
        if (player.attackCooldown > 0) {
            player.attackCooldown -= delta;
        }
        
        // Update unarmed cooldown
        if (player.unarmedCooldown > 0) {
            player.unarmedCooldown -= delta;
        }
        
        // Update stacking buffs
        this.updateBuffs(delta);
        
        // Process in_combat passives
        if (player.inCombat) {
            this.processInCombatPassives(delta);
        }
        
        // Update sprite
        this.updateSpritePosition();
    }
    
    /**
     * Handle manual movement (village)
     */
    handleMovement(delta) {
        const player = gameState.player;
        const stats = gameState.playerStats;
        const target = player.targetPosition;
        
        if (!target) return;
        
        const dx = target.x - player.position.x;
        const dy = target.y - player.position.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Stop threshold (in world units)
        if (dist < 0.5) {
            player.targetPosition = null;
            this.isMoving = false;
            return;
        }
        
        // Calculate effective speed with energy
        const energyMult = getEnergyMult();
        const speed = stats.moveSpeed * energyMult;
        
        // Calculate movement this frame
        const moveAmount = speed * delta;
        
        // Don't overshoot
        const actualMove = Math.min(moveAmount, dist);
        
        // Normalize and move
        const moveX = (dx / dist) * actualMove;
        const moveY = (dy / dist) * actualMove;
        
        player.position.x += moveX;
        player.position.y += moveY;
        
        // Drain energy for movement
        useEnergy(actualMove * C.ENERGY.perUnitMoved);
        
        this.isMoving = true;
    }
    
    /**
     * Handle automatic combat in dungeon
     */
    handleAutoCombat(delta) {
        const player = gameState.player;
        const stats = gameState.playerStats;
        const enemies = gameState.dungeon.enemies;
        
        // Find nearest living enemy
        let nearestEnemy = null;
        let nearestDist = Infinity;
        
        for (const enemy of enemies) {
            if (enemy.hp <= 0 || enemy.isDead) continue;
            
            const dist = F.distance(
                player.position.x, player.position.y,
                enemy.position.x, enemy.position.y
            );
            
            if (dist < nearestDist) {
                nearestDist = dist;
                nearestEnemy = enemy;
            }
        }
        
        player.target = nearestEnemy;
        
        if (!nearestEnemy) {
            player.inCombat = false;
            return;
        }
        
        player.inCombat = true;
        
        // Determine attack range based on weapon type
        const attackRange = this.getAttackRange();
        
        // Move toward enemy if out of range
        if (nearestDist > attackRange) {
            this.moveTowardTarget(nearestEnemy, delta);
        } else {
            // Stop moving, we're in range
            player.targetPosition = null;
            this.isMoving = false;
            
            // Use abilities - priority: Slot 1 (weapon), Slot 2 (offhand)
            this.useAbilitiesOnTarget(nearestEnemy);
        }
    }
    
    /**
     * Get current attack range based on equipped weapon
     */
    getAttackRange() {
        const weapon = gameState.player.equipment?.weapon;
        
        if (!weapon) {
            return C.COMBAT.meleeRange;
        }
        
        // Check weapon type
        switch (weapon.variant) {
            case 'axe':
                return C.COMBAT.meleeRange;
            case 'bow':
                return C.COMBAT.rangedRange;
            case 'wand':
                return C.COMBAT.rangedRange;
            default:
                return C.COMBAT.meleeRange;
        }
    }
    
    /**
     * Try to use abilities on target
     */
    useAbilitiesOnTarget(target) {
        const abilities = gameState.player.abilities;
        const cooldowns = gameState.player.cooldowns;
        const resources = gameState.resources;
        
        // Priority: Use ability with lowest current cooldown that's ready
        // Slot 0 = Weapon ability (primary damage)
        // Slot 1 = Offhand ability (secondary/utility)
        
        // Try weapon ability first (Slot 0)
        if (abilities[0] && cooldowns[0] <= 0) {
            const weaponAbility = getAbilityById(abilities[0]);
            // Check if we have resources for this ability
            const hasResources = this.canUseAbility(weaponAbility);
            
            if (hasResources) {
                if (abilitySystem.useAbility(0, target)) {
                    // Trigger on_attack passives
                    this.triggerOnAttackPassives(target, weaponAbility);
                    return;
                }
            }
        }
        
        // Try offhand ability (Slot 1)
        if (abilities[1] && cooldowns[1] <= 0) {
            const offhandAbility = getAbilityById(abilities[1]);
            const hasResources = this.canUseAbility(offhandAbility);
            
            if (hasResources) {
                if (abilitySystem.useAbility(1, target)) {
                    // Trigger on_attack passives
                    this.triggerOnAttackPassives(target, offhandAbility);
                    return;
                }
            }
        }
        
        // Fallback: Use unarmed strike if we have no resources for other abilities
        // or if cooldowns prevent using main abilities
        this.tryUnarmedFallback(target, abilities, cooldowns);
    }
    
    /**
     * Check if player can use an ability (has enough resources)
     */
    canUseAbility(ability) {
        if (!ability) return false;
        const resources = gameState.resources;
        
        if (ability.manaCost > 0 && resources.mana < ability.manaCost) {
            return false;
        }
        if (ability.energyCost > 0 && resources.energy < ability.energyCost) {
            return false;
        }
        return true;
    }
    
    /**
     * Try to use unarmed strike as fallback
     */
    tryUnarmedFallback(target, abilities, cooldowns) {
        // Only use unarmed if we can't use our main abilities
        const weaponAbility = abilities[0] ? getAbilityById(abilities[0]) : null;
        const offhandAbility = abilities[1] ? getAbilityById(abilities[1]) : null;
        
        // Check if we should use unarmed (no resources OR all on cooldown)
        const weaponReady = abilities[0] && cooldowns[0] <= 0 && this.canUseAbility(weaponAbility);
        const offhandReady = abilities[1] && cooldowns[1] <= 0 && this.canUseAbility(offhandAbility);
        
        // If either main ability is ready and usable, don't use unarmed
        if (weaponReady || offhandReady) return;
        
        // Check unarmed cooldown (stored separately or use slot 5)
        if (!gameState.player.unarmedCooldown) {
            gameState.player.unarmedCooldown = 0;
        }
        
        if (gameState.player.unarmedCooldown <= 0) {
            const unarmed = getUnarmedAbility();
            
            // Calculate damage and apply
            const stats = gameState.playerStats;
            const baseDamage = stats.baseDamage * unarmed.damagePercent;
            
            // Roll crit
            const isCrit = Math.random() < stats.critChance;
            const critMult = isCrit ? stats.critDamage : 1;
            let damage = baseDamage * critMult;
            
            // Apply physical resist
            const resist = target.resists?.physical || 0;
            damage *= (1 - resist);
            damage = Math.max(1, Math.floor(damage));
            
            // Apply damage
            target.hp -= damage;
            
            // Show damage number
            const screenPos = renderer.camera.worldToScreen(target.position.x, target.position.y);
            createDamageNumber(damage, screenPos.x, screenPos.y - 30, isCrit, 'enemy');
            
            // Emit damage event for VFX
            window.dispatchEvent(new CustomEvent('damageDealt', {
            detail: {
                x: target.position.x,
                y: target.position.y,
                isCrit: isCrit,
                element: 'physical'
            }
        }));
        
        // Set cooldown
        gameState.player.unarmedCooldown = unarmed.cooldown;
            
            // Trigger on_attack passives
            this.triggerOnAttackPassives(target, unarmed);
            
            // Check for kill
            if (target.hp <= 0) {
                this.onEnemyKill(target);
            }
        }
    }
    
    /**
     * Move toward a target enemy
     */
    moveTowardTarget(target, delta) {
        const player = gameState.player;
        const stats = gameState.playerStats;
        const attackRange = this.getAttackRange();
        
        const dx = target.position.x - player.position.x;
        const dy = target.position.y - player.position.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < 0.1) return;
        
        // Calculate effective speed
        const energyMult = getEnergyMult();
        const speed = stats.moveSpeed * energyMult;
        
        // Calculate movement
        const moveAmount = speed * delta;
        const actualMove = Math.min(moveAmount, dist - attackRange * 0.5);
        
        if (actualMove <= 0) return;
        
        // Move toward target
        const moveX = (dx / dist) * actualMove;
        const moveY = (dy / dist) * actualMove;
        
        player.position.x += moveX;
        player.position.y += moveY;
        
        // Drain energy
        useEnergy(actualMove * C.ENERGY.perUnitMoved);
        
        this.isMoving = true;
    }
    
    /**
     * Handle enemy kill
     */
    onEnemyKill(enemy) {
        const player = gameState.player;
        
        // Calculate rewards
        const xp = F.getXpFromKill(
            player.level,
            enemy.level,
            enemy.isEnraged,
            enemy.isBoss
        );
        
        const silver = F.getSilverFromKill(
            enemy.level,
            enemy.isEnraged,
            enemy.isBoss
        );
        
        // Apply rewards
        addXp(xp);
        addCurrency(silver);
        onKillRegen();
        
        // Trigger passive abilities on kill
        this.triggerOnKillPassives(enemy);
        
        // Update kill counter
        gameState.dungeon.enemiesKilled++;
        
        // Show floating numbers
        const screenPos = renderer.camera.worldToScreen(enemy.position.x, enemy.position.y);
        createXpNumber(xp, screenPos.x, screenPos.y - 50);
        createCurrencyNumber(silver, screenPos.x, screenPos.y - 40);
        
        // Mark enemy as dead for removal
        enemy.isDead = true;
        
        // Emit enemy death event for VFX
        window.dispatchEvent(new CustomEvent('enemyDeath', {
            detail: {
                x: enemy.position.x,
                y: enemy.position.y,
                isEnraged: enemy.isEnraged,
                isBoss: enemy.isBoss,
                level: enemy.level
            }
        }));
    }
    
    /**
     * Trigger on-kill passive abilities
     */
    triggerOnKillPassives(enemy) {
        const abilities = gameState.player.abilities;
        
        // Check slots 2, 3, 4 (amulet, ring1, ring2) for passive abilities
        for (let i = 2; i <= 4; i++) {
            if (!abilities[i]) continue;
            
            const ability = getAbilityById(abilities[i]);
            if (!ability || ability.type !== 'passive') continue;
            if (ability.trigger !== 'on_kill') continue;
            
            // Execute passive effect
            this.executePassiveEffect(ability, enemy);
        }
    }
    
    /**
     * Trigger on-attack passive abilities
     */
    triggerOnAttackPassives(target, usedAbility) {
        const abilities = gameState.player.abilities;
        
        // Check slots 2, 3, 4 (amulet, ring1, ring2) for passive abilities
        for (let i = 2; i <= 4; i++) {
            if (!abilities[i]) continue;
            
            const ability = getAbilityById(abilities[i]);
            if (!ability || ability.type !== 'passive') continue;
            if (ability.trigger !== 'on_attack') continue;
            
            this.executeOnAttackPassive(ability, target, usedAbility);
        }
    }
    
    /**
     * Execute on_attack passive effect
     */
    executeOnAttackPassive(ability, target, usedAbility) {
        const effect = ability.effect;
        if (!effect) return;
        
        switch (effect.type) {
            case 'double_attack':
                // Berserker: 15% chance to attack twice
                if (Math.random() < effect.chance) {
                    // Repeat the last attack
                    if (usedAbility && usedAbility.type === 'single') {
                        const stats = gameState.playerStats;
                        const baseDamage = stats.baseDamage * (usedAbility.damagePercent || 1);
                        const isCrit = Math.random() < stats.critChance;
                        const critMult = isCrit ? stats.critDamage : 1;
                        let damage = baseDamage * critMult;
                        
                        const element = gameState.player.element || 'physical';
                        if (element !== 'chaos') {
                            const resist = target.resists?.[element] || 0;
                            damage *= (1 - resist);
                        }
                        damage = Math.max(1, Math.floor(damage));
                        
                        target.hp -= damage;
                        const screenPos = renderer.camera.worldToScreen(target.position.x, target.position.y);
                        createDamageNumber(damage, screenPos.x + 10, screenPos.y - 40, isCrit, 'enemy');
                        
                        if (target.hp <= 0 && !target.isDead) {
                            this.onEnemyKill(target);
                        }
                    }
                }
                break;
                
            case 'execute_bonus':
                // Executioner: +30% dmg to <30% HP enemies
                // This is handled in ability damage calculation, just track it
                break;
        }
    }
    
    /**
     * Trigger on-damage passives (when player deals damage)
     */
    triggerOnDamagePassives(target, damage, isCrit) {
        const abilities = gameState.player.abilities;
        
        for (let i = 2; i <= 4; i++) {
            if (!abilities[i]) continue;
            
            const ability = getAbilityById(abilities[i]);
            if (!ability || ability.type !== 'passive') continue;
            if (ability.trigger !== 'on_damage') continue;
            
            this.executeOnDamagePassive(ability, target, damage, isCrit);
        }
        
        // Also trigger on_crit passives if this was a crit
        if (isCrit) {
            this.triggerOnCritPassives(target, damage);
        }
    }
    
    /**
     * Execute on_damage passive effect
     */
    executeOnDamagePassive(ability, target, damage, isCrit) {
        const effect = ability.effect;
        if (!effect) return;
        
        const stats = gameState.playerStats;
        const resources = gameState.resources;
        
        switch (effect.type) {
            case 'lifesteal':
                // Vampiric: Heal 5% of damage dealt
                const heal = damage * effect.percent;
                resources.hp = Math.min(stats.maxHp, resources.hp + heal);
                break;
        }
    }
    
    /**
     * Trigger on-crit passives
     */
    triggerOnCritPassives(target, damage) {
        const abilities = gameState.player.abilities;
        
        for (let i = 2; i <= 4; i++) {
            if (!abilities[i]) continue;
            
            const ability = getAbilityById(abilities[i]);
            if (!ability || ability.type !== 'passive') continue;
            if (ability.trigger !== 'on_crit') continue;
            
            this.executeOnCritPassive(ability, target, damage);
        }
    }
    
    /**
     * Execute on_crit passive effect
     */
    executeOnCritPassive(ability, target, damage) {
        const effect = ability.effect;
        if (!effect) return;
        
        switch (effect.type) {
            case 'bonus_damage':
                // Chaos Crit: Crits +20% as Chaos damage (ignores resist)
                const bonusDamage = Math.floor(damage * effect.percent);
                target.hp -= bonusDamage;
                
                const screenPos = renderer.camera.worldToScreen(target.position.x, target.position.y);
                createDamageNumber(bonusDamage, screenPos.x + 15, screenPos.y - 50, false, 'chaos');
                
                if (target.hp <= 0 && !target.isDead) {
                    this.onEnemyKill(target);
                }
                break;
        }
    }
    
    /**
     * Trigger on-hit passives (when player hits an enemy)
     */
    triggerOnHitPassives(target, damage) {
        const abilities = gameState.player.abilities;
        
        for (let i = 2; i <= 4; i++) {
            if (!abilities[i]) continue;
            
            const ability = getAbilityById(abilities[i]);
            if (!ability || ability.type !== 'passive') continue;
            if (ability.trigger !== 'on_hit') continue;
            
            this.executeOnHitPassive(ability, target, damage);
        }
    }
    
    /**
     * Execute on_hit passive effect
     */
    executeOnHitPassive(ability, target, damage) {
        const effect = ability.effect;
        if (!effect) return;
        
        const stats = gameState.playerStats;
        const resources = gameState.resources;
        
        switch (effect.type) {
            case 'resource_gain':
                // Mana Siphon: +1% max mana per hit
                if (effect.resource === 'mana') {
                    const gain = stats.maxMana * effect.percentMax;
                    resources.mana = Math.min(stats.maxMana, resources.mana + gain);
                }
                break;
                
            case 'bonus_damage':
                // Chaos Touch: 10% chance +25% Chaos on hit
                if (effect.chance && Math.random() < effect.chance) {
                    const bonusDamage = Math.floor(damage * effect.percent);
                    target.hp -= bonusDamage;
                    
                    const screenPos = renderer.camera.worldToScreen(target.position.x, target.position.y);
                    createDamageNumber(bonusDamage, screenPos.x + 15, screenPos.y - 50, false, 'chaos');
                    
                    if (target.hp <= 0 && !target.isDead) {
                        this.onEnemyKill(target);
                    }
                }
                break;
        }
    }
    
    /**
     * Process in_combat passive effects (called every frame while in combat)
     */
    processInCombatPassives(delta) {
        const abilities = gameState.player.abilities;
        const stats = gameState.playerStats;
        const resources = gameState.resources;
        
        for (let i = 2; i <= 4; i++) {
            if (!abilities[i]) continue;
            
            const ability = getAbilityById(abilities[i]);
            if (!ability || ability.type !== 'passive') continue;
            if (ability.trigger !== 'in_combat') continue;
            
            const effect = ability.effect;
            if (!effect) continue;
            
            switch (effect.type) {
                case 'stat_bonus':
                    // Battle Regen: +50% HP regen in combat
                    if (effect.stat === 'hpRegen') {
                        const bonusRegen = stats.hpRegen * effect.percentBonus * delta;
                        resources.hp = Math.min(stats.maxHp, resources.hp + bonusRegen);
                    }
                    break;
            }
        }
    }
    
    /**
     * Trigger on_ability passives (when using any ability)
     */
    triggerOnAbilityPassives(abilityUsed, slotIndex) {
        const abilities = gameState.player.abilities;
        
        for (let i = 2; i <= 4; i++) {
            if (!abilities[i]) continue;
            
            const ability = getAbilityById(abilities[i]);
            if (!ability || ability.type !== 'passive') continue;
            if (ability.trigger !== 'on_ability') continue;
            
            const effect = ability.effect;
            if (!effect) continue;
            
            switch (effect.type) {
                case 'cooldown_reset':
                    // Quickening: 10% chance reset cooldown
                    if (Math.random() < effect.chance) {
                        gameState.player.cooldowns[slotIndex] = 0;
                    }
                    break;
            }
        }
    }
    
    /**
     * Execute a passive ability effect
     */
    executePassiveEffect(ability, context) {
        const effect = ability.effect;
        if (!effect) return;
        
        const stats = gameState.playerStats;
        const resources = gameState.resources;
        
        switch (effect.type) {
            case 'resource_gain':
                // Gain resource on kill
                if (effect.resource === 'energy') {
                    const gain = stats.maxEnergy * effect.percentMax;
                    resources.energy = Math.min(stats.maxEnergy, resources.energy + gain);
                } else if (effect.resource === 'hp') {
                    const gain = stats.maxHp * effect.percentMax;
                    resources.hp = Math.min(stats.maxHp, resources.hp + gain);
                } else if (effect.resource === 'mana') {
                    const gain = stats.maxMana * effect.percentMax;
                    resources.mana = Math.min(stats.maxMana, resources.mana + gain);
                }
                break;
            
            case 'explode':
                // Detonation - enemies explode on death
                if (context && context.position) {
                    const enemies = gameState.dungeon.enemies;
                    const range = (effect.range || 80) / C.WORLD_SCALE;
                    const damage = context.maxHp * (effect.damagePercent || 0.25);
                    
                    for (const enemy of enemies) {
                        if (enemy.isDead || enemy.hp <= 0 || enemy === context) continue;
                        
                        const dist = F.distance(
                            context.position.x, context.position.y,
                            enemy.position.x, enemy.position.y
                        );
                        
                        if (dist <= range) {
                            enemy.hp -= damage;
                            
                            const screenPos = renderer.camera.worldToScreen(enemy.position.x, enemy.position.y);
                            createDamageNumber(Math.floor(damage), screenPos.x, screenPos.y - 30, false, 'enemy');
                            
                            if (enemy.hp <= 0) {
                                this.onEnemyKill(enemy);
                            }
                        }
                    }
                }
                break;
            
            case 'buff_stack':
                // Stacking buff on kill
                this.applyStackingBuff(effect);
                break;
        }
    }
    
    /**
     * Apply a stacking buff
     */
    applyStackingBuff(effect) {
        if (!gameState.player.buffs) {
            gameState.player.buffs = {};
        }
        
        const buffKey = effect.stat;
        const buff = gameState.player.buffs[buffKey] || { stacks: 0, timer: 0 };
        
        // Add stack (up to max)
        buff.stacks = Math.min((effect.maxStacks || 5), buff.stacks + 1);
        buff.timer = effect.duration || 4;
        buff.percentPerStack = effect.percentPerStack || 0;
        buff.flatPerStack = effect.flatPerStack || 0;
        
        gameState.player.buffs[buffKey] = buff;
    }
    
    /**
     * Update stacking buffs (should be called each frame)
     */
    updateBuffs(delta) {
        if (!gameState.player.buffs) return;
        
        for (const key in gameState.player.buffs) {
            const buff = gameState.player.buffs[key];
            buff.timer -= delta;
            
            if (buff.timer <= 0) {
                buff.stacks = Math.max(0, buff.stacks - 1);
                if (buff.stacks > 0) {
                    buff.timer = buff.duration || 4;
                }
            }
        }
    }
    
    /**
     * Get total buff value for a stat
     */
    getBuffValue(stat) {
        if (!gameState.player.buffs || !gameState.player.buffs[stat]) {
            return { percent: 0, flat: 0 };
        }
        
        const buff = gameState.player.buffs[stat];
        return {
            percent: buff.stacks * (buff.percentPerStack || 0),
            flat: buff.stacks * (buff.flatPerStack || 0)
        };
    }
    
    /**
     * Set movement target (for village right-click)
     */
    setMoveTarget(worldX, worldY) {
        if (gameState.scene !== 'village') return;
        
        gameState.player.targetPosition = { x: worldX, y: worldY };
    }
    
    /**
     * Update sprite position
     */
    updateSpritePosition() {
        if (!this.sprite) return;
        
        const player = gameState.player;
        const target = player.targetPosition || (player.target ? player.target.position : null);
        
        updatePlayerSprite(
            this.sprite,
            player.position.x,
            player.position.y,
            target ? target.x : null,
            target ? target.y : null
        );
    }
    
    /**
     * Get current world position
     */
    getPosition() {
        return { ...gameState.player.position };
    }
    
    /**
     * Clean up
     */
    destroy() {
        if (this.sprite) {
            renderer.removeFromLayer('entities', this.sprite);
            this.sprite.destroy();
            this.sprite = null;
        }
    }
}

// === SINGLETON ===
export const player = new Player();

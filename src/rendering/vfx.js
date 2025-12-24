// ============================================
// HAEVENWOOD - VFX SYSTEM
// Visual effects: particles, screen shake, trails
// ============================================

import * as C from '../config/constants.js';
import { renderer } from './renderer.js';
import { worldToScreen } from './isometric.js';

// === PARTICLE SYSTEM ===

class Particle {
    constructor(x, y, options = {}) {
        this.x = x;
        this.y = y;
        this.vx = options.vx || (Math.random() - 0.5) * 4;
        this.vy = options.vy || -Math.random() * 3 - 1;
        this.gravity = options.gravity ?? 0.1;
        this.life = options.life || 1;
        this.maxLife = this.life;
        this.size = options.size || 4;
        this.color = options.color || 0xffffff;
        this.alpha = options.alpha || 1;
        this.fadeOut = options.fadeOut ?? true;
        this.shrink = options.shrink ?? true;
        
        // Create graphics
        this.graphics = new PIXI.Graphics();
        this.draw();
    }
    
    draw() {
        this.graphics.clear();
        const currentAlpha = this.fadeOut ? this.alpha * (this.life / this.maxLife) : this.alpha;
        const currentSize = this.shrink ? this.size * (this.life / this.maxLife) : this.size;
        
        this.graphics.beginFill(this.color, currentAlpha);
        this.graphics.drawCircle(0, 0, currentSize);
        this.graphics.endFill();
    }
    
    update(delta) {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.life -= delta;
        
        this.graphics.x = this.x;
        this.graphics.y = this.y;
        this.draw();
        
        return this.life > 0;
    }
    
    destroy() {
        if (this.graphics.parent) {
            this.graphics.parent.removeChild(this.graphics);
        }
        this.graphics.destroy();
    }
}

// === VFX MANAGER ===

export class VFXManager {
    constructor() {
        this.particles = [];
        this.trailEmitters = new Map(); // entityId -> emitter config
        
        // Screen shake
        this.shakeAmount = 0;
        this.shakeDuration = 0;
        this.shakeDecay = 0.9;
        
        // Particle container
        this.container = null;
    }
    
    /**
     * Initialize VFX system
     */
    init() {
        // Create dedicated particle container
        this.container = new PIXI.Container();
        renderer.addToLayer('effects', this.container);
        
        console.log('VFX system initialized');
    }
    
    /**
     * Update all VFX
     */
    update(delta) {
        // Update particles
        this.particles = this.particles.filter(particle => {
            const alive = particle.update(delta);
            if (!alive) {
                particle.destroy();
            }
            return alive;
        });
        
        // Update trail emitters
        for (const [entityId, emitter] of this.trailEmitters) {
            if (emitter.entity && !emitter.entity.destroyed) {
                this.emitTrailParticle(emitter);
            } else {
                this.trailEmitters.delete(entityId);
            }
        }
        
        // Update screen shake
        this.updateScreenShake(delta);
    }
    
    // === DEATH PARTICLES ===
    
    /**
     * Create death explosion particles
     */
    createDeathParticles(worldX, worldY, options = {}) {
        const screen = worldToScreen(worldX, worldY);
        const count = options.count || 15;
        const color = options.color || 0xff4444;
        const isEnraged = options.isEnraged || false;
        const isBoss = options.isBoss || false;
        
        // Adjust for special enemies
        let particleCount = count;
        let baseSize = 4;
        
        if (isEnraged) {
            particleCount = 25;
            baseSize = 6;
        }
        if (isBoss) {
            particleCount = 40;
            baseSize = 8;
        }
        
        // Create explosion particles
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.5;
            const speed = 2 + Math.random() * 4;
            
            const particle = new Particle(screen.x, screen.y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 2,
                gravity: 0.15,
                life: 0.5 + Math.random() * 0.5,
                size: baseSize + Math.random() * 3,
                color: isEnraged ? 0xffd700 : (isBoss ? 0xff0000 : color),
                alpha: 0.9
            });
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
        
        // Add secondary particles for special enemies
        if (isEnraged || isBoss) {
            const secondaryColor = isEnraged ? 0xffaa00 : 0xff6600;
            for (let i = 0; i < particleCount / 2; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 1 + Math.random() * 2;
                
                const particle = new Particle(screen.x, screen.y, {
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 1,
                    gravity: 0.05,
                    life: 0.8 + Math.random() * 0.4,
                    size: 2 + Math.random() * 2,
                    color: secondaryColor,
                    alpha: 0.7
                });
                
                this.container.addChild(particle.graphics);
                this.particles.push(particle);
            }
        }
        
        // Emit sound event
        this.emitSoundEvent('enemy_death', { isEnraged, isBoss });
    }
    
    // === DAMAGE PARTICLES ===
    
    /**
     * Create hit particles (blood splatter / spark)
     */
    createHitParticles(worldX, worldY, options = {}) {
        const screen = worldToScreen(worldX, worldY);
        const count = options.count || 5;
        const color = options.color || 0xff4444;
        const isCrit = options.isCrit || false;
        
        const particleCount = isCrit ? count * 2 : count;
        
        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 2;
            
            const particle = new Particle(screen.x, screen.y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1,
                gravity: 0.08,
                life: 0.3 + Math.random() * 0.2,
                size: isCrit ? 4 : 2,
                color: isCrit ? 0xffaa00 : color,
                alpha: 0.8
            });
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
        
        // Small screen shake on crit
        if (isCrit) {
            this.addScreenShake(3, 0.1);
        }
    }
    
    // === ABILITY PARTICLES ===
    
    /**
     * Create ability effect particles
     */
    createAbilityParticles(worldX, worldY, abilityType, element = 'physical') {
        const screen = worldToScreen(worldX, worldY);
        
        // Get color based on element
        const color = this.getElementColor(element);
        
        switch (abilityType) {
            case 'aoe_self':
            case 'aoe_cone':
                this.createRingParticles(screen.x, screen.y, color, 30);
                break;
                
            case 'aoe_ground':
                this.createExplosionParticles(screen.x, screen.y, color, 20);
                break;
                
            case 'chain':
                this.createSparkParticles(screen.x, screen.y, 0xffd700, 10);
                break;
                
            case 'line':
                this.createTrailParticles(screen.x, screen.y, color, 8);
                break;
                
            case 'buff':
                this.createRisingParticles(screen.x, screen.y, 0x88ff88, 10);
                break;
                
            default:
                this.createBurstParticles(screen.x, screen.y, color, 8);
        }
        
        // Emit sound event
        this.emitSoundEvent('ability_use', { type: abilityType, element });
    }
    
    /**
     * Ring particles (for AOE)
     */
    createRingParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const radius = 30 + Math.random() * 20;
            
            const particle = new Particle(
                x + Math.cos(angle) * radius,
                y + Math.sin(angle) * radius * 0.5, // Flatten for isometric
                {
                    vx: Math.cos(angle) * 2,
                    vy: Math.sin(angle) * 0.5 - 1,
                    gravity: 0.05,
                    life: 0.4,
                    size: 3,
                    color: color,
                    alpha: 0.8
                }
            );
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
    }
    
    /**
     * Explosion particles
     */
    createExplosionParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 4;
            
            const particle = new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 2,
                gravity: 0.2,
                life: 0.5 + Math.random() * 0.3,
                size: 4 + Math.random() * 3,
                color: color,
                alpha: 0.9
            });
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
        
        this.addScreenShake(4, 0.15);
    }
    
    /**
     * Spark particles (for chain lightning)
     */
    createSparkParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const particle = new Particle(x, y, {
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6 - 2,
                gravity: 0,
                life: 0.2 + Math.random() * 0.2,
                size: 2,
                color: color,
                alpha: 1,
                shrink: false
            });
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
    }
    
    /**
     * Trail particles (for line attacks)
     */
    createTrailParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const offset = i * 15;
            
            const particle = new Particle(x + offset, y, {
                vx: 0,
                vy: -0.5,
                gravity: 0,
                life: 0.3 + (i * 0.05),
                size: 3,
                color: color,
                alpha: 0.6
            });
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
    }
    
    /**
     * Rising particles (for buffs)
     */
    createRisingParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const particle = new Particle(
                x + (Math.random() - 0.5) * 30,
                y + Math.random() * 20,
                {
                    vx: (Math.random() - 0.5) * 0.5,
                    vy: -2 - Math.random(),
                    gravity: -0.02, // Float up
                    life: 0.8 + Math.random() * 0.4,
                    size: 3,
                    color: color,
                    alpha: 0.7
                }
            );
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
    }
    
    /**
     * Burst particles (generic)
     */
    createBurstParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 2;
            
            const particle = new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1,
                gravity: 0.1,
                life: 0.3 + Math.random() * 0.2,
                size: 3,
                color: color,
                alpha: 0.8
            });
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
    }
    
    // === TRAIL SYSTEM ===
    
    /**
     * Add trail emitter to entity
     */
    addTrailEmitter(entityId, entity, options = {}) {
        this.trailEmitters.set(entityId, {
            entity: entity,
            color: options.color || 0xffd700,
            rate: options.rate || 0.05, // Seconds between particles
            lastEmit: 0,
            size: options.size || 3
        });
    }
    
    /**
     * Remove trail emitter
     */
    removeTrailEmitter(entityId) {
        this.trailEmitters.delete(entityId);
    }
    
    /**
     * Emit trail particle
     */
    emitTrailParticle(emitter) {
        const now = performance.now() / 1000;
        
        if (now - emitter.lastEmit < emitter.rate) return;
        emitter.lastEmit = now;
        
        const entity = emitter.entity;
        if (!entity || !entity.x) return;
        
        const particle = new Particle(entity.x, entity.y + 10, {
            vx: (Math.random() - 0.5) * 0.5,
            vy: 0.3,
            gravity: 0,
            life: 0.5,
            size: emitter.size,
            color: emitter.color,
            alpha: 0.6
        });
        
        this.container.addChild(particle.graphics);
        this.particles.push(particle);
    }
    
    // === SCREEN SHAKE ===
    
    /**
     * Add screen shake
     */
    addScreenShake(amount, duration) {
        this.shakeAmount = Math.max(this.shakeAmount, amount);
        this.shakeDuration = Math.max(this.shakeDuration, duration);
    }
    
    /**
     * Update screen shake
     */
    updateScreenShake(delta) {
        if (this.shakeDuration <= 0) {
            this.shakeAmount = 0;
            return;
        }
        
        this.shakeDuration -= delta;
        this.shakeAmount *= this.shakeDecay;
        
        // Apply shake to game container
        const offsetX = (Math.random() - 0.5) * this.shakeAmount * 2;
        const offsetY = (Math.random() - 0.5) * this.shakeAmount * 2;
        
        if (renderer.gameContainer) {
            renderer.gameContainer.x += offsetX;
            renderer.gameContainer.y += offsetY;
        }
    }
    
    /**
     * Big hit screen shake (for boss attacks, etc)
     */
    bigHitShake() {
        this.addScreenShake(8, 0.3);
        this.emitSoundEvent('big_hit');
    }
    
    // === LEVEL UP EFFECT ===
    
    /**
     * Create level up celebration particles
     */
    createLevelUpEffect(worldX, worldY) {
        const screen = worldToScreen(worldX, worldY);
        
        // Golden rising particles
        for (let i = 0; i < 30; i++) {
            const angle = (Math.PI * 2 * i) / 30;
            const radius = 20 + Math.random() * 10;
            
            const particle = new Particle(
                screen.x + Math.cos(angle) * radius,
                screen.y + Math.sin(angle) * radius * 0.5,
                {
                    vx: Math.cos(angle) * 0.5,
                    vy: -2 - Math.random() * 2,
                    gravity: -0.01,
                    life: 1 + Math.random() * 0.5,
                    size: 4,
                    color: 0xffd700,
                    alpha: 0.9
                }
            );
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
        
        // White sparkles
        for (let i = 0; i < 15; i++) {
            const particle = new Particle(
                screen.x + (Math.random() - 0.5) * 40,
                screen.y + (Math.random() - 0.5) * 20,
                {
                    vx: (Math.random() - 0.5) * 2,
                    vy: -1 - Math.random(),
                    gravity: 0,
                    life: 0.6 + Math.random() * 0.3,
                    size: 2,
                    color: 0xffffff,
                    alpha: 1
                }
            );
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
        
        this.emitSoundEvent('level_up');
    }
    
    // === HEALING EFFECT ===
    
    /**
     * Create healing particles
     */
    createHealEffect(worldX, worldY, amount) {
        const screen = worldToScreen(worldX, worldY);
        
        for (let i = 0; i < 10; i++) {
            const particle = new Particle(
                screen.x + (Math.random() - 0.5) * 30,
                screen.y + Math.random() * 20,
                {
                    vx: 0,
                    vy: -1.5 - Math.random(),
                    gravity: -0.02,
                    life: 0.6 + Math.random() * 0.3,
                    size: 3,
                    color: 0x44ff44,
                    alpha: 0.8
                }
            );
            
            this.container.addChild(particle.graphics);
            this.particles.push(particle);
        }
    }
    
    // === UTILITY ===
    
    /**
     * Get color for element type
     */
    getElementColor(element) {
        const colors = {
            physical: 0x888888,
            fire: 0xff4500,
            cold: 0x00bfff,
            lightning: 0xffd700,
            chaos: 0x9400d3
        };
        return colors[element] || colors.physical;
    }
    
    /**
     * Emit sound event (for future audio system)
     */
    emitSoundEvent(soundType, data = {}) {
        window.dispatchEvent(new CustomEvent('soundEvent', {
            detail: { type: soundType, ...data }
        }));
    }
    
    /**
     * Clear all particles
     */
    clearAll() {
        for (const particle of this.particles) {
            particle.destroy();
        }
        this.particles = [];
        this.trailEmitters.clear();
    }
    
    /**
     * Destroy VFX system
     */
    destroy() {
        this.clearAll();
        if (this.container) {
            this.container.destroy();
        }
    }
}

// === SINGLETON ===
export const vfxManager = new VFXManager();

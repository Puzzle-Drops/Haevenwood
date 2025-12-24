// ============================================
// HAEVENWOOD - SPRITES
// Entity rendering and visual representations
// ============================================

import * as C from '../config/constants.js';
import { worldToScreen, getSortDepth, drawIsoTile, drawIsoCircle } from './isometric.js';

// === PLAYER SPRITE ===

export function createPlayerSprite() {
    const container = new PIXI.Container();
    
    // Shadow
    const shadow = new PIXI.Graphics();
    shadow.beginFill(0x000000, 0.3);
    shadow.drawEllipse(0, 10, 20, 10);
    shadow.endFill();
    container.addChild(shadow);
    
    // Body (isometric diamond shape)
    const body = new PIXI.Graphics();
    body.beginFill(C.COLORS.player);
    body.lineStyle(2, C.COLORS.playerOutline);
    body.moveTo(0, -30);    // Top
    body.lineTo(15, -10);   // Right
    body.lineTo(0, 10);     // Bottom
    body.lineTo(-15, -10);  // Left
    body.closePath();
    body.endFill();
    container.addChild(body);
    
    // Direction indicator
    const indicator = new PIXI.Graphics();
    indicator.beginFill(0xffffff);
    indicator.drawCircle(0, -25, 4);
    indicator.endFill();
    container.addChild(indicator);
    
    // Store reference for updates
    container.bodyGraphics = body;
    container.indicator = indicator;
    
    return container;
}

/**
 * Update player sprite position and direction
 * Converts world position to screen position
 */
export function updatePlayerSprite(sprite, worldX, worldY, targetWorldX, targetWorldY) {
    // Convert world position to screen position
    const screen = worldToScreen(worldX, worldY);
    sprite.x = screen.x;
    sprite.y = screen.y;
    sprite.sortDepth = getSortDepth(worldX, worldY);
    
    // Update direction indicator if moving
    if (targetWorldX !== null && targetWorldY !== null) {
        const dx = targetWorldX - worldX;
        const dy = targetWorldY - worldY;
        const len = Math.sqrt(dx * dx + dy * dy);
        
        if (len > 0.1) {
            // Get direction in screen space
            const targetScreen = worldToScreen(worldX + dx / len, worldY + dy / len);
            const dirX = targetScreen.x - screen.x;
            const dirY = targetScreen.y - screen.y;
            const dirLen = Math.sqrt(dirX * dirX + dirY * dirY);
            
            if (dirLen > 0) {
                sprite.indicator.x = (dirX / dirLen) * 15;
                sprite.indicator.y = (dirY / dirLen) * 15 - 25;
            }
        }
    }
}

// === ENEMY SPRITE ===

export function createEnemySprite(enemyType = 'wolf', isEnraged = false, isBoss = false) {
    const container = new PIXI.Container();
    
    // Size scaling
    const scale = isBoss ? 1.8 : (isEnraged ? 1.2 : 1);
    
    // Enraged ground effect (pulsing ring)
    if (isEnraged) {
        const groundGlow = new PIXI.Graphics();
        groundGlow.beginFill(C.COLORS.enraged, 0.2);
        groundGlow.drawEllipse(0, 15, 40 * scale, 20 * scale);
        groundGlow.endFill();
        container.addChild(groundGlow);
        container.groundGlow = groundGlow;
    }
    
    // Boss aura
    if (isBoss) {
        const aura = new PIXI.Graphics();
        aura.lineStyle(3, C.COLORS.boss, 0.5);
        aura.drawEllipse(0, 0, 50, 40);
        aura.lineStyle(2, 0xff6600, 0.3);
        aura.drawEllipse(0, 0, 60, 50);
        container.addChild(aura);
        container.bossAura = aura;
    }
    
    // Shadow
    const shadow = new PIXI.Graphics();
    shadow.beginFill(0x000000, 0.4);
    shadow.drawEllipse(0, 10 * scale, 18 * scale, 9 * scale);
    shadow.endFill();
    container.addChild(shadow);
    
    // Body color based on state
    let bodyColor = C.COLORS.enemy;
    let outlineColor = 0x333333;
    if (isEnraged) {
        bodyColor = C.COLORS.enraged;
        outlineColor = 0x996600;
    }
    if (isBoss) {
        bodyColor = C.COLORS.boss;
        outlineColor = 0x660000;
    }
    
    // Body (oval for wolf)
    const body = new PIXI.Graphics();
    body.beginFill(bodyColor);
    body.lineStyle(2, outlineColor);
    body.drawEllipse(0, -10 * scale, 18 * scale, 12 * scale);
    body.endFill();
    
    // Ears (for wolf)
    if (enemyType === 'wolf') {
        body.beginFill(bodyColor);
        body.lineStyle(1, outlineColor);
        body.moveTo(-12 * scale, -18 * scale);
        body.lineTo(-8 * scale, -30 * scale);
        body.lineTo(-4 * scale, -18 * scale);
        body.closePath();
        body.endFill();
        
        body.beginFill(bodyColor);
        body.moveTo(12 * scale, -18 * scale);
        body.lineTo(8 * scale, -30 * scale);
        body.lineTo(4 * scale, -18 * scale);
        body.closePath();
        body.endFill();
    }
    
    container.addChild(body);
    
    // Eyes
    const eyes = new PIXI.Graphics();
    const eyeColor = isEnraged ? 0xff0000 : (isBoss ? 0xff3300 : 0xcc0000);
    eyes.beginFill(eyeColor);
    eyes.drawCircle(-6 * scale, -12 * scale, 3 * scale);
    eyes.drawCircle(6 * scale, -12 * scale, 3 * scale);
    eyes.endFill();
    
    // Eye glow for enraged/boss
    if (isEnraged || isBoss) {
        eyes.beginFill(0xffff00, 0.5);
        eyes.drawCircle(-6 * scale, -12 * scale, 5 * scale);
        eyes.drawCircle(6 * scale, -12 * scale, 5 * scale);
        eyes.endFill();
    }
    
    container.addChild(eyes);
    
    // Boss crown
    if (isBoss) {
        const crown = new PIXI.Graphics();
        crown.beginFill(0xffd700);
        crown.lineStyle(1, 0xb8860b);
        // Crown base
        crown.drawRect(-10 * scale, -38 * scale, 20 * scale, 8 * scale);
        // Crown points
        crown.moveTo(-10 * scale, -38 * scale);
        crown.lineTo(-8 * scale, -48 * scale);
        crown.lineTo(-4 * scale, -38 * scale);
        crown.lineTo(0, -50 * scale);
        crown.lineTo(4 * scale, -38 * scale);
        crown.lineTo(8 * scale, -48 * scale);
        crown.lineTo(10 * scale, -38 * scale);
        crown.closePath();
        crown.endFill();
        // Gems
        crown.beginFill(0xff0000);
        crown.drawCircle(0, -44 * scale, 3);
        crown.endFill();
        container.addChild(crown);
    }
    
    // Enraged glow effect
    if (isEnraged && !isBoss) {
        const glow = new PIXI.Graphics();
        glow.beginFill(C.COLORS.enraged, 0.25);
        glow.drawEllipse(0, -5, 40, 30);
        glow.endFill();
        container.addChildAt(glow, 1);
        container.glowEffect = glow;
    }
    
    // HP bar background
    const hpBarBg = new PIXI.Graphics();
    const barWidth = isBoss ? 60 : 30 * scale;
    const barY = isBoss ? -55 * scale : -35 * scale;
    hpBarBg.beginFill(0x000000, 0.8);
    hpBarBg.lineStyle(1, 0x444444);
    hpBarBg.drawRect(-barWidth / 2, barY, barWidth, 6);
    hpBarBg.endFill();
    container.addChild(hpBarBg);
    
    // HP bar fill
    const hpBar = new PIXI.Graphics();
    container.addChild(hpBar);
    container.hpBar = hpBar;
    container.hpBarWidth = barWidth;
    container.hpBarY = barY;
    
    // Store references
    container.bodyGraphics = body;
    container.isEnraged = isEnraged;
    container.isBoss = isBoss;
    container.scale_ = scale;
    container.pulseTime = Math.random() * Math.PI * 2; // Randomize start phase
    
    // Initial HP bar
    updateEnemyHpBar(container, 1);
    
    return container;
}

/**
 * Update enemy sprite position
 * Converts world position to screen position
 */
export function updateEnemySprite(sprite, worldX, worldY, delta = 0) {
    const screen = worldToScreen(worldX, worldY);
    sprite.x = screen.x;
    sprite.y = screen.y;
    sprite.sortDepth = getSortDepth(worldX, worldY);
    
    // Pulse effect for enraged
    if (sprite.isEnraged) {
        sprite.pulseTime += delta * C.RENDER.enragedPulseSpeed * Math.PI * 2;
        
        if (sprite.glowEffect) {
            const pulse = 0.2 + Math.sin(sprite.pulseTime) * 0.15;
            sprite.glowEffect.alpha = pulse;
        }
        
        if (sprite.groundGlow) {
            const groundPulse = 0.15 + Math.sin(sprite.pulseTime * 1.5) * 0.1;
            sprite.groundGlow.alpha = groundPulse;
        }
    }
    
    // Boss aura rotation
    if (sprite.isBoss && sprite.bossAura) {
        sprite.pulseTime += delta * 0.5;
        sprite.bossAura.rotation = sprite.pulseTime * 0.2;
        sprite.bossAura.alpha = 0.3 + Math.sin(sprite.pulseTime * 2) * 0.1;
    }
}

/**
 * Update enemy HP bar
 */
export function updateEnemyHpBar(sprite, hpPercent) {
    const bar = sprite.hpBar;
    const width = sprite.hpBarWidth;
    const y = sprite.hpBarY;
    
    bar.clear();
    
    // Choose color based on HP and enemy type
    let color;
    if (sprite.isBoss) {
        color = 0xff3300; // Boss always orange-red
    } else if (sprite.isEnraged) {
        color = 0xffd700; // Enraged always gold
    } else {
        color = hpPercent > 0.6 ? 0x00ff00 : (hpPercent > 0.3 ? 0xffff00 : 0xff0000);
    }
    
    bar.beginFill(color);
    bar.drawRect(-width / 2, y, width * Math.max(0, hpPercent), 5);
    bar.endFill();
}

// === VILLAGE SPRITES ===

export function createFountainSprite() {
    const container = new PIXI.Container();
    
    // Base
    const base = new PIXI.Graphics();
    base.beginFill(C.COLORS.fountain);
    base.drawEllipse(0, 20, 50, 25);
    base.endFill();
    container.addChild(base);
    
    // Pool
    const pool = new PIXI.Graphics();
    pool.beginFill(C.COLORS.fountainWater, 0.8);
    pool.drawEllipse(0, 10, 40, 20);
    pool.endFill();
    container.addChild(pool);
    
    // Center pillar
    const pillar = new PIXI.Graphics();
    pillar.beginFill(C.COLORS.fountain);
    pillar.drawRect(-8, -40, 16, 50);
    pillar.endFill();
    container.addChild(pillar);
    
    // Top
    const top = new PIXI.Graphics();
    top.beginFill(C.COLORS.fountain);
    top.drawEllipse(0, -40, 15, 8);
    top.endFill();
    container.addChild(top);
    
    // Water spout (animated separately)
    const spout = new PIXI.Graphics();
    spout.beginFill(C.COLORS.fountainWater, 0.6);
    spout.drawEllipse(0, -50, 8, 4);
    spout.endFill();
    container.addChild(spout);
    container.spout = spout;
    
    container.sortDepth = getSortDepth(0, 0) - 100; // Behind player
    
    return container;
}

export function createVendorSprite() {
    const container = new PIXI.Container();
    
    // Stall base
    const stall = new PIXI.Graphics();
    stall.beginFill(C.COLORS.vendor);
    stall.drawRect(-30, -10, 60, 40);
    stall.endFill();
    container.addChild(stall);
    
    // Awning
    const awning = new PIXI.Graphics();
    awning.beginFill(0xcc3300);
    awning.moveTo(-35, -10);
    awning.lineTo(35, -10);
    awning.lineTo(30, -30);
    awning.lineTo(-30, -30);
    awning.closePath();
    awning.endFill();
    container.addChild(awning);
    
    // Vendor icon
    const icon = new PIXI.Text('🏪', { fontSize: 24 });
    icon.anchor.set(0.5);
    icon.y = 5;
    container.addChild(icon);
    
    return container;
}

export function createPortalSprite(portalIndex = 1) {
    const container = new PIXI.Container();
    
    // Calculate tier range for this portal
    const tierStart = (portalIndex - 1) * 10 + 1;
    const tierEnd = portalIndex * 10;
    const tierLabel = `${tierStart}-${tierEnd}`;
    
    // Base ring - slightly larger for grouped portals
    const ring = new PIXI.Graphics();
    ring.lineStyle(4, C.COLORS.portal);
    ring.drawEllipse(0, 10, 35, 18);
    container.addChild(ring);
    
    // Portal effect
    const portal = new PIXI.Graphics();
    portal.beginFill(C.COLORS.portalGlow, 0.5);
    portal.drawEllipse(0, 0, 30, 40);
    portal.endFill();
    container.addChild(portal);
    container.portalEffect = portal;
    
    // Portal number label (top)
    const portalNumLabel = new PIXI.Text(`Portal ${portalIndex}`, {
        fontSize: 12,
        fill: 0xaaaaaa,
        stroke: 0x000000,
        strokeThickness: 2
    });
    portalNumLabel.anchor.set(0.5);
    portalNumLabel.y = -55;
    container.addChild(portalNumLabel);
    
    // Tier range label (below portal number)
    const label = new PIXI.Text(`T${tierLabel}`, {
        fontSize: 16,
        fill: 0xffffff,
        stroke: 0x000000,
        strokeThickness: 3
    });
    label.anchor.set(0.5);
    label.y = -40;
    container.addChild(label);
    
    container.portalIndex = portalIndex;
    container.tierStart = tierStart;
    container.tierEnd = tierEnd;
    container.pulseTime = 0;
    
    return container;
}

/**
 * Update portal pulse animation
 */
export function updatePortalSprite(sprite, delta) {
    sprite.pulseTime += delta * 2;
    const pulse = 0.4 + Math.sin(sprite.pulseTime) * 0.2;
    sprite.portalEffect.alpha = pulse;
}

// === DUNGEON TILES ===

export function createFloorTile(worldX, worldY, isAlternate = false) {
    const graphics = new PIXI.Graphics();
    const screen = worldToScreen(worldX, worldY);
    
    const color = isAlternate ? C.COLORS.floorAlt : C.COLORS.floor;
    
    // Draw the tile at screen position
    const halfW = C.TILE_WIDTH / 2;
    const halfH = C.TILE_HEIGHT / 2;
    
    graphics.beginFill(color);
    graphics.moveTo(screen.x, screen.y - halfH);
    graphics.lineTo(screen.x + halfW, screen.y);
    graphics.lineTo(screen.x, screen.y + halfH);
    graphics.lineTo(screen.x - halfW, screen.y);
    graphics.closePath();
    graphics.endFill();
    
    graphics.sortDepth = getSortDepth(worldX, worldY) - 1000; // Always behind entities
    
    return graphics;
}

export function createCorridorTile(worldX, worldY) {
    const graphics = new PIXI.Graphics();
    const screen = worldToScreen(worldX, worldY);
    
    const color = C.COLORS.corridor;
    
    const halfW = C.TILE_WIDTH / 2;
    const halfH = C.TILE_HEIGHT / 2;
    
    graphics.beginFill(color);
    graphics.moveTo(screen.x, screen.y - halfH);
    graphics.lineTo(screen.x + halfW, screen.y);
    graphics.lineTo(screen.x, screen.y + halfH);
    graphics.lineTo(screen.x - halfW, screen.y);
    graphics.closePath();
    graphics.endFill();
    
    // Subtle edge highlight
    graphics.lineStyle(1, 0x333333, 0.3);
    graphics.moveTo(screen.x, screen.y - halfH);
    graphics.lineTo(screen.x + halfW, screen.y);
    
    graphics.sortDepth = getSortDepth(worldX, worldY) - 1000;
    
    return graphics;
}

export function createWallTile(worldX, worldY) {
    const graphics = new PIXI.Graphics();
    const screen = worldToScreen(worldX, worldY);
    
    const halfW = C.TILE_WIDTH / 2;
    const halfH = C.TILE_HEIGHT / 2;
    const height = 30;
    
    // Top face
    graphics.beginFill(C.COLORS.wallTop);
    graphics.moveTo(screen.x, screen.y - halfH - height);
    graphics.lineTo(screen.x + halfW, screen.y - height);
    graphics.lineTo(screen.x, screen.y + halfH - height);
    graphics.lineTo(screen.x - halfW, screen.y - height);
    graphics.closePath();
    graphics.endFill();
    
    // Left face
    graphics.beginFill(C.COLORS.wall);
    graphics.moveTo(screen.x - halfW, screen.y - height);
    graphics.lineTo(screen.x, screen.y + halfH - height);
    graphics.lineTo(screen.x, screen.y + halfH);
    graphics.lineTo(screen.x - halfW, screen.y);
    graphics.closePath();
    graphics.endFill();
    
    // Right face
    graphics.beginFill(0x151515);
    graphics.moveTo(screen.x + halfW, screen.y - height);
    graphics.lineTo(screen.x, screen.y + halfH - height);
    graphics.lineTo(screen.x, screen.y + halfH);
    graphics.lineTo(screen.x + halfW, screen.y);
    graphics.closePath();
    graphics.endFill();
    
    graphics.sortDepth = getSortDepth(worldX, worldY);
    
    return graphics;
}

// === ABILITY EFFECTS ===

export function createAbilityEffect(ability, worldX, worldY) {
    const screen = worldToScreen(worldX, worldY);
    const container = document.getElementById('damage-numbers');
    if (!container) return;
    
    // Determine effect color based on ability type
    let color = '#ffffff';
    if (ability.weaponType === 'axe' || ability.weaponType === 'shield') {
        color = '#cc8844'; // Physical/brown
    } else if (ability.weaponType === 'bow' || ability.weaponType === 'quiver') {
        color = '#44cc44'; // Nature/green
    } else if (ability.weaponType === 'wand' || ability.weaponType === 'tome') {
        color = '#6644ff'; // Magic/purple
    }
    
    // Create effect element
    const elem = document.createElement('div');
    elem.className = 'ability-effect';
    elem.style.left = `${screen.x}px`;
    elem.style.top = `${screen.y}px`;
    elem.style.color = color;
    elem.style.textShadow = `0 0 10px ${color}`;
    
    // Icon based on ability type
    switch (ability.type) {
        case 'aoe_self':
        case 'aoe_cone':
            elem.innerHTML = '💫';
            break;
        case 'aoe_ground':
            elem.innerHTML = '💥';
            break;
        case 'chain':
            elem.innerHTML = '⚡';
            break;
        case 'line':
            elem.innerHTML = '➡️';
            break;
        case 'buff':
            elem.innerHTML = '✨';
            break;
        case 'summon':
            elem.innerHTML = '👻';
            break;
        default:
            elem.innerHTML = '✦';
    }
    
    container.appendChild(elem);
    
    // Remove after animation
    setTimeout(() => {
        if (elem.parentNode) {
            elem.remove();
        }
    }, 500);
}

export function createProjectileSprite(ability) {
    const sprite = new PIXI.Graphics();
    
    // Determine projectile appearance
    let color = C.COLORS.physical;
    let size = 8;
    
    if (ability.weaponType === 'bow' || ability.weaponType === 'quiver') {
        color = 0x8b4513; // Arrow brown
        // Arrow shape
        sprite.beginFill(color);
        sprite.moveTo(10, 0);
        sprite.lineTo(-5, -3);
        sprite.lineTo(-5, 3);
        sprite.closePath();
        sprite.endFill();
        // Fletching
        sprite.beginFill(0xffffff);
        sprite.moveTo(-5, 0);
        sprite.lineTo(-10, -4);
        sprite.lineTo(-8, 0);
        sprite.lineTo(-10, 4);
        sprite.closePath();
        sprite.endFill();
    } else if (ability.weaponType === 'wand' || ability.weaponType === 'tome') {
        color = C.COLORS.lightning; // Magic gold
        // Magic orb
        sprite.beginFill(color, 0.8);
        sprite.drawCircle(0, 0, size);
        sprite.endFill();
        sprite.beginFill(0xffffff, 0.5);
        sprite.drawCircle(-2, -2, size / 3);
        sprite.endFill();
    }
    
    return sprite;
}

export function createSummonSprite(summonType) {
    const container = new PIXI.Container();
    
    // Ghostly familiar
    const body = new PIXI.Graphics();
    body.beginFill(0x9966ff, 0.6);
    body.lineStyle(1, 0xcc99ff);
    body.drawEllipse(0, 0, 15, 20);
    body.endFill();
    
    // Eyes
    body.beginFill(0xffffff);
    body.drawCircle(-5, -5, 3);
    body.drawCircle(5, -5, 3);
    body.endFill();
    body.beginFill(0x000000);
    body.drawCircle(-5, -5, 1.5);
    body.drawCircle(5, -5, 1.5);
    body.endFill();
    
    container.addChild(body);
    container.body = body;
    container.time = 0;
    
    return container;
}

// === DAMAGE NUMBERS ===

export function createDamageNumber(damage, screenX, screenY, isCrit = false, type = 'enemy') {
    const container = document.getElementById('damage-numbers');
    if (!container) return;
    
    const elem = document.createElement('div');
    elem.className = `damage-number ${type}-damage${isCrit ? ' crit' : ''}`;
    elem.textContent = Math.floor(damage);
    elem.style.left = `${screenX}px`;
    elem.style.top = `${screenY}px`;
    
    container.appendChild(elem);
    
    // Remove after animation
    setTimeout(() => {
        if (elem.parentNode) {
            elem.remove();
        }
    }, C.RENDER.damageNumberDuration);
}

export function createXpNumber(xp, screenX, screenY) {
    const container = document.getElementById('damage-numbers');
    if (!container) return;
    
    const elem = document.createElement('div');
    elem.className = 'damage-number xp';
    elem.textContent = `+${xp} XP`;
    elem.style.left = `${screenX}px`;
    elem.style.top = `${screenY - 20}px`;
    
    container.appendChild(elem);
    
    setTimeout(() => {
        if (elem.parentNode) {
            elem.remove();
        }
    }, C.RENDER.damageNumberDuration);
}

export function createCurrencyNumber(silver, screenX, screenY) {
    const container = document.getElementById('damage-numbers');
    if (!container) return;
    
    const elem = document.createElement('div');
    elem.className = 'damage-number currency';
    elem.textContent = `+${silver}s`;
    elem.style.left = `${screenX + 20}px`;
    elem.style.top = `${screenY - 10}px`;
    
    container.appendChild(elem);
    
    setTimeout(() => {
        if (elem.parentNode) {
            elem.remove();
        }
    }, C.RENDER.damageNumberDuration);
}

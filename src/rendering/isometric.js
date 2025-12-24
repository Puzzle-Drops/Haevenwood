// ============================================
// HAEVENWOOD - ISOMETRIC SYSTEM
// Coordinate conversion and camera
// ============================================

import * as C from '../config/constants.js';
import { lerp } from '../config/formulas.js';

// === COORDINATE CONVERSION ===

/**
 * Convert world coordinates to screen coordinates
 * World coords are game logic units (small, ~0-1000)
 * Screen coords are pixel positions for rendering
 * 
 * Applies: 1) World scaling 2) Isometric projection
 */
export function worldToScreen(worldX, worldY) {
    // First scale world units to screen scale
    const scaledX = worldX * C.WORLD_SCALE;
    const scaledY = worldY * C.WORLD_SCALE;
    
    // Then apply isometric projection
    return {
        x: (scaledX - scaledY) * (C.TILE_WIDTH / 2) / C.WORLD_SCALE,
        y: (scaledX + scaledY) * (C.TILE_HEIGHT / 2) / C.WORLD_SCALE
    };
}

/**
 * Convert screen coordinates to world coordinates
 * Inverse of worldToScreen
 */
export function screenToWorld(screenX, screenY) {
    // Reverse isometric projection
    const isoX = screenX * C.WORLD_SCALE / (C.TILE_WIDTH / 2);
    const isoY = screenY * C.WORLD_SCALE / (C.TILE_HEIGHT / 2);
    
    // Reverse scale
    return {
        x: (isoX + isoY) / 2 / C.WORLD_SCALE,
        y: (isoY - isoX) / 2 / C.WORLD_SCALE
    };
}

/**
 * Convert screen coordinates (relative to canvas) to world coordinates
 * Accounts for camera offset
 */
export function screenToWorldWithCamera(screenX, screenY, camera) {
    // Convert from canvas coords to camera-relative screen coords
    const cameraRelativeX = screenX - C.GAME_WIDTH / 2 + camera.x;
    const cameraRelativeY = screenY - C.GAME_HEIGHT / 2 + camera.y;
    
    // Then convert to world
    return screenToWorld(cameraRelativeX, cameraRelativeY);
}

/**
 * Convert world coordinates to screen position (relative to camera view)
 */
export function worldToScreenWithCamera(worldX, worldY, camera) {
    const screen = worldToScreen(worldX, worldY);
    return {
        x: screen.x - camera.x + C.GAME_WIDTH / 2,
        y: screen.y - camera.y + C.GAME_HEIGHT / 2
    };
}

/**
 * Get sort depth for y-sorting (painter's algorithm)
 * Higher values are drawn on top (further down/right in isometric view)
 */
export function getSortDepth(worldX, worldY) {
    return (worldX + worldY) * C.WORLD_SCALE;
}

// === CAMERA ===

export class Camera {
    constructor() {
        // Camera position (in screen coordinates, centered on this point)
        this.x = 0;
        this.y = 0;
        
        // Target position for smooth following
        this.targetX = 0;
        this.targetY = 0;
        
        // Bounds (optional, for clamping) - in world coordinates
        this.bounds = null;
    }
    
    /**
     * Set camera to follow a world position
     */
    setTarget(worldX, worldY) {
        const screen = worldToScreen(worldX, worldY);
        this.targetX = screen.x;
        this.targetY = screen.y;
    }
    
    /**
     * Instantly move camera to target
     */
    snapToTarget() {
        this.x = this.targetX;
        this.y = this.targetY;
    }
    
    /**
     * Smoothly move camera toward target
     */
    update(delta) {
        const lerpSpeed = 1 - Math.pow(1 - C.RENDER.cameraLerpSpeed, delta * 60);
        
        this.x = lerp(this.x, this.targetX, lerpSpeed);
        this.y = lerp(this.y, this.targetY, lerpSpeed);
        
        // Clamp to bounds if set
        if (this.bounds) {
            this.clampToBounds();
        }
    }
    
    /**
     * Set camera bounds (in world coordinates)
     */
    setBounds(minX, minY, maxX, maxY) {
        this.bounds = { minX, minY, maxX, maxY };
    }
    
    /**
     * Clear camera bounds
     */
    clearBounds() {
        this.bounds = null;
    }
    
    /**
     * Clamp camera to bounds
     */
    clampToBounds() {
        if (!this.bounds) return;
        
        // Convert bounds to screen coordinates
        const minScreen = worldToScreen(this.bounds.minX, this.bounds.minY);
        const maxScreen = worldToScreen(this.bounds.maxX, this.bounds.maxY);
        
        // Account for screen size
        const halfWidth = C.GAME_WIDTH / 2;
        const halfHeight = C.GAME_HEIGHT / 2;
        
        // Calculate valid camera range
        const minCamX = minScreen.x;
        const maxCamX = maxScreen.x;
        const minCamY = minScreen.y;
        const maxCamY = maxScreen.y;
        
        // Clamp (allow some margin)
        if (maxCamX - minCamX > halfWidth * 2) {
            this.x = Math.max(minCamX + halfWidth, Math.min(maxCamX - halfWidth, this.x));
        }
        if (maxCamY - minCamY > halfHeight * 2) {
            this.y = Math.max(minCamY + halfHeight, Math.min(maxCamY - halfHeight, this.y));
        }
    }
    
    /**
     * Convert screen position (mouse click) to world position
     */
    screenToWorld(screenX, screenY) {
        return screenToWorldWithCamera(screenX, screenY, this);
    }
    
    /**
     * Convert world position to screen position
     */
    worldToScreen(worldX, worldY) {
        return worldToScreenWithCamera(worldX, worldY, this);
    }
    
    /**
     * Check if a world position is visible on screen
     */
    isVisible(worldX, worldY, margin = 100) {
        const screen = this.worldToScreen(worldX, worldY);
        return (
            screen.x >= -margin &&
            screen.x <= C.GAME_WIDTH + margin &&
            screen.y >= -margin &&
            screen.y <= C.GAME_HEIGHT + margin
        );
    }
}

// === ISOMETRIC DRAWING HELPERS ===

/**
 * Draw an isometric tile (flat diamond)
 * Position in screen coordinates
 */
export function drawIsoTile(graphics, screenX, screenY, color, alpha = 1, scale = 1) {
    const halfW = (C.TILE_WIDTH / 2) * scale;
    const halfH = (C.TILE_HEIGHT / 2) * scale;
    
    graphics.beginFill(color, alpha);
    graphics.moveTo(screenX, screenY - halfH);      // Top
    graphics.lineTo(screenX + halfW, screenY);       // Right
    graphics.lineTo(screenX, screenY + halfH);       // Bottom
    graphics.lineTo(screenX - halfW, screenY);       // Left
    graphics.closePath();
    graphics.endFill();
}

/**
 * Draw an isometric block (cube-like)
 * Position in screen coordinates
 */
export function drawIsoBlock(graphics, screenX, screenY, height, colorTop, colorLeft, colorRight, scale = 1) {
    const halfW = (C.TILE_WIDTH / 2) * scale;
    const halfH = (C.TILE_HEIGHT / 2) * scale;
    
    // Top face
    graphics.beginFill(colorTop);
    graphics.moveTo(screenX, screenY - halfH - height);
    graphics.lineTo(screenX + halfW, screenY - height);
    graphics.lineTo(screenX, screenY + halfH - height);
    graphics.lineTo(screenX - halfW, screenY - height);
    graphics.closePath();
    graphics.endFill();
    
    // Left face
    graphics.beginFill(colorLeft);
    graphics.moveTo(screenX - halfW, screenY - height);
    graphics.lineTo(screenX, screenY + halfH - height);
    graphics.lineTo(screenX, screenY + halfH);
    graphics.lineTo(screenX - halfW, screenY);
    graphics.closePath();
    graphics.endFill();
    
    // Right face
    graphics.beginFill(colorRight);
    graphics.moveTo(screenX + halfW, screenY - height);
    graphics.lineTo(screenX, screenY + halfH - height);
    graphics.lineTo(screenX, screenY + halfH);
    graphics.lineTo(screenX + halfW, screenY);
    graphics.closePath();
    graphics.endFill();
}

/**
 * Draw an isometric circle/ellipse (for entity shadows)
 * Position in screen coordinates
 */
export function drawIsoCircle(graphics, screenX, screenY, radius, color, alpha = 1) {
    graphics.beginFill(color, alpha);
    graphics.drawEllipse(screenX, screenY, radius, radius * 0.5);
    graphics.endFill();
}

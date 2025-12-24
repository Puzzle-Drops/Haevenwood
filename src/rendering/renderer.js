// ============================================
// HAEVENWOOD - RENDERER
// PixiJS 7.x setup and main rendering
// ============================================

import * as C from '../config/constants.js';
import { Camera } from './isometric.js';

// === RENDERER CLASS ===

export class Renderer {
    constructor() {
        this.app = null;
        this.camera = new Camera();
        
        // Layer containers (for z-ordering)
        this.layers = {
            background: null,
            floor: null,
            entities: null,
            effects: null,
            ui: null
        };
        
        // Reference to the game container
        this.gameContainer = null;
        
        // Scale factor for responsive sizing
        this.scale = 1;
    }
    
    /**
     * Initialize PixiJS application
     */
    async init() {
        const gameContainer = document.getElementById('game-container');
        
        // Create PixiJS 7.x application at fixed resolution
        // Do NOT use autoDensity or resolution scaling - we handle scaling via CSS
        this.app = new PIXI.Application({
            width: C.GAME_WIDTH,
            height: C.GAME_HEIGHT,
            backgroundColor: C.COLORS.background,
            resolution: 1,
            autoDensity: false,
            antialias: true,
            powerPreference: 'high-performance'
        });
        
        // Set canvas ID and force fixed size
        const canvas = this.app.view;
        canvas.id = 'game-canvas';
        canvas.style.width = C.GAME_WIDTH + 'px';
        canvas.style.height = C.GAME_HEIGHT + 'px';
        
        // Insert canvas as first child of game-container
        gameContainer.insertBefore(canvas, gameContainer.firstChild);
        
        // Create main game container (for camera movement)
        this.gameContainer = new PIXI.Container();
        this.app.stage.addChild(this.gameContainer);
        
        // Create layer containers
        this.layers.background = new PIXI.Container();
        this.layers.floor = new PIXI.Container();
        this.layers.entities = new PIXI.Container();
        this.layers.effects = new PIXI.Container();
        this.layers.ui = new PIXI.Container();
        
        // Add layers in order
        this.gameContainer.addChild(this.layers.background);
        this.gameContainer.addChild(this.layers.floor);
        this.gameContainer.addChild(this.layers.entities);
        this.gameContainer.addChild(this.layers.effects);
        
        // UI layer is added directly to stage (doesn't move with camera)
        this.app.stage.addChild(this.layers.ui);
        
        // Handle window resize - scale the entire game-container via CSS transform
        window.addEventListener('resize', () => this.onResize());
        this.onResize();
        
        console.log('Renderer initialized');
    }
    
    /**
     * Handle window resize - scale the entire #game-container div via CSS transform
     */
    onResize() {
        const gameContainer = document.getElementById('game-container');
        if (!gameContainer) return;
        
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;
        const windowRatio = windowWidth / windowHeight;
        
        let scale;
        
        if (windowRatio > C.ASPECT_RATIO) {
            // Window is wider than game - fit to height
            scale = windowHeight / C.GAME_HEIGHT;
        } else {
            // Window is taller than game - fit to width
            scale = windowWidth / C.GAME_WIDTH;
        }
        
        this.scale = scale;
        
        // Apply CSS transform to scale the entire game-container
        // This scales the canvas AND all HUD elements together
        gameContainer.style.transform = `scale(${scale})`;
    }
    
    /**
     * Update camera and apply to game container
     */
    updateCamera(delta) {
        this.camera.update(delta);
        
        // Move the game container opposite to camera position
        this.gameContainer.x = C.GAME_WIDTH / 2 - this.camera.x;
        this.gameContainer.y = C.GAME_HEIGHT / 2 - this.camera.y;
    }
    
    /**
     * Sort entities by depth for proper isometric rendering
     */
    sortEntities() {
        this.layers.entities.children.sort((a, b) => {
            const depthA = a.sortDepth || 0;
            const depthB = b.sortDepth || 0;
            return depthA - depthB;
        });
    }
    
    /**
     * Clear a specific layer
     */
    clearLayer(layerName) {
        if (this.layers[layerName]) {
            this.layers[layerName].removeChildren();
        }
    }
    
    /**
     * Clear all layers
     */
    clearAll() {
        Object.values(this.layers).forEach(layer => {
            if (layer) layer.removeChildren();
        });
    }
    
    /**
     * Get mouse position in world coordinates
     */
    getMouseWorldPosition(event) {
        const container = document.getElementById('game-container');
        const rect = container.getBoundingClientRect();
        
        // Account for the CSS scaling
        const screenX = (event.clientX - rect.left) / this.scale;
        const screenY = (event.clientY - rect.top) / this.scale;
        
        // Convert to world coordinates
        return this.camera.screenToWorld(screenX, screenY);
    }
    
    /**
     * Get mouse position in screen coordinates (scaled to game resolution)
     */
    getMouseScreenPosition(event) {
        const container = document.getElementById('game-container');
        const rect = container.getBoundingClientRect();
        
        return {
            x: (event.clientX - rect.left) / this.scale,
            y: (event.clientY - rect.top) / this.scale
        };
    }
    
    /**
     * Add a child to a layer
     */
    addToLayer(layerName, child) {
        if (this.layers[layerName]) {
            this.layers[layerName].addChild(child);
        }
    }
    
    /**
     * Remove a child from a layer
     */
    removeFromLayer(layerName, child) {
        if (this.layers[layerName] && child.parent === this.layers[layerName]) {
            this.layers[layerName].removeChild(child);
        }
    }
    
    /**
     * Create a graphics object for drawing
     */
    createGraphics() {
        return new PIXI.Graphics();
    }
    
    /**
     * Create a text object
     */
    createText(text, style = {}) {
        const defaultStyle = {
            fontFamily: 'Arial',
            fontSize: 14,
            fill: C.COLORS.text,
            stroke: 0x000000,
            strokeThickness: 2
        };
        
        return new PIXI.Text(text, { ...defaultStyle, ...style });
    }
    
    /**
     * Create a container
     */
    createContainer() {
        return new PIXI.Container();
    }
    
    /**
     * Start the render loop
     */
    startLoop(updateCallback) {
        this.app.ticker.add((delta) => {
            updateCallback(delta / 60);
        });
    }
    
    /**
     * Stop the render loop
     */
    stopLoop() {
        this.app.ticker.stop();
    }
    
    /**
     * Get the PixiJS application
     */
    getApp() {
        return this.app;
    }
    
    /**
     * Get the canvas element
     */
    getCanvas() {
        return this.app.view;
    }
}

// === SINGLETON INSTANCE ===
export const renderer = new Renderer();

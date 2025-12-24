// ============================================
// HAEVENWOOD - SETTINGS UI
// Game settings and options panel
// ============================================

import { gameState } from '../state/gameState.js';
import { saveLoadManager } from '../state/saveLoad.js';

// === SETTINGS MANAGER ===

export class SettingsManager {
    constructor() {
        this.panel = null;
        this.isOpen = false;
    }
    
    /**
     * Initialize settings manager
     */
    init() {
        this.createPanel();
        this.setupEventListeners();
        
        // Initialize default settings if not present
        this.initializeDefaults();
        
        console.log('Settings manager initialized');
    }
    
    /**
     * Initialize default settings
     */
    initializeDefaults() {
        const defaults = {
            soundEnabled: true,
            musicEnabled: true,
            autoSaveEnabled: true,
            showDamageNumbers: true,
            showParticles: true,
            screenShakeEnabled: true,
            uiScale: 1.0
        };
        
        gameState.settings = { ...defaults, ...gameState.settings };
    }
    
    /**
     * Create settings panel HTML
     */
    createPanel() {
        const panel = document.createElement('div');
        panel.id = 'settings-panel';
        panel.className = 'settings-panel hidden';
        
        panel.innerHTML = `
            <div class="settings-header">
                <h2>⚙️ Settings</h2>
                <button class="panel-close">&times;</button>
            </div>
            
            <div class="settings-content">
                <!-- Audio Settings -->
                <div class="settings-section">
                    <h3>Audio</h3>
                    <div class="setting-row">
                        <label>Sound Effects</label>
                        <div class="toggle-switch">
                            <input type="checkbox" id="setting-sound" checked>
                            <span class="toggle-slider"></span>
                        </div>
                    </div>
                    <div class="setting-row">
                        <label>Music</label>
                        <div class="toggle-switch">
                            <input type="checkbox" id="setting-music" checked>
                            <span class="toggle-slider"></span>
                        </div>
                    </div>
                </div>
                
                <!-- Visual Settings -->
                <div class="settings-section">
                    <h3>Visual</h3>
                    <div class="setting-row">
                        <label>Damage Numbers</label>
                        <div class="toggle-switch">
                            <input type="checkbox" id="setting-damage-numbers" checked>
                            <span class="toggle-slider"></span>
                        </div>
                    </div>
                    <div class="setting-row">
                        <label>Particle Effects</label>
                        <div class="toggle-switch">
                            <input type="checkbox" id="setting-particles" checked>
                            <span class="toggle-slider"></span>
                        </div>
                    </div>
                    <div class="setting-row">
                        <label>Screen Shake</label>
                        <div class="toggle-switch">
                            <input type="checkbox" id="setting-screen-shake" checked>
                            <span class="toggle-slider"></span>
                        </div>
                    </div>
                </div>
                
                <!-- Game Settings -->
                <div class="settings-section">
                    <h3>Game</h3>
                    <div class="setting-row">
                        <label>Auto-Save (every 30s)</label>
                        <div class="toggle-switch">
                            <input type="checkbox" id="setting-autosave" checked>
                            <span class="toggle-slider"></span>
                        </div>
                    </div>
                </div>
                
                <!-- Save/Load Section -->
                <div class="settings-section">
                    <h3>Save Data</h3>
                    <div class="save-info" id="save-info">
                        <span class="no-save">No save data</span>
                    </div>
                    <div class="settings-buttons">
                        <button class="settings-btn save-btn" id="btn-manual-save">
                            💾 Save Now
                        </button>
                        <button class="settings-btn export-btn" id="btn-export-save">
                            📤 Export
                        </button>
                        <button class="settings-btn import-btn" id="btn-import-save">
                            📥 Import
                        </button>
                    </div>
                    <div class="settings-buttons danger-zone">
                        <button class="settings-btn danger-btn" id="btn-delete-save">
                            🗑️ Delete Save
                        </button>
                        <button class="settings-btn danger-btn" id="btn-reset-game">
                            ⚠️ Reset Game
                        </button>
                    </div>
                </div>
                
                <!-- About Section -->
                <div class="settings-section about-section">
                    <h3>About</h3>
                    <p>Haevenwood v1.0</p>
                    <p class="about-description">An idle ARPG where auto-combat meets meaningful gear decisions.</p>
                    <p class="about-controls">
                        <strong>Controls:</strong><br>
                        Right-click: Move (village)<br>
                        Left-click: Interact<br>
                        I: Stash | V: Vendor | E: Exchange<br>
                        Space: Leave dungeon | Esc: Close panels
                    </p>
                </div>
            </div>
            
            <div class="settings-footer">
                <button class="settings-btn close-btn" id="btn-close-settings">Close</button>
            </div>
            
            <!-- Hidden file input for import -->
            <input type="file" id="import-file-input" accept=".json" style="display: none;">
        `;
        
        document.getElementById('hud').appendChild(panel);
        this.panel = panel;
        
        // Create settings button in top bar
        this.createSettingsButton();
    }
    
    /**
     * Create settings button in top bar
     */
    createSettingsButton() {
        const topBar = document.getElementById('top-bar');
        
        const btn = document.createElement('button');
        btn.id = 'settings-btn';
        btn.className = 'settings-toggle-btn';
        btn.textContent = '⚙️';
        btn.title = 'Settings';
        btn.onclick = () => this.toggle();
        
        topBar.appendChild(btn);
    }
    
    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Close button
        this.panel.querySelector('.panel-close').onclick = () => this.close();
        this.panel.querySelector('#btn-close-settings').onclick = () => this.close();
        
        // Toggle switches
        this.setupToggle('setting-sound', 'soundEnabled');
        this.setupToggle('setting-music', 'musicEnabled');
        this.setupToggle('setting-damage-numbers', 'showDamageNumbers');
        this.setupToggle('setting-particles', 'showParticles');
        this.setupToggle('setting-screen-shake', 'screenShakeEnabled');
        this.setupToggle('setting-autosave', 'autoSaveEnabled');
        
        // Save/Load buttons
        document.getElementById('btn-manual-save').onclick = () => this.manualSave();
        document.getElementById('btn-export-save').onclick = () => this.exportSave();
        document.getElementById('btn-import-save').onclick = () => this.showImportDialog();
        document.getElementById('btn-delete-save').onclick = () => this.confirmDeleteSave();
        document.getElementById('btn-reset-game').onclick = () => this.confirmResetGame();
        
        // File input for import
        document.getElementById('import-file-input').onchange = (e) => this.importSaveFile(e);
        
        // Keyboard shortcut
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                this.close();
            }
        });
    }
    
    /**
     * Setup toggle switch
     */
    setupToggle(inputId, settingKey) {
        const input = document.getElementById(inputId);
        if (!input) return;
        
        // Set initial state
        input.checked = gameState.settings[settingKey] !== false;
        
        // Handle change
        input.onchange = () => {
            gameState.settings[settingKey] = input.checked;
            saveLoadManager.markDirty();
            
            // Emit setting change event
            window.dispatchEvent(new CustomEvent('settingChanged', {
                detail: { key: settingKey, value: input.checked }
            }));
        };
    }
    
    /**
     * Open settings panel
     */
    open() {
        this.panel.classList.remove('hidden');
        this.isOpen = true;
        gameState.ui.settingsOpen = true;
        
        // Update save info
        this.updateSaveInfo();
        
        // Sync toggle states
        this.syncToggles();
    }
    
    /**
     * Close settings panel
     */
    close() {
        this.panel.classList.add('hidden');
        this.isOpen = false;
        gameState.ui.settingsOpen = false;
    }
    
    /**
     * Toggle settings panel
     */
    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }
    
    /**
     * Sync toggle states with gameState
     */
    syncToggles() {
        const toggles = {
            'setting-sound': 'soundEnabled',
            'setting-music': 'musicEnabled',
            'setting-damage-numbers': 'showDamageNumbers',
            'setting-particles': 'showParticles',
            'setting-screen-shake': 'screenShakeEnabled',
            'setting-autosave': 'autoSaveEnabled'
        };
        
        for (const [inputId, settingKey] of Object.entries(toggles)) {
            const input = document.getElementById(inputId);
            if (input) {
                input.checked = gameState.settings[settingKey] !== false;
            }
        }
    }
    
    /**
     * Update save info display
     */
    updateSaveInfo() {
        const infoDiv = document.getElementById('save-info');
        const saveInfo = saveLoadManager.getSaveInfo();
        
        if (saveInfo) {
            const date = new Date(saveInfo.timestamp);
            const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
            
            infoDiv.innerHTML = `
                <div class="save-detail">Level: <strong>${saveInfo.level}</strong></div>
                <div class="save-detail">Gold: <strong>${saveInfo.totalGold}g</strong></div>
                <div class="save-detail">Items: <strong>${saveInfo.itemCount}</strong></div>
                <div class="save-detail save-date">Last saved: ${dateStr}</div>
            `;
        } else {
            infoDiv.innerHTML = '<span class="no-save">No save data</span>';
        }
    }
    
    /**
     * Manual save
     */
    manualSave() {
        saveLoadManager.save(false);
        this.updateSaveInfo();
    }
    
    /**
     * Export save to file
     */
    exportSave() {
        const saveJson = saveLoadManager.exportSave();
        
        const blob = new Blob([saveJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `haevenwood_save_${Date.now()}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        
        this.showNotification('Save exported!', 'success');
    }
    
    /**
     * Show import dialog
     */
    showImportDialog() {
        document.getElementById('import-file-input').click();
    }
    
    /**
     * Import save from file
     */
    importSaveFile(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const json = e.target.result;
                
                if (saveLoadManager.importSave(json)) {
                    this.updateSaveInfo();
                    
                    // Refresh UI
                    window.dispatchEvent(new CustomEvent('gameLoaded'));
                }
            } catch (error) {
                console.error('Failed to import save:', error);
                this.showNotification('Failed to import save!', 'error');
            }
        };
        
        reader.readAsText(file);
        
        // Reset file input
        event.target.value = '';
    }
    
    /**
     * Confirm delete save
     */
    confirmDeleteSave() {
        const confirmed = confirm(
            'Are you sure you want to delete your save data?\n\n' +
            'This action cannot be undone!'
        );
        
        if (confirmed) {
            saveLoadManager.deleteSave();
            this.updateSaveInfo();
        }
    }
    
    /**
     * Confirm reset game
     */
    confirmResetGame() {
        const confirmed = confirm(
            'Are you sure you want to reset the game?\n\n' +
            'This will delete your save and reload the page!'
        );
        
        if (confirmed) {
            saveLoadManager.deleteSave();
            window.location.reload();
        }
    }
    
    /**
     * Show notification
     */
    showNotification(message, type = 'info') {
        const container = document.getElementById('notification-container');
        if (!container) return;
        
        const notif = document.createElement('div');
        notif.className = `notification notification-${type}`;
        notif.textContent = message;
        container.appendChild(notif);
        
        setTimeout(() => {
            if (notif.parentNode) {
                notif.remove();
            }
        }, 2500);
    }
}

// === SINGLETON ===
export const settingsManager = new SettingsManager();

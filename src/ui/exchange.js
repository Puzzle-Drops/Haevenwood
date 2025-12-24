// ============================================
// HAEVENWOOD - CURRENCY EXCHANGE VENDOR
// Exchange currency with 25% tax
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';
import { gameState } from '../state/gameState.js';
import { hud } from './hud.js';

// === EXCHANGE MANAGER ===

class ExchangeManager {
    constructor() {
        this.panel = null;
        this.isOpen = false;
        this.taxRate = C.CURRENCY.conversionTax; // 25% tax
    }
    
    /**
     * Initialize exchange UI
     */
    init() {
        // Exchange panel will be created when opened
    }
    
    /**
     * Open exchange panel
     */
    open() {
        if (this.isOpen) return;
        
        this.createPanel();
        this.isOpen = true;
        gameState.ui.exchangeOpen = true;
        
        console.log('Exchange opened');
    }
    
    /**
     * Close exchange panel
     */
    close() {
        if (!this.isOpen) return;
        
        if (this.panel) {
            this.panel.remove();
            this.panel = null;
        }
        
        this.isOpen = false;
        gameState.ui.exchangeOpen = false;
        
        console.log('Exchange closed');
    }
    
    /**
     * Toggle exchange panel
     */
    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }
    
    /**
     * Create exchange panel
     */
    createPanel() {
        // Remove existing panel
        if (this.panel) {
            this.panel.remove();
        }
        
        this.panel = document.createElement('div');
        this.panel.id = 'exchange-panel';
        this.panel.className = 'exchange-panel';
        
        // Header
        const header = document.createElement('div');
        header.className = 'exchange-header';
        header.innerHTML = `
            <h2>Currency Exchange</h2>
            <button class="panel-close">&times;</button>
        `;
        this.panel.appendChild(header);
        
        // Tax notice
        const taxNotice = document.createElement('div');
        taxNotice.className = 'exchange-tax-notice';
        taxNotice.innerHTML = `<span class="warning">⚠️ ${Math.round(this.taxRate * 100)}% Exchange Tax</span><br>
            <small>You receive 750 per 1000 exchanged</small>`;
        this.panel.appendChild(taxNotice);
        
        // Current currency display
        const currencyDisplay = document.createElement('div');
        currencyDisplay.className = 'exchange-currency';
        currencyDisplay.id = 'exchange-currency';
        this.panel.appendChild(currencyDisplay);
        
        // Exchange options container
        const optionsContainer = document.createElement('div');
        optionsContainer.className = 'exchange-options';
        optionsContainer.id = 'exchange-options';
        this.panel.appendChild(optionsContainer);
        
        // Add to HUD
        document.getElementById('hud').appendChild(this.panel);
        
        // Event listeners
        header.querySelector('.panel-close').onclick = () => this.close();
        
        // Populate
        this.updateCurrency();
        this.createExchangeOptions();
    }
    
    /**
     * Create exchange option buttons
     */
    createExchangeOptions() {
        const container = document.getElementById('exchange-options');
        if (!container) return;
        
        container.innerHTML = '';
        
        const c = gameState.player.currency;
        
        // Silver to Gold conversion
        const silverToGold = document.createElement('div');
        silverToGold.className = 'exchange-option';
        silverToGold.innerHTML = `
            <div class="exchange-title">Silver → Gold</div>
            <div class="exchange-rate">1000s → 1g (receive 750s worth)</div>
            <div class="exchange-buttons">
                <button class="exchange-btn" data-from="silver" data-to="gold" data-amount="1">×1</button>
                <button class="exchange-btn" data-from="silver" data-to="gold" data-amount="10">×10</button>
                <button class="exchange-btn" data-from="silver" data-to="gold" data-amount="100">×100</button>
                <button class="exchange-btn exchange-max" data-from="silver" data-to="gold" data-amount="max">MAX</button>
            </div>
            <div class="exchange-available">Available: ${F.formatNumber(c.silver)}s (${Math.floor(c.silver / 1000)} possible)</div>
        `;
        container.appendChild(silverToGold);
        
        // Gold to Diamond conversion
        const goldToDiamond = document.createElement('div');
        goldToDiamond.className = 'exchange-option';
        goldToDiamond.innerHTML = `
            <div class="exchange-title">Gold → Diamond</div>
            <div class="exchange-rate">1000g → 1d (receive 750g worth)</div>
            <div class="exchange-buttons">
                <button class="exchange-btn" data-from="gold" data-to="diamond" data-amount="1">×1</button>
                <button class="exchange-btn" data-from="gold" data-to="diamond" data-amount="10">×10</button>
                <button class="exchange-btn" data-from="gold" data-to="diamond" data-amount="100">×100</button>
                <button class="exchange-btn exchange-max" data-from="gold" data-to="diamond" data-amount="max">MAX</button>
            </div>
            <div class="exchange-available">Available: ${F.formatNumber(c.gold)}g (${Math.floor(c.gold / 1000)} possible)</div>
        `;
        container.appendChild(goldToDiamond);
        
        // Reverse: Gold to Silver
        const goldToSilver = document.createElement('div');
        goldToSilver.className = 'exchange-option';
        goldToSilver.innerHTML = `
            <div class="exchange-title">Gold → Silver</div>
            <div class="exchange-rate">1g → 1000s (receive 750s)</div>
            <div class="exchange-buttons">
                <button class="exchange-btn" data-from="gold" data-to="silver" data-amount="1">×1</button>
                <button class="exchange-btn" data-from="gold" data-to="silver" data-amount="10">×10</button>
                <button class="exchange-btn" data-from="gold" data-to="silver" data-amount="100">×100</button>
                <button class="exchange-btn exchange-max" data-from="gold" data-to="silver" data-amount="max">MAX</button>
            </div>
            <div class="exchange-available">Available: ${F.formatNumber(c.gold)}g</div>
        `;
        container.appendChild(goldToSilver);
        
        // Reverse: Diamond to Gold
        const diamondToGold = document.createElement('div');
        diamondToGold.className = 'exchange-option';
        diamondToGold.innerHTML = `
            <div class="exchange-title">Diamond → Gold</div>
            <div class="exchange-rate">1d → 1000g (receive 750g)</div>
            <div class="exchange-buttons">
                <button class="exchange-btn" data-from="diamond" data-to="gold" data-amount="1">×1</button>
                <button class="exchange-btn" data-from="diamond" data-to="gold" data-amount="10">×10</button>
                <button class="exchange-btn" data-from="diamond" data-to="gold" data-amount="100">×100</button>
                <button class="exchange-btn exchange-max" data-from="diamond" data-to="gold" data-amount="max">MAX</button>
            </div>
            <div class="exchange-available">Available: ${F.formatNumber(c.diamond)}d</div>
        `;
        container.appendChild(diamondToGold);
        
        // Add click handlers
        container.querySelectorAll('.exchange-btn').forEach(btn => {
            btn.onclick = () => this.onExchangeClick(btn.dataset);
        });
        
        // Disable buttons with insufficient funds
        this.updateButtonStates();
    }
    
    /**
     * Update button disabled states based on available currency
     */
    updateButtonStates() {
        const container = document.getElementById('exchange-options');
        if (!container) return;
        
        const c = gameState.player.currency;
        
        container.querySelectorAll('.exchange-btn').forEach(btn => {
            const from = btn.dataset.from;
            const amount = btn.dataset.amount;
            
            let required = 0;
            if (amount === 'max') {
                required = 1; // At least 1 for max
            } else {
                const multiplier = parseInt(amount);
                if (from === 'silver') {
                    required = multiplier * 1000;
                } else {
                    required = multiplier;
                }
            }
            
            // For silver→gold, need 1000 silver per exchange
            // For others, need 1 of the currency per exchange
            let available = c[from];
            if (from === 'silver' && btn.dataset.to === 'gold') {
                available = Math.floor(c.silver / 1000);
                required = amount === 'max' ? 1 : parseInt(amount);
            }
            
            btn.disabled = available < required;
        });
    }
    
    /**
     * Handle exchange button click
     */
    onExchangeClick(data) {
        const { from, to, amount } = data;
        const c = gameState.player.currency;
        
        let exchangeCount = 0;
        
        // Calculate how many exchanges to do
        if (amount === 'max') {
            if (from === 'silver' && to === 'gold') {
                exchangeCount = Math.floor(c.silver / 1000);
            } else if (from === 'gold' && to === 'diamond') {
                exchangeCount = Math.floor(c.gold / 1000);
            } else if (from === 'gold' && to === 'silver') {
                exchangeCount = c.gold;
            } else if (from === 'diamond' && to === 'gold') {
                exchangeCount = c.diamond;
            }
        } else {
            exchangeCount = parseInt(amount);
        }
        
        if (exchangeCount <= 0) {
            hud.showNotification('Not enough currency!', 'error');
            return;
        }
        
        // Perform exchange
        const result = this.performExchange(from, to, exchangeCount);
        
        if (result.success) {
            hud.showNotification(`Exchanged ${result.spent} ${from} for ${result.received} ${to}!`, 'success');
            this.updateCurrency();
            this.createExchangeOptions();
            hud.update();
        } else {
            hud.showNotification('Exchange failed!', 'error');
        }
    }
    
    /**
     * Perform currency exchange with tax
     */
    performExchange(from, to, count) {
        const c = gameState.player.currency;
        const taxMultiplier = 1 - this.taxRate; // 0.75 (receive 75%)
        
        let spent = 0;
        let received = 0;
        
        // Silver → Gold
        if (from === 'silver' && to === 'gold') {
            const silverNeeded = count * 1000;
            if (c.silver < silverNeeded) {
                return { success: false };
            }
            c.silver -= silverNeeded;
            // Receive gold at 75% rate (effective)
            received = Math.floor(count * taxMultiplier);
            c.gold += received;
            spent = silverNeeded;
        }
        // Gold → Diamond
        else if (from === 'gold' && to === 'diamond') {
            const goldNeeded = count * 1000;
            if (c.gold < goldNeeded) {
                return { success: false };
            }
            c.gold -= goldNeeded;
            received = Math.floor(count * taxMultiplier);
            c.diamond += received;
            spent = goldNeeded;
        }
        // Gold → Silver (reverse)
        else if (from === 'gold' && to === 'silver') {
            if (c.gold < count) {
                return { success: false };
            }
            c.gold -= count;
            // 1 gold = 1000 silver, but with 25% tax = 750 silver
            received = Math.floor(count * 1000 * taxMultiplier);
            c.silver += received;
            spent = count;
        }
        // Diamond → Gold (reverse)
        else if (from === 'diamond' && to === 'gold') {
            if (c.diamond < count) {
                return { success: false };
            }
            c.diamond -= count;
            // 1 diamond = 1000 gold, but with 25% tax = 750 gold
            received = Math.floor(count * 1000 * taxMultiplier);
            c.gold += received;
            spent = count;
        }
        
        return {
            success: true,
            spent: F.formatCurrency(spent * (from === 'silver' ? 1 : 1000)),
            received: received
        };
    }
    
    /**
     * Update currency display
     */
    updateCurrency() {
        const display = document.getElementById('exchange-currency');
        if (!display) return;
        
        const c = gameState.player.currency;
        display.innerHTML = `
            <div class="exchange-currency-item">
                <span class="currency-label">Silver:</span>
                <span class="currency-value silver">${F.formatNumber(c.silver)}s</span>
            </div>
            <div class="exchange-currency-item">
                <span class="currency-label">Gold:</span>
                <span class="currency-value gold">${F.formatNumber(c.gold)}g</span>
            </div>
            <div class="exchange-currency-item">
                <span class="currency-label">Diamond:</span>
                <span class="currency-value diamond">${F.formatNumber(c.diamond)}d</span>
            </div>
        `;
    }
    
    /**
     * Update (called from game loop)
     */
    update() {
        if (this.isOpen) {
            this.updateCurrency();
            this.updateButtonStates();
        }
    }
}

// === SINGLETON ===
export const exchangeManager = new ExchangeManager();

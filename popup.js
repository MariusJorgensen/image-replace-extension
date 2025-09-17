// Popup script for managing image replacements
class PopupManager {
  constructor() {
    this.isEnabled = false;
    this.localImages = {};
    this.mappingCounter = 0;
    
    this.init();
  }

  async init() {
    await this.loadSettings();
    this.setupEventListeners();
    this.updateUI();
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.sync.get(['isEnabled', 'localImages']);
      this.isEnabled = result.isEnabled || false;
      this.localImages = result.localImages || {};
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  async saveSettings() {
    try {
      await chrome.storage.sync.set({
        isEnabled: this.isEnabled,
        localImages: this.localImages
      });
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  }

  setupEventListeners() {
    // Toggle switch
    const toggleSwitch = document.getElementById('toggleSwitch');
    toggleSwitch.addEventListener('click', () => {
      this.toggleExtension();
    });

    // Add mapping button
    const addMappingBtn = document.getElementById('addMappingBtn');
    addMappingBtn.addEventListener('click', () => {
      this.addMapping();
    });
  }

  async toggleExtension() {
    this.isEnabled = !this.isEnabled;
    await this.saveSettings();
    this.updateUI();
    this.notifyContentScript();
  }

  async notifyContentScript() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        await chrome.tabs.sendMessage(tab.id, {
          action: 'toggle',
          isEnabled: this.isEnabled,
          localImages: this.localImages
        });
      }
    } catch (error) {
      console.error('Error notifying content script:', error);
    }
  }

  updateUI() {
    this.updateToggleSwitch();
    this.updateStatusIndicator();
    this.updateMappingsContainer();
  }

  updateToggleSwitch() {
    const toggleSwitch = document.getElementById('toggleSwitch');
    if (this.isEnabled) {
      toggleSwitch.classList.add('active');
    } else {
      toggleSwitch.classList.remove('active');
    }
  }

  updateStatusIndicator() {
    const statusIndicator = document.getElementById('statusIndicator');
    if (this.isEnabled) {
      statusIndicator.classList.add('active');
      statusIndicator.classList.remove('inactive');
    } else {
      statusIndicator.classList.add('inactive');
      statusIndicator.classList.remove('active');
    }
  }

  updateMappingsContainer() {
    const container = document.getElementById('mappingsContainer');
    const emptyState = document.getElementById('emptyState');
    
    const mappings = Object.entries(this.localImages);
    
    if (mappings.length === 0) {
      emptyState.style.display = 'block';
      return;
    }
    
    emptyState.style.display = 'none';
    
    // Clear existing mappings
    const existingMappings = container.querySelectorAll('.mapping-item');
    existingMappings.forEach(mapping => mapping.remove());
    
    // Add current mappings
    mappings.forEach(([originalUrl, localUrl], index) => {
      this.addMappingToUI(originalUrl, localUrl, index);
    });
  }

  addMapping() {
    this.addMappingToUI('', '', this.mappingCounter++);
  }

  addMappingToUI(originalUrl = '', localUrl = '', index) {
    const container = document.getElementById('mappingsContainer');
    const emptyState = document.getElementById('emptyState');
    
    if (emptyState) {
      emptyState.style.display = 'none';
    }
    
    const mappingItem = document.createElement('div');
    mappingItem.className = 'mapping-item';
    mappingItem.innerHTML = `
      <input type="text" class="mapping-input" placeholder="Original image URL or pattern" 
             value="${originalUrl}" data-field="original">
      <input type="text" class="mapping-input" placeholder="Local image URL (file:// or http://localhost)" 
             value="${localUrl}" data-field="local">
      <div class="mapping-actions">
        <button class="btn btn-primary save-mapping" data-index="${index}">Save</button>
        <button class="btn btn-danger remove-mapping" data-index="${index}">Remove</button>
      </div>
    `;
    
    // Add event listeners
    const saveBtn = mappingItem.querySelector('.save-mapping');
    const removeBtn = mappingItem.querySelector('.remove-mapping');
    
    saveBtn.addEventListener('click', () => {
      this.saveMapping(mappingItem, index);
    });
    
    removeBtn.addEventListener('click', () => {
      this.removeMapping(mappingItem, index);
    });
    
    container.appendChild(mappingItem);
  }

  async saveMapping(mappingItem, index) {
    const originalInput = mappingItem.querySelector('[data-field="original"]');
    const localInput = mappingItem.querySelector('[data-field="local"]');
    
    const originalUrl = originalInput.value.trim();
    const localUrl = localInput.value.trim();
    
    if (!originalUrl || !localUrl) {
      alert('Please fill in both fields');
      return;
    }
    
    // Validate URLs
    if (!this.isValidUrl(originalUrl) || !this.isValidUrl(localUrl)) {
      alert('Please enter valid URLs');
      return;
    }
    
    // Add to local images
    this.localImages[originalUrl] = localUrl;
    await this.saveSettings();
    this.notifyContentScript();
    
    // Update UI
    this.updateMappingsContainer();
  }

  async removeMapping(mappingItem, index) {
    const originalInput = mappingItem.querySelector('[data-field="original"]');
    const originalUrl = originalInput.value.trim();
    
    if (originalUrl && this.localImages[originalUrl]) {
      delete this.localImages[originalUrl];
      await this.saveSettings();
      this.notifyContentScript();
    }
    
    mappingItem.remove();
    this.updateMappingsContainer();
  }

  isValidUrl(string) {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupManager();
});

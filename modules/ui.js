import { CONFIG } from '../config.js';
import { scene, buildMode, selectedAsset, placementIndicator, room } from '../app.js';

// Toggle build mode on/off
export function toggleBuildMode() {
    buildMode = !buildMode;
    document.getElementById('toggle-build-mode').textContent = `Build Mode: ${buildMode ? 'ON' : 'OFF'}`;
    document.getElementById('asset-selector').classList.toggle('hidden', !buildMode);
    placementIndicator.visible = buildMode;
    
    // Update presence
    const presence = room.presence[room.clientId];
    if (presence) {
        room.updatePresence({
            ...presence,
            buildMode
        });
    }
}

// Select an asset for building
export function selectAsset(asset) {
    selectedAsset = asset;
    
    // Update UI
    document.querySelectorAll('.asset-item').forEach(el => {
        el.classList.remove('selected');
    });
    
    const assetElement = document.querySelector(`.asset-item[data-id="${asset.id}"]`);
    if (assetElement) {
        assetElement.classList.add('selected');
    }
    
    // Update placement indicator based on asset type
    updatePlacementIndicator();
}

// Update placement indicator based on selected asset
function updatePlacementIndicator() {
    if (!selectedAsset || !placementIndicator) return;
    
    // Dispose old geometry
    if (placementIndicator.geometry) {
        placementIndicator.geometry.dispose();
    }
    
    // Create new geometry based on asset type
    let geometry;
    
    if (selectedAsset.type === 'primitive') {
        switch (selectedAsset.id) {
            case 'cube':
                geometry = new THREE.BoxGeometry(1, 1, 1);
                break;
            case 'sphere':
                geometry = new THREE.SphereGeometry(0.5, 32, 32);
                break;
            case 'cylinder':
                geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 32);
                break;
            default:
                geometry = new THREE.BoxGeometry(1, 1, 1);
        }
    } else {
        // For models, use a box geometry as an indicator
        geometry = new THREE.BoxGeometry(1, 1, 1);
    }
    
    // Update the indicator with the new geometry
    placementIndicator.geometry = geometry;
}

// Show welcome modal on game start
export function showWelcomeModal() {
    const modal = document.getElementById('welcome-modal');
    modal.classList.add('active');
    
    // Set up modal close button
    document.getElementById('welcome-modal-close').addEventListener('click', () => {
        modal.classList.remove('active');
    });
    
    // Set up start game button
    document.getElementById('start-game-btn').addEventListener('click', () => {
        modal.classList.remove('active');
    });
}

// Initialize UI
export function initUI() {
    // Set initial state of UI elements
    document.getElementById('toggle-build-mode').textContent = 'Build Mode: OFF';
    
    // Set default selected items if needed
    if (CONFIG.ASSET_TYPES.length > 0) {
        selectAsset(CONFIG.ASSET_TYPES[0]);
    }
    
    // Show welcome modal
    showWelcomeModal();
}
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from '../config.js';
import { models } from '../app.js';

// Load 3D models and assets
export function loadAssets() {
    // Load asset list
    loadAssetList();
    
    // Load colors list
    loadColorList();
    
    // Load textures list
    loadTextureList();
    
    // Load 3D models
    loadModels();
}

// Populate asset selector UI
function loadAssetList() {
    const assetList = document.getElementById('asset-list');
    
    // Clear existing list
    assetList.innerHTML = '';
    
    // Group assets by type
    const primitives = CONFIG.ASSET_TYPES.filter(asset => asset.type === 'primitive');
    const models = CONFIG.ASSET_TYPES.filter(asset => asset.type === 'model');
    
    // Create primitives section
    const primitivesSection = document.createElement('div');
    primitivesSection.classList.add('asset-section');
    primitivesSection.innerHTML = '<h4>Primitives</h4>';
    
    primitives.forEach(asset => createAssetItem(asset, primitivesSection));
    
    // Create models section
    const modelsSection = document.createElement('div');
    modelsSection.classList.add('asset-section');
    modelsSection.innerHTML = '<h4>Models</h4>';
    
    models.forEach(asset => createAssetItem(asset, modelsSection));
    
    // Add sections to the asset list
    assetList.appendChild(primitivesSection);
    assetList.appendChild(modelsSection);
}

// Create an asset item in the UI
function createAssetItem(asset, container) {
    const assetElement = document.createElement('div');
    assetElement.classList.add('asset-item');
    assetElement.dataset.id = asset.id;
    
    // Create icon based on asset type
    const iconElement = document.createElement('div');
    iconElement.classList.add('asset-icon');
    
    if (asset.type === 'primitive') {
        // Use shape CSS for primitives
        iconElement.classList.add(`shape-${asset.id}`);
    } else {
        // Use image icon for models
        iconElement.classList.add('model-icon');
        iconElement.innerHTML = '<i class="fas fa-cube"></i>';
    }
    
    // Create label
    const labelElement = document.createElement('div');
    labelElement.classList.add('asset-label');
    labelElement.textContent = asset.name;
    
    assetElement.appendChild(iconElement);
    assetElement.appendChild(labelElement);
    container.appendChild(assetElement);
}

// Populate color selector UI
function loadColorList() {
    const colorList = document.getElementById('color-list');
    
    // Clear existing list
    colorList.innerHTML = '';
    
    // Add color items
    CONFIG.COLORS.forEach(color => {
        const colorElement = document.createElement('div');
        colorElement.classList.add('color-item');
        colorElement.dataset.id = color.id;
        colorElement.style.backgroundColor = `#${color.hex.toString(16).padStart(6, '0')}`;
        colorElement.title = color.id;
        
        colorList.appendChild(colorElement);
    });
}

// Populate texture selector UI
function loadTextureList() {
    const textureList = document.getElementById('texture-list');
    
    // Clear existing list
    textureList.innerHTML = '';
    
    // Add texture items
    CONFIG.TEXTURES.forEach(texture => {
        const textureElement = document.createElement('div');
        textureElement.classList.add('texture-item');
        textureElement.dataset.id = texture.id;
        
        // Create thumbnail preview
        const thumbElement = document.createElement('div');
        thumbElement.classList.add('texture-thumbnail');
        thumbElement.style.backgroundImage = `url(${texture.path})`;
        
        // Create label
        const labelElement = document.createElement('div');
        labelElement.classList.add('texture-label');
        labelElement.textContent = texture.name;
        
        textureElement.appendChild(thumbElement);
        textureElement.appendChild(labelElement);
        textureList.appendChild(textureElement);
    });
}

// Load 3D models
function loadModels() {
    const loader = new GLTFLoader();
    const loadingProgressBar = document.getElementById('loading-progress');
    const loadingText = document.getElementById('loading-text');
    
    // Get model asset types
    const modelAssets = CONFIG.ASSET_TYPES.filter(asset => asset.type === 'model');
    let modelsLoaded = 0;
    
    // For demo purposes - in production would need to handle actual paths
    // This is a placeholder since we don't have actual models to load
    modelAssets.forEach(asset => {
        // Show loading progress - simulated for now
        setTimeout(() => {
            modelsLoaded++;
            const progress = Math.round((modelsLoaded / modelAssets.length) * 100);
            
            if (loadingProgressBar) {
                loadingProgressBar.style.width = `${progress}%`;
                loadingText.textContent = `Loading assets... ${progress}%`;
            }
            
            // Create a dummy model for now
            models[asset.id] = createDummyModel(asset);
        }, 500 * Math.random());
        
        // In real implementation:
        /*
        loader.load(`path/to/models/${asset.path}`, (gltf) => {
            models[asset.id] = gltf.scene;
            modelsLoaded++;
            
            const progress = Math.round((modelsLoaded / modelAssets.length) * 100);
            loadingProgressBar.style.width = `${progress}%`;
            loadingText.textContent = `Loading assets... ${progress}%`;
        });
        */
    });
}

// Create a dummy model for testing
function createDummyModel(asset) {
    const group = new THREE.Group();
    
    switch (asset.id) {
        case 'tree':
            const trunk = new THREE.Mesh(
                new THREE.CylinderGeometry(0.2, 0.3, 2, 8),
                new THREE.MeshStandardMaterial({ color: 0x8B4513 })
            );
            trunk.position.y = 1;
            
            const leaves = new THREE.Mesh(
                new THREE.SphereGeometry(1, 8, 8),
                new THREE.MeshStandardMaterial({ color: 0x228B22 })
            );
            leaves.position.y = 2.5;
            
            group.add(trunk);
            group.add(leaves);
            break;
            
        case 'house':
            const base = new THREE.Mesh(
                new THREE.BoxGeometry(2, 1.5, 2),
                new THREE.MeshStandardMaterial({ color: 0xA0522D })
            );
            base.position.y = 0.75;
            
            const roof = new THREE.Mesh(
                new THREE.ConeGeometry(1.5, 1, 4),
                new THREE.MeshStandardMaterial({ color: 0x8B0000 })
            );
            roof.position.y = 2;
            roof.rotation.y = Math.PI / 4;
            
            group.add(base);
            group.add(roof);
            break;
            
        case 'rock':
            const rock = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.8, 1),
                new THREE.MeshStandardMaterial({ 
                    color: 0x808080,
                    roughness: 0.9,
                    metalness: 0.1 
                })
            );
            rock.position.y = 0.5;
            group.add(rock);
            break;
    }
    
    return group;
}
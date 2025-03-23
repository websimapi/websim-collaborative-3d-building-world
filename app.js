// Main entry point for the application
import * as THREE from 'three';
import { initThreeJS } from './modules/renderer.js';
import { initWebSim } from './modules/multiplayer.js';
import { setupEventListeners } from './modules/controls.js';
import { loadAssets } from './modules/assets.js';
import { animate } from './modules/animation.js';
import { showWelcomeModal } from './modules/ui.js';

// Export needed references for other modules
export let scene, camera, renderer, controls;
export let player = { 
    position: new THREE.Vector3(0, 5, 0), 
    velocity: new THREE.Vector3(),
    rotation: new THREE.Euler()
};
export let room;
export let loadedChunks = {};
export let currentChunk = { x: 0, y: 0, z: 0 };
export let buildMode = false;
export let selectedAsset = null;
export let selectedColor = null;
export let selectedTexture = null;
export let placementIndicator;
export let models = {};

// Initialize the application
async function init() {
    room = new WebsimSocket();
    
    await initThreeJS();
    await initWebSim();
    loadAssets();
    setupEventListeners();
    showWelcomeModal();
    animate();
}

// Start the application
init();
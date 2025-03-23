// Main entry point for the application
import * as THREE from 'three';
import { initThreeJS } from './modules/renderer.js';
import { initWebSim } from './modules/multiplayer.js';
import { setupEventListeners } from './modules/controls.js';
import { loadAssets } from './modules/assets.js';
import { animate } from './modules/animation.js';
import { initUI } from './modules/ui.js';

// Export needed references for other modules
export let scene, camera, renderer, controls;
export let player = { 
    position: new THREE.Vector3(0, 5, 0), 
    velocity: new THREE.Vector3(),
    rotation: { y: 0 }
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
    
    // Initialize Three.js first
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(
        75, window.innerWidth / window.innerHeight, 0.1, 1000
    );
    renderer = new THREE.WebGLRenderer({ antialias: true });
    
    // Make sure controls is initialized before setting up event listeners
    await initThreeJS();
    controls = window.controls; // Get controls initialized in initThreeJS
    
    await initWebSim();
    loadAssets();
    setupEventListeners();
    initUI();
    animate();
}

// Start the application
init();
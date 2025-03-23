import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { scene, camera, renderer, controls, player, buildMode, selectedAsset, room } from '../app.js';
import { placeObject, updatePlacementIndicator } from './world.js';
import { toggleBuildMode, selectAsset } from './ui.js';

let moveForward = false;
let moveBackward = false;
let moveLeft = false;
let moveRight = false;
let canJump = false;
let isSprinting = false;
let isCrouching = false;

// Set up event listeners
export function setupEventListeners() {
    // Make sure controls exists before adding event listeners
    if (!controls) {
        console.error('Controls not initialized');
        return;
    }
    
    // Click to start game and lock pointer
    document.addEventListener('click', (event) => {
        // Don't lock if clicking UI elements
        if (event.target.closest('#hud') && 
            !event.target.classList.contains('game-view')) {
            return;
        }
        
        if (!controls.isLocked) {
            controls.lock();
        }
    });
    
    // Controls lock/unlock events
    controls.addEventListener('lock', () => {
        document.getElementById('loading-screen').style.display = 'none';
    });
    
    controls.addEventListener('unlock', () => {
    });
    
    // Keyboard controls
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    
    // Mouse click for object placement
    document.addEventListener('mousedown', handleMouseDown);
    
    // Build mode toggle button
    document.getElementById('toggle-build-mode').addEventListener('click', () => toggleBuildMode());
}

// Handle key down events
function handleKeyDown(event) {
    if (document.activeElement.tagName === 'INPUT') return;
    
    switch (event.code) {
        case 'KeyW': moveForward = true; break;
        case 'KeyA': moveLeft = true; break;
        case 'KeyS': moveBackward = true; break;
        case 'KeyD': moveRight = true; break;
        case 'Space': 
            if (canJump) {
                player.velocity.y = CONFIG.PLAYER_JUMP_FORCE;
                canJump = false;
            }
            break;
        case 'KeyE':
            toggleBuildMode();
            break;
    }
}

// Handle key up events
function handleKeyUp(event) {
    switch (event.code) {
        case 'KeyW': moveForward = false; break;
        case 'KeyA': moveLeft = false; break;
        case 'KeyS': moveBackward = false; break;
        case 'KeyD': moveRight = false; break;
    }
}

// Handle mouse down events
function handleMouseDown(event) {
    // Only handle clicks when pointer is locked
    if (!controls.isLocked) return;
    
    // Left mouse button
    if (event.button === 0) {
        if (buildMode && selectedAsset) {
            placeObject(selectedAsset);
        }
    }
}

// Set up asset selectors
function setupAssetSelectors() {
    // Asset selector
    document.querySelectorAll('.asset-item').forEach(el => {
        el.addEventListener('click', () => {
            const assetId = el.dataset.id;
            const asset = CONFIG.ASSET_TYPES.find(a => a.id === assetId);
            if (asset) {
                selectAsset(asset);
            }
        });
    });
}

setupAssetSelectors();

// Get current player movement state
export function getMovementState() {
    return {
        moveForward,
        moveBackward,
        moveLeft,
        moveRight,
        canJump,
        isSprinting,
        isCrouching
    };
}
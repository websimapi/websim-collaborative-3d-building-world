import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { scene, camera, renderer, controls, player, buildMode, room, currentChunk } from '../app.js';
import { getMovementState } from './controls.js';
import { checkChunkChange, updatePlacementIndicator } from './world.js';

// Game clock for time-based animations
const clock = new THREE.Clock();

// Main animation loop
export function animate() {
    requestAnimationFrame(animate);
    
    const delta = Math.min(clock.getDelta(), 0.1); // Cap to prevent large jumps
    
    if (controls.isLocked) {
        updatePlayer(delta);
        updateEnvironment(delta);
        updatePlacementIndicator(camera, buildMode);
        updateUI();
    }
    
    // Always render the scene
    renderer.render(scene, camera);
}

// Update player position and physics
function updatePlayer(delta) {
    const { 
        moveForward, 
        moveBackward, 
        moveLeft, 
        moveRight, 
        canJump,
        isSprinting,
        isCrouching
    } = getMovementState();
    
    // Handle flying mode if enabled
    if (player.flightMode) {
        updateFlyingPlayer(delta, moveForward, moveBackward, moveLeft, moveRight);
        return;
    }
    
    // Apply gravity
    player.velocity.y -= CONFIG.GRAVITY * delta;
    
    // Check for ground collision (simplified)
    if (player.position.y < 2) {
        player.velocity.y = 0;
        player.position.y = 2;
        player.canJump = true;
    }
    
    // Calculate base speed
    let speed = CONFIG.PLAYER_SPEED;
    if (isSprinting) speed *= 1.7;
    if (isCrouching) speed *= 0.6;
    
    // Movement direction
    const moveDirection = new THREE.Vector3();
    if (moveForward) moveDirection.z -= 1;
    if (moveBackward) moveDirection.z += 1;
    if (moveLeft) moveDirection.x -= 1;
    if (moveRight) moveDirection.x += 1;
    
    // Normalize and scale by speed
    if (moveDirection.length() > 0) {
        moveDirection.normalize().multiplyScalar(speed * delta);
        
        // Apply camera direction to movement
        const cameraDirection = new THREE.Vector3();
        camera.getWorldDirection(cameraDirection);
        cameraDirection.y = 0;
        cameraDirection.normalize();
        
        const cameraRight = new THREE.Vector3();
        cameraRight.crossVectors(new THREE.Vector3(0, 1, 0), cameraDirection);
        
        moveDirection.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(cameraDirection.x, cameraDirection.z));
    }
    
    // Apply movement to player position
    player.position.x += moveDirection.x;
    player.position.z += moveDirection.z;
    player.position.y += player.velocity.y * delta;
    
    // Update camera position
    const cameraHeight = isCrouching ? 2 * 0.6 : 2;
    camera.position.copy(player.position);
    camera.position.y = player.position.y;
    
    // Store player rotation
    player.rotation = { y: camera.rotation.y };
    
    // Check for chunk change
    checkChunkChange();
    
    // Update player step sound
    updateStepSound(moveDirection.length() > 0);
}

// Handle flying mode controls
function updateFlyingPlayer(delta, moveForward, moveBackward, moveLeft, moveRight) {
    const speed = CONFIG.PLAYER_SPEED * 2;
    
    // Get camera directions
    const cameraDirection = new THREE.Vector3();
    camera.getWorldDirection(cameraDirection);
    
    const cameraRight = new THREE.Vector3();
    cameraRight.crossVectors(new THREE.Vector3(0, 1, 0), cameraDirection);
    
    // Calculate movement vector
    const moveDirection = new THREE.Vector3();
    
    if (moveForward) moveDirection.add(cameraDirection);
    if (moveBackward) moveDirection.sub(cameraDirection);
    if (moveLeft) moveDirection.sub(cameraRight);
    if (moveRight) moveDirection.add(cameraRight);
    
    // Apply movement
    if (moveDirection.length() > 0) {
        moveDirection.normalize().multiplyScalar(speed * delta);
        player.position.add(moveDirection);
    }
    
    // Update camera position
    camera.position.copy(player.position);
    
    // Store player rotation
    player.rotation = { y: camera.rotation.y };
    
    // Check for chunk change
    checkChunkChange();
}

// Update environment animations
function updateEnvironment(delta) {
    // Animate water if it exists
    const water = scene.getObjectByName('water');
    if (water && water.material.uniforms) {
        water.material.uniforms['time'].value += delta;
    }
    
    // Animate any other environmental effects
    // e.g., clouds, day/night cycle, etc.
}

// Update step sound effects based on movement
function updateStepSound(isMoving) {
    // Simplified step sound logic
    if (!player.lastStepTime) player.lastStepTime = 0;
    
    if (isMoving && player.canJump) {
        const now = performance.now();
        // Play step sound every 500ms while moving
        if (now - player.lastStepTime > 500) {
            player.lastStepTime = now;
            // If we had audio:
            // playStepSound();
        }
    }
}

// Update UI elements
function updateUI() {
    // Update position display
    document.getElementById('position-info').textContent = 
        `Position: X: ${Math.round(player.position.x)}, Y: ${Math.round(player.position.y)}, Z: ${Math.round(player.position.z)} | Chunk: ${currentChunk.x},${currentChunk.y},${currentChunk.z}`;
    
    // Update player presence for multiplayer
    room.updatePresence({
        position: { 
            x: player.position.x, 
            y: player.position.y, 
            z: player.position.z 
        },
        rotation: { y: camera.rotation.y },
        buildMode
    });
    
    // Update any other UI elements that need real-time updates
    // e.g., compass, minimap, etc.
}
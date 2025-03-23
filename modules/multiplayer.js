import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { scene, room, player, loadedChunks, currentChunk } from '../app.js';
import { updateWorldObjects } from './world.js';

// Initialize WebSim for multiplayer functionality
export async function initWebSim() {
    await room.initialize();
    
    // Setup room state for world objects if it doesn't exist
    if (!room.roomState.worldObjects) {
        room.updateRoomState({
            worldObjects: {},
            lastObjectId: 0
        });
    }
    
    // Subscribe to presence updates
    room.subscribePresence((presence) => {
        updatePlayersInScene(presence);
    });
    
    // Subscribe to room state updates
    room.subscribeRoomState((state) => {
        if (state.worldObjects) {
            updateWorldObjects(state.worldObjects);
        }
    });
    
    // Initialize own presence
    room.updatePresence({
        position: { x: 0, y: 5, z: 0 },
        rotation: { y: 0 },
        buildMode: false
    });
    
    // Load initial chunks
    await loadChunkData(currentChunk);
}

// Update other players in the scene
export function updatePlayersInScene(presence) {
    for (const clientId in presence) {
        if (clientId === room.clientId) continue; // Skip self
        
        const playerData = presence[clientId];
        if (!playerData.position) continue;
        
        let playerMesh = scene.getObjectByName(`player-${clientId}`);
        
        if (!playerMesh) {
            // Create player avatar
            playerMesh = createPlayerAvatar(clientId);
        }
        
        // Update player position and rotation
        playerMesh.position.set(
            playerData.position.x, 
            playerData.position.y, 
            playerData.position.z
        );
        
        if (playerData.rotation) {
            playerMesh.rotation.y = playerData.rotation.y || 0;
        }
        
        // Show build mode indicator if player is in build mode
        updateBuildModeIndicator(playerMesh, playerData.buildMode);
    }
    
    // Remove disconnected players
    scene.children.forEach(child => {
        if (child.name && child.name.startsWith('player-')) {
            const clientId = child.name.split('-')[1];
            if (!presence[clientId]) {
                scene.remove(child);
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(material => material.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            }
        }
    });
}

// Create a player avatar with 3D model
function createPlayerAvatar(clientId) {
    // Create player group
    const playerGroup = new THREE.Group();
    playerGroup.name = `player-${clientId}`;
    
    // Create body (capsule shape for now)
    const bodyGeometry = new THREE.CapsuleGeometry(0.4, 1, 8, 16);
    const bodyMaterial = new THREE.MeshLambertMaterial({ color: 0x3498db });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.9;
    body.castShadow = true;
    
    // Create head
    const headGeometry = new THREE.SphereGeometry(0.25, 16, 16);
    const headMaterial = new THREE.MeshLambertMaterial({ color: 0xecf0f1 });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.8;
    head.castShadow = true;
    
    // Add username label
    const username = room.peers[clientId]?.username || 'Player';
    addUsernameLabel(playerGroup, username, 2.3);
    
    // Add avatar image if available
    if (room.peers[clientId]?.avatarUrl) {
        addAvatarIcon(playerGroup, room.peers[clientId].avatarUrl);
    }
    
    // Assemble the player model
    playerGroup.add(body);
    playerGroup.add(head);
    
    scene.add(playerGroup);
    return playerGroup;
}

// Add username label above player
function addUsernameLabel(playerGroup, username, height) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = 256;
    canvas.height = 64;
    
    // Draw background
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw text
    context.font = '28px Arial';
    context.fillStyle = 'white';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(username, canvas.width / 2, canvas.height / 2);
    
    // Create texture and sprite
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(material);
    sprite.position.y = height;
    sprite.scale.set(2, 0.5, 1);
    
    playerGroup.add(sprite);
    return sprite;
}

// Add avatar icon near the player
function addAvatarIcon(playerGroup, avatarUrl) {
    const loader = new THREE.TextureLoader();
    loader.load(avatarUrl, (texture) => {
        const material = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(material);
        sprite.position.set(0, 2.5, 0.1);
        sprite.scale.set(0.5, 0.5, 1);
        playerGroup.add(sprite);
    });
}

// Update build mode indicator
function updateBuildModeIndicator(playerMesh, buildMode) {
    if (buildMode) {
        if (!playerMesh.userData.buildIndicator) {
            const indicatorGeometry = new THREE.SphereGeometry(0.15, 8, 8);
            const indicatorMaterial = new THREE.MeshBasicMaterial({ 
                color: 0x27ae60,
                emissive: 0x27ae60,
                emissiveIntensity: 0.5
            });
            const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
            indicator.position.y = 2.6;
            
            // Add glow effect
            const glowMaterial = new THREE.ShaderMaterial({
                uniforms: {
                    glowColor: { value: new THREE.Color(0x27ae60) },
                    coefficent: { value: 1.0 }
                },
                vertexShader: `
                    varying vec3 vPosition;
                    void main() {
                        vPosition = position;
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `,
                fragmentShader: `
                    uniform vec3 glowColor;
                    uniform float coefficent;
                    varying vec3 vPosition;
                    void main() {
                        float intensity = coefficent * 0.5;
                        gl_FragColor = vec4(glowColor, intensity);
                    }
                `,
                transparent: true,
                blending: THREE.AdditiveBlending
            });
            
            const glowSphere = new THREE.Mesh(
                new THREE.SphereGeometry(0.25, 8, 8),
                glowMaterial
            );
            
            indicator.add(glowSphere);
            playerMesh.add(indicator);
            playerMesh.userData.buildIndicator = indicator;
        }
    } else if (playerMesh.userData.buildIndicator) {
        playerMesh.remove(playerMesh.userData.buildIndicator);
        playerMesh.userData.buildIndicator = null;
    }
}

// Load chunk data from the database
export async function loadChunkData(chunkCoords) {
    const chunkKey = `${chunkCoords.x},${chunkCoords.y},${chunkCoords.z}`;
    
    // Check if we've already loaded this chunk
    if (loadedChunks[chunkKey]) return;
    
    try {
        // Try to get chunk data from collection
        const chunkQuery = room.collection(CONFIG.COLLECTION_NAME)
            .filter({ chunkKey: chunkKey })
            .getList();
        
        if (chunkQuery && chunkQuery.length > 0) {
            const chunkData = chunkQuery[0];
            
            // Merge chunk objects with room state
            if (chunkData.objects) {
                room.updateRoomState({
                    worldObjects: {
                        ...room.roomState.worldObjects,
                        ...chunkData.objects
                    }
                });
            }
        }
        
        // Mark chunk as loaded
        loadedChunks[chunkKey] = true;
        
    } catch (error) {
        console.error("Error loading chunk data:", error);
    }
}

// Save chunk data to the database
export async function saveChunkData(chunkKey) {
    try {
        // Filter objects for this chunk
        const chunkObjects = {};
        for (const [id, object] of Object.entries(room.roomState.worldObjects)) {
            if (object && object.chunkKey === chunkKey) {
                chunkObjects[id] = object;
            }
        }
        
        // Check if chunk already exists in database
        const existingChunks = room.collection(CONFIG.COLLECTION_NAME)
            .filter({ chunkKey: chunkKey })
            .getList();
        
        if (existingChunks && existingChunks.length > 0) {
            // Update existing chunk
            await room.collection(CONFIG.COLLECTION_NAME).update(existingChunks[0].id, {
                objects: chunkObjects
            });
        } else {
            // Create new chunk
            await room.collection(CONFIG.COLLECTION_NAME).create({
                chunkKey: chunkKey,
                objects: chunkObjects
            });
        }
    } catch (error) {
        console.error("Error saving chunk data:", error);
    }
}
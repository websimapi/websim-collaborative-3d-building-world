import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from './config.js';

// Initialize WebSim socket for multiplayer
const room = new WebsimSocket();

// Three.js setup
let scene, camera, renderer, controls;
let player = { position: new THREE.Vector3(0, 5, 0), velocity: new THREE.Vector3() };
let moveForward = false, moveBackward = false, moveLeft = false, moveRight = false, canJump = false;

// Game state
let loadedChunks = {};
let currentChunk = { x: 0, y: 0, z: 0 };
let buildMode = false;
let selectedAsset = null;
let placementIndicator;
let models = {};

// DOM elements
const loadingScreen = document.getElementById('loading-screen');
const positionInfo = document.getElementById('position-info');
const toggleBuildModeBtn = document.getElementById('toggle-build-mode');
const assetSelector = document.getElementById('asset-selector');
const assetList = document.getElementById('asset-list');

// Initialize the application
async function init() {
    await initThreeJS();
    await initWebSim();
    loadAssets();
    setupEventListeners();
    animate();
}

// Initialize Three.js scene
async function initThreeJS() {
    // Create scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 50, CONFIG.CHUNK_SIZE * CONFIG.RENDER_DISTANCE);
    
    // Create camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 5, 0);
    
    // Create renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.getElementById('game-container').appendChild(renderer.domElement);
    
    // Create controls
    controls = new PointerLockControls(camera, document.body);
    
    // Add lights
    const ambientLight = new THREE.AmbientLight(0x404040, 2);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(10, 30, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);
    
    // Create ground
    createGround();
    
    // Create placement indicator
    createPlacementIndicator();
    
    // Handle window resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// Initialize WebSim for multiplayer functionality
async function initWebSim() {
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

// Create the ground plane
function createGround() {
    const groundGeometry = new THREE.PlaneGeometry(1000, 1000);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x8B4513,
        roughness: 0.8,
        metalness: 0.2
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
}

// Create the placement indicator for build mode
function createPlacementIndicator() {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial({ 
        color: 0xffff00, 
        transparent: true, 
        opacity: 0.5,
        wireframe: true
    });
    placementIndicator = new THREE.Mesh(geometry, material);
    placementIndicator.visible = false;
    scene.add(placementIndicator);
}

// Load 3D models and assets
function loadAssets() {
    const loader = new GLTFLoader();
    
    // Populate asset selector UI
    CONFIG.ASSET_TYPES.forEach(asset => {
        const assetElement = document.createElement('div');
        assetElement.classList.add('asset-item');
        assetElement.dataset.id = asset.id;
        assetElement.textContent = asset.name;
        assetElement.addEventListener('click', () => {
            selectAsset(asset);
        });
        assetList.appendChild(assetElement);
        
        // Load model assets
        if (asset.type === 'model' && asset.path) {
            // For demo purposes - in production would need to handle actual paths
            // This is a placeholder since we don't have actual models to load
            console.log(`Would load model: ${asset.path}`);
            // In real implementation:
            // loader.load(`path/to/models/${asset.path}`, (gltf) => {
            //     models[asset.id] = gltf.scene;
            // });
        }
    });
}

// Set up event listeners
function setupEventListeners() {
    // Click to start game and lock pointer
    document.addEventListener('click', () => {
        if (!controls.isLocked) {
            controls.lock();
        }
    });
    
    // Controls lock/unlock events
    controls.addEventListener('lock', () => {
        loadingScreen.style.display = 'none';
    });
    
    controls.addEventListener('unlock', () => {
        // Can show menu or pause screen here
    });
    
    // Keyboard controls
    document.addEventListener('keydown', (event) => {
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
    });
    
    document.addEventListener('keyup', (event) => {
        switch (event.code) {
            case 'KeyW': moveForward = false; break;
            case 'KeyA': moveLeft = false; break;
            case 'KeyS': moveBackward = false; break;
            case 'KeyD': moveRight = false; break;
        }
    });
    
    // Mouse click for object placement
    document.addEventListener('mousedown', (event) => {
        if (buildMode && selectedAsset && controls.isLocked) {
            placeObject();
        }
    });
    
    // Build mode toggle button
    toggleBuildModeBtn.addEventListener('click', toggleBuildMode);
}

// Toggle build mode on/off
function toggleBuildMode() {
    buildMode = !buildMode;
    toggleBuildModeBtn.textContent = `Build Mode: ${buildMode ? 'ON' : 'OFF'}`;
    assetSelector.classList.toggle('hidden', !buildMode);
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
function selectAsset(asset) {
    selectedAsset = asset;
    
    // Update UI
    document.querySelectorAll('.asset-item').forEach(el => {
        el.classList.remove('selected');
    });
    document.querySelector(`.asset-item[data-id="${asset.id}"]`).classList.add('selected');
    
    // Update placement indicator based on asset type
    if (asset.type === 'primitive') {
        let geometry;
        
        switch (asset.id) {
            case 'cube':
                geometry = new THREE.BoxGeometry(1, 1, 1);
                break;
            case 'sphere':
                geometry = new THREE.SphereGeometry(0.5, 16, 16);
                break;
            case 'cylinder':
                geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
                break;
        }
        
        placementIndicator.geometry.dispose();
        placementIndicator.geometry = geometry;
    } else if (asset.type === 'model') {
        // For models, we could scale the indicator to match model bounds
        // or create a simplified representation
        placementIndicator.geometry.dispose();
        placementIndicator.geometry = new THREE.BoxGeometry(1, 1, 1);
    }
}

// Place an object in the world
function placeObject() {
    if (!selectedAsset) return;
    
    // Get placement position (from indicator)
    const position = new THREE.Vector3();
    placementIndicator.getWorldPosition(position);
    
    // Round position to grid
    position.x = Math.round(position.x);
    position.y = Math.round(position.y);
    position.z = Math.round(position.z);
    
    // Calculate which chunk this position belongs to
    const chunkX = Math.floor(position.x / CONFIG.CHUNK_SIZE);
    const chunkY = Math.floor(position.y / CONFIG.CHUNK_SIZE);
    const chunkZ = Math.floor(position.z / CONFIG.CHUNK_SIZE);
    const chunkKey = `${chunkX},${chunkY},${chunkZ}`;
    
    // Update room state with new object
    const objectId = room.roomState.lastObjectId + 1;
    
    const newObject = {
        id: objectId,
        assetId: selectedAsset.id,
        assetType: selectedAsset.type,
        position: { x: position.x, y: position.y, z: position.z },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        color: selectedAsset.type === 'primitive' ? CONFIG.COLORS[0].hex : undefined,
        chunkKey
    };
    
    // Update room state
    room.updateRoomState({
        worldObjects: {
            ...room.roomState.worldObjects,
            [objectId]: newObject
        },
        lastObjectId: objectId
    });
    
    // Save chunk data to database
    saveChunkData(chunkKey);
}

// Update world objects based on room state
function updateWorldObjects(worldObjects) {
    // Handle new objects or updated objects
    for (const [id, object] of Object.entries(worldObjects)) {
        if (!object) continue; // Skip deleted objects
        
        // Check if object already exists in scene
        let mesh = scene.getObjectByName(`object-${id}`);
        
        if (!mesh) {
            // Create new object
            if (object.assetType === 'primitive') {
                let geometry;
                
                switch (object.assetId) {
                    case 'cube':
                        geometry = new THREE.BoxGeometry(1, 1, 1);
                        break;
                    case 'sphere':
                        geometry = new THREE.SphereGeometry(0.5, 16, 16);
                        break;
                    case 'cylinder':
                        geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
                        break;
                    default:
                        geometry = new THREE.BoxGeometry(1, 1, 1);
                }
                
                const material = new THREE.MeshStandardMaterial({ 
                    color: object.color || 0xffffff 
                });
                
                mesh = new THREE.Mesh(geometry, material);
            } else if (object.assetType === 'model') {
                // For demo, we'll create a placeholder for models
                // In production, would load the actual model
                const geometry = new THREE.BoxGeometry(1, 1, 1);
                const material = new THREE.MeshStandardMaterial({ 
                    color: 0x666666,
                    wireframe: true
                });
                mesh = new THREE.Mesh(geometry, material);
                
                // Label to indicate model type
                const textGeometry = new THREE.PlaneGeometry(1, 0.3);
                const textMaterial = new THREE.MeshBasicMaterial({ 
                    color: 0xffffff,
                    side: THREE.DoubleSide 
                });
                const label = new THREE.Mesh(textGeometry, textMaterial);
                label.position.y = 1;
                label.rotation.x = -Math.PI / 2;
                mesh.add(label);
            }
            
            mesh.name = `object-${id}`;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            scene.add(mesh);
        }
        
        // Update object position and rotation
        mesh.position.set(object.position.x, object.position.y, object.position.z);
        mesh.rotation.set(
            object.rotation.x || 0, 
            object.rotation.y || 0, 
            object.rotation.z || 0
        );
        mesh.scale.set(
            object.scale.x || 1, 
            object.scale.y || 1, 
            object.scale.z || 1
        );
    }
    
    // Remove deleted objects
    scene.children.forEach(child => {
        if (child.name && child.name.startsWith('object-')) {
            const id = child.name.split('-')[1];
            if (!worldObjects[id]) {
                scene.remove(child);
                if (child.geometry) child.geometry.dispose();
                if (child.material) child.material.dispose();
            }
        }
    });
}

// Update other players in the scene
function updatePlayersInScene(presence) {
    for (const clientId in presence) {
        if (clientId === room.clientId) continue; // Skip self
        
        const playerData = presence[clientId];
        if (!playerData.position) continue;
        
        let playerMesh = scene.getObjectByName(`player-${clientId}`);
        
        if (!playerMesh) {
            // Create player representation
            const geometry = new THREE.CapsuleGeometry(0.5, 1, 4, 8);
            const material = new THREE.MeshLambertMaterial({ color: 0xff0000 });
            playerMesh = new THREE.Mesh(geometry, material);
            playerMesh.name = `player-${clientId}`;
            
            // Add username label
            const username = room.peers[clientId]?.username || 'Player';
            const textMaterial = new THREE.MeshBasicMaterial({ 
                color: 0xffffff, 
                side: THREE.DoubleSide 
            });
            playerMesh.userData.username = username;
            
            scene.add(playerMesh);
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
        if (playerData.buildMode) {
            if (!playerMesh.userData.buildIndicator) {
                const indicatorGeometry = new THREE.SphereGeometry(0.2, 8, 8);
                const indicatorMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
                const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
                indicator.position.y = 2;
                playerMesh.add(indicator);
                playerMesh.userData.buildIndicator = indicator;
            }
        } else if (playerMesh.userData.buildIndicator) {
            playerMesh.remove(playerMesh.userData.buildIndicator);
            playerMesh.userData.buildIndicator = null;
        }
    }
    
    // Remove disconnected players
    scene.children.forEach(child => {
        if (child.name && child.name.startsWith('player-')) {
            const clientId = child.name.split('-')[1];
            if (!presence[clientId]) {
                scene.remove(child);
                if (child.geometry) child.geometry.dispose();
                if (child.material) child.material.dispose();
            }
        }
    });
}

// Load chunk data from the database
async function loadChunkData(chunkCoords) {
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
async function saveChunkData(chunkKey) {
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

// Check if player has moved to a new chunk
function checkChunkChange() {
    const chunkX = Math.floor(player.position.x / CONFIG.CHUNK_SIZE);
    const chunkY = Math.floor(player.position.y / CONFIG.CHUNK_SIZE);
    const chunkZ = Math.floor(player.position.z / CONFIG.CHUNK_SIZE);
    
    if (chunkX !== currentChunk.x || 
        chunkY !== currentChunk.y || 
        chunkZ !== currentChunk.z) {
        
        // Update current chunk
        currentChunk = { x: chunkX, y: chunkY, z: chunkZ };
        
        // Load current and surrounding chunks
        for (let dx = -CONFIG.RENDER_DISTANCE; dx <= CONFIG.RENDER_DISTANCE; dx++) {
            for (let dy = -CONFIG.RENDER_DISTANCE; dy <= CONFIG.RENDER_DISTANCE; dy++) {
                for (let dz = -CONFIG.RENDER_DISTANCE; dz <= CONFIG.RENDER_DISTANCE; dz++) {
                    loadChunkData({
                        x: chunkX + dx,
                        y: chunkY + dy,
                        z: chunkZ + dz
                    });
                }
            }
        }
    }
}

// Update placement indicator position based on camera direction
function updatePlacementIndicator() {
    if (!buildMode || !placementIndicator) return;
    
    // Cast ray from camera
    const cameraDirection = new THREE.Vector3();
    camera.getWorldDirection(cameraDirection);
    
    const raycaster = new THREE.Raycaster();
    raycaster.set(camera.position, cameraDirection);
    
    // Exclude the placement indicator itself from raycast
    const objects = scene.children.filter(obj => 
        obj !== placementIndicator && 
        obj.type === 'Mesh' && 
        !obj.name.startsWith('player-')
    );
    
    const intersects = raycaster.intersectObjects(objects);
    
    if (intersects.length > 0 && intersects[0].distance < 10) {
        // Position indicator at intersection point
        const point = intersects[0].point;
        const normal = intersects[0].face.normal;
        
        // Offset by normal to place on top/side of object
        placementIndicator.position.copy(point).add(normal.multiplyScalar(0.5));
        
        // Round to grid
        placementIndicator.position.x = Math.round(placementIndicator.position.x);
        placementIndicator.position.y = Math.round(placementIndicator.position.y);
        placementIndicator.position.z = Math.round(placementIndicator.position.z);
    } else {
        // Position indicator at a fixed distance in front of camera
        placementIndicator.position.copy(camera.position).add(
            cameraDirection.multiplyScalar(5)
        );
        
        // Round to grid
        placementIndicator.position.x = Math.round(placementIndicator.position.x);
        placementIndicator.position.y = Math.round(placementIndicator.position.y);
        placementIndicator.position.z = Math.round(placementIndicator.position.z);
    }
}

// Main animation loop
function animate() {
    requestAnimationFrame(animate);
    
    const delta = 0.016; // Approximately 60fps
    
    // Update player controls if locked
    if (controls.isLocked) {
        // Apply gravity
        player.velocity.y -= CONFIG.GRAVITY * delta;
        
        // Check for ground collision (simplified)
        if (player.position.y < 2) {
            player.velocity.y = 0;
            player.position.y = 2;
            canJump = true;
        }
        
        // Movement direction
        const moveDirection = new THREE.Vector3();
        if (moveForward) moveDirection.z -= 1;
        if (moveBackward) moveDirection.z += 1;
        if (moveLeft) moveDirection.x -= 1;
        if (moveRight) moveDirection.x += 1;
        
        // Normalize and scale by speed
        if (moveDirection.length() > 0) {
            moveDirection.normalize().multiplyScalar(CONFIG.PLAYER_SPEED * delta);
            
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
        camera.position.copy(player.position);
        
        // Check for chunk change
        checkChunkChange();
        
        // Update placement indicator
        updatePlacementIndicator();
        
        // Update position display
        positionInfo.textContent = `Position: X: ${Math.round(player.position.x)}, Y: ${Math.round(player.position.y)}, Z: ${Math.round(player.position.z)} | Chunk: ${currentChunk.x},${currentChunk.y},${currentChunk.z}`;
        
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
    }
    
    // Render the scene
    renderer.render(scene, camera);
}

// Start the application
init();


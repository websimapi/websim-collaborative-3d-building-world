import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { scene, room, player, loadedChunks, currentChunk, placementIndicator } from '../app.js';
import { loadChunkData, saveChunkData } from './multiplayer.js';

// Update world objects based on room state
export function updateWorldObjects(worldObjects) {
    // Handle new objects or updated objects
    for (const [id, object] of Object.entries(worldObjects)) {
        if (!object) continue; // Skip deleted objects
        
        // Check if object already exists in scene
        let mesh = scene.getObjectByName(`object-${id}`);
        
        if (!mesh) {
            // Create new object
            mesh = createWorldObject(id, object);
            scene.add(mesh);
        } else {
            // Update existing object
            updateWorldObject(mesh, object);
        }
    }
    
    // Remove deleted objects
    scene.children.forEach(child => {
        if (child.name && child.name.startsWith('object-')) {
            const id = child.name.split('-')[1];
            if (!worldObjects[id]) {
                scene.remove(child);
                disposeObject(child);
            }
        }
    });
}

// Create a new world object
function createWorldObject(id, object) {
    let mesh;
    
    if (object.assetType === 'primitive') {
        let geometry;
        
        switch (object.assetId) {
            case 'cube':
                geometry = new THREE.BoxGeometry(1, 1, 1);
                break;
            case 'sphere':
                geometry = new THREE.SphereGeometry(0.5, 32, 32);
                break;
            case 'cylinder':
                geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 32);
                break;
            case 'cone':
                geometry = new THREE.ConeGeometry(0.5, 1, 32);
                break;
            case 'torus':
                geometry = new THREE.TorusGeometry(0.5, 0.2, 16, 32);
                break;
            case 'plane':
                geometry = new THREE.PlaneGeometry(1, 1);
                break;
            default:
                geometry = new THREE.BoxGeometry(1, 1, 1);
        }
        
        // Set material properties
        const materialProps = { 
            color: object.color || 0xffffff,
            roughness: 0.7,
            metalness: 0.3
        };
        
        // Add texture if specified
        if (object.textureId) {
            const texture = loadTexture(object.textureId);
            if (texture) {
                materialProps.map = texture;
            }
        }
        
        const material = new THREE.MeshStandardMaterial(materialProps);
        mesh = new THREE.Mesh(geometry, material);
        
    } else if (object.assetType === 'model') {
        // For demo, we'll create a placeholder for models
        // In production, would load the actual model
        mesh = createModelPlaceholder(object);
    }
    
    // Set common properties
    mesh.name = `object-${id}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    
    // Set position, rotation, scale
    updateWorldObject(mesh, object);
    
    return mesh;
}

// Update existing world object properties
function updateWorldObject(mesh, object) {
    // Update position
    mesh.position.set(
        object.position.x || 0, 
        object.position.y || 0, 
        object.position.z || 0
    );
    
    // Update rotation
    mesh.rotation.set(
        object.rotation.x || 0, 
        object.rotation.y || 0, 
        object.rotation.z || 0
    );
    
    // Update scale
    mesh.scale.set(
        object.scale.x || 1, 
        object.scale.y || 1, 
        object.scale.z || 1
    );
    
    // Update color if changed and object is primitive
    if (object.assetType === 'primitive' && object.color && 
        mesh.material && mesh.material.color.getHex() !== object.color) {
        mesh.material.color.setHex(object.color);
    }
    
    // Update texture if changed
    if (object.textureId && mesh.material && (!mesh.userData.textureId || mesh.userData.textureId !== object.textureId)) {
        const texture = loadTexture(object.textureId);
        if (texture) {
            mesh.material.map = texture;
            mesh.material.needsUpdate = true;
            mesh.userData.textureId = object.textureId;
        }
    }
}

// Create a placeholder for model objects
function createModelPlaceholder(object) {
    const group = new THREE.Group();
    
    // Base shape based on model type
    let geometry;
    let color;
    
    switch (object.assetId) {
        case 'tree':
            // Tree shape
            const trunk = new THREE.Mesh(
                new THREE.CylinderGeometry(0.2, 0.2, 1, 8),
                new THREE.MeshStandardMaterial({ color: 0x8B4513 })
            );
            trunk.position.y = 0.5;
            
            const leaves = new THREE.Mesh(
                new THREE.ConeGeometry(0.8, 1.5, 8),
                new THREE.MeshStandardMaterial({ color: 0x228B22 })
            );
            leaves.position.y = 1.8;
            
            group.add(trunk);
            group.add(leaves);
            break;
            
        case 'house':
            // House shape
            const base = new THREE.Mesh(
                new THREE.BoxGeometry(1, 0.8, 1),
                new THREE.MeshStandardMaterial({ color: 0xA0522D })
            );
            base.position.y = 0.4;
            
            const roof = new THREE.Mesh(
                new THREE.ConeGeometry(0.8, 0.6, 4),
                new THREE.MeshStandardMaterial({ color: 0x8B0000 })
            );
            roof.position.y = 1.1;
            roof.rotation.y = Math.PI / 4;
            
            group.add(base);
            group.add(roof);
            break;
            
        case 'rock':
            // Rock shape
            const rock = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.5, 1),
                new THREE.MeshStandardMaterial({ 
                    color: 0x808080,
                    roughness: 0.9,
                    metalness: 0.1 
                })
            );
            rock.position.y = 0.3;
            group.add(rock);
            break;
            
        default:
            // Generic placeholder
            const box = new THREE.Mesh(
                new THREE.BoxGeometry(1, 1, 1),
                new THREE.MeshStandardMaterial({ 
                    color: 0x666666,
                    wireframe: true 
                })
            );
            group.add(box);
    }
    
    // Add a label
    const labelText = CONFIG.ASSET_TYPES.find(a => a.id === object.assetId)?.name || object.assetId;
    addLabel(group, labelText);
    
    return group;
}

// Add a text label to an object
function addLabel(parent, text) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = 256;
    canvas.height = 64;
    
    // Draw background
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw text
    context.font = '24px Arial';
    context.fillStyle = 'white';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2);
    
    // Create texture and sprite
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(material);
    sprite.position.y = 1.5;
    sprite.scale.set(1, 0.25, 1);
    
    parent.add(sprite);
}

// Load texture by ID
function loadTexture(textureId) {
    const textureConfig = CONFIG.TEXTURES.find(t => t.id === textureId);
    if (!textureConfig) return null;
    
    const loader = new THREE.TextureLoader();
    const texture = loader.load(textureConfig.path);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    
    return texture;
}

// Properly dispose of 3D object resources
function disposeObject(object) {
    if (object.geometry) {
        object.geometry.dispose();
    }
    
    if (object.material) {
        if (Array.isArray(object.material)) {
            object.material.forEach(material => {
                disposeMaterial(material);
            });
        } else {
            disposeMaterial(object.material);
        }
    }
    
    if (object.children) {
        object.children.forEach(child => {
            disposeObject(child);
        });
    }
}

// Dispose material and its textures
function disposeMaterial(material) {
    if (material.map) material.map.dispose();
    if (material.lightMap) material.lightMap.dispose();
    if (material.bumpMap) material.bumpMap.dispose();
    if (material.normalMap) material.normalMap.dispose();
    if (material.specularMap) material.specularMap.dispose();
    if (material.envMap) material.envMap.dispose();
    
    material.dispose();
}

// Place an object in the world
export function placeObject(selectedAsset, selectedColor, selectedTexture) {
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
        color: selectedColor ? selectedColor.hex : undefined,
        textureId: selectedTexture ? selectedTexture.id : undefined,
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

// Check if player has moved to a new chunk
export function checkChunkChange() {
    const chunkX = Math.floor(player.position.x / CONFIG.CHUNK_SIZE);
    const chunkY = Math.floor(player.position.y / CONFIG.CHUNK_SIZE);
    const chunkZ = Math.floor(player.position.z / CONFIG.CHUNK_SIZE);
    
    if (chunkX !== currentChunk.x || 
        chunkY !== currentChunk.y || 
        chunkZ !== currentChunk.z) {
        
        // Update current chunk
        currentChunk.x = chunkX;
        currentChunk.y = chunkY;
        currentChunk.z = chunkZ;
        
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
export function updatePlacementIndicator(camera, buildMode) {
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
    
    const intersects = raycaster.intersectObjects(objects, true);
    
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
        
        // Add highlight effect to indicate buildable surface
        placementIndicator.material.color.setHex(0x00ff00);
    } else {
        // Position indicator at a fixed distance in front of camera
        placementIndicator.position.copy(camera.position).add(
            cameraDirection.multiplyScalar(5)
        );
        
        // Round to grid
        placementIndicator.position.x = Math.round(placementIndicator.position.x);
        placementIndicator.position.y = Math.round(placementIndicator.position.y);
        placementIndicator.position.z = Math.round(placementIndicator.position.z);
        
        // Regular indicator color
        placementIndicator.material.color.setHex(0xffff00);
    }
}
// Game configuration settings
export const CONFIG = {
    // World generation
    CHUNK_SIZE: 16, // Size of a chunk in world units
    RENDER_DISTANCE: 3, // Increased render distance
    
    // Player settings
    PLAYER_SPEED: 12, // Increased player speed
    PLAYER_JUMP_FORCE: 20,
    GRAVITY: 30,
    PLAYER_HEIGHT: 1.8, // Added player height
    
    // Database settings
    COLLECTION_NAME: 'world_chunks',
    
    // Asset types for the building system
    ASSET_TYPES: [
        { id: 'cube', name: 'Basic Cube', type: 'primitive' },
        { id: 'sphere', name: 'Sphere', type: 'primitive' },
        { id: 'cylinder', name: 'Cylinder', type: 'primitive' },
        { id: 'cone', name: 'Cone', type: 'primitive' }, // Added new primitive
        { id: 'torus', name: 'Torus', type: 'primitive' }, // Added new primitive
        { id: 'plane', name: 'Plane', type: 'primitive' }, // Added new primitive
        { id: 'tree', name: 'Tree', type: 'model', path: 'tree.glb' },
        { id: 'house', name: 'House', type: 'model', path: 'house.glb' },
        { id: 'rock', name: 'Rock', type: 'model', path: 'rock.glb' },
    ],
    
    // Colors for primitive objects
    COLORS: [
        { id: 'red', hex: 0xff0000 },
        { id: 'green', hex: 0x00ff00 },
        { id: 'blue', hex: 0x0000ff },
        { id: 'yellow', hex: 0xffff00 },
        { id: 'purple', hex: 0x800080 },
        { id: 'orange', hex: 0xffa500 },
        { id: 'white', hex: 0xffffff }, // Added new colors
        { id: 'black', hex: 0x000000 },
        { id: 'gray', hex: 0x808080 },
        { id: 'brown', hex: 0x8B4513 },
    ],
    
    // UI settings
    UI_THEME: {
        PRIMARY_COLOR: '#2c3e50',
        SECONDARY_COLOR: '#3498db',
        ACCENT_COLOR: '#27ae60',
        TEXT_COLOR: '#ecf0f1',
        BACKGROUND_COLOR: 'rgba(0, 0, 0, 0.7)'
    },
    
    // Environment settings
    SKY_COLOR: 0x87CEEB,
    GROUND_COLOR: 0x8B4513,
    AMBIENT_LIGHT_INTENSITY: 0.5,
    DIRECTIONAL_LIGHT_INTENSITY: 1.2,
    
    // New camera settings
    CAMERA_FOV: 75,
    CAMERA_NEAR: 0.1,
    CAMERA_FAR: 1000,
    
    // New texture settings
    TEXTURES: [
        { id: 'grass', name: 'Grass', path: 'textures/grass.jpg' },
        { id: 'dirt', name: 'Dirt', path: 'textures/dirt.jpg' },
        { id: 'stone', name: 'Stone', path: 'textures/stone.jpg' },
        { id: 'wood', name: 'Wood', path: 'textures/wood.jpg' },
        { id: 'metal', name: 'Metal', path: 'textures/metal.jpg' },
    ]
};
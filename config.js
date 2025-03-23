// Game configuration settings
export const CONFIG = {
    // World generation
    CHUNK_SIZE: 16, // Size of a chunk in world units
    RENDER_DISTANCE: 2, // Number of chunks to render in each direction
    
    // Player settings
    PLAYER_SPEED: 10,
    PLAYER_JUMP_FORCE: 20,
    GRAVITY: 30,
    
    // Database settings
    COLLECTION_NAME: 'world_chunks',
    
    // Asset types for the building system
    ASSET_TYPES: [
        { id: 'cube', name: 'Basic Cube', type: 'primitive' },
        { id: 'sphere', name: 'Sphere', type: 'primitive' },
        { id: 'cylinder', name: 'Cylinder', type: 'primitive' },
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
    ]
};


import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { Water } from 'three/addons/objects/Water.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { CONFIG } from '../config.js';
import { scene, camera, renderer, controls, player } from '../app.js';

// Initialize Three.js scene
export async function initThreeJS() {
    // Create scene
    window.scene = new THREE.Scene();
    scene.background = new THREE.Color(CONFIG.SKY_COLOR);
    scene.fog = new THREE.Fog(CONFIG.SKY_COLOR, 50, CONFIG.CHUNK_SIZE * CONFIG.RENDER_DISTANCE * 1.5);
    
    // Create camera
    window.camera = new THREE.PerspectiveCamera(
        CONFIG.CAMERA_FOV, 
        window.innerWidth / window.innerHeight, 
        CONFIG.CAMERA_NEAR, 
        CONFIG.CAMERA_FAR
    );
    camera.position.set(0, CONFIG.PLAYER_HEIGHT + 3, 0);
    
    // Create renderer
    window.renderer = new THREE.WebGLRenderer({ 
        antialias: true,
        logarithmicDepthBuffer: true // Helps with z-fighting
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.5;
    document.getElementById('game-container').appendChild(renderer.domElement);
    
    // Create controls
    window.controls = new PointerLockControls(camera, document.body);
    
    // Add lights
    createLights();
    
    // Create environment (sky, ground, water)
    createEnvironment();
    
    // Create placement indicator
    createPlacementIndicator();
    
    // Handle window resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// Create scene lighting
function createLights() {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, CONFIG.AMBIENT_LIGHT_INTENSITY);
    scene.add(ambientLight);
    
    // Directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, CONFIG.DIRECTIONAL_LIGHT_INTENSITY);
    directionalLight.position.set(50, 100, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 4096;
    directionalLight.shadow.mapSize.height = 4096;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 500;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    directionalLight.shadow.bias = -0.0001;
    scene.add(directionalLight);
    
    // Add hemisphere light for better ambient outdoor lighting
    const hemisphereLight = new THREE.HemisphereLight(0x87CEEB, 0x8B4513, 0.6);
    scene.add(hemisphereLight);
}

// Create environment (ground, sky, water)
function createEnvironment() {
    // Create ground
    createGround();
    
    // Create sky
    createSky();
    
    // Create water
    createWater();
}

// Create ground with texture
function createGround() {
    // Load texture
    const textureLoader = new THREE.TextureLoader();
    const grassTexture = textureLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/terrain/grasslight-big.jpg');
    
    grassTexture.wrapS = THREE.RepeatWrapping;
    grassTexture.wrapT = THREE.RepeatWrapping;
    grassTexture.repeat.set(500, 500);
    
    const groundGeometry = new THREE.PlaneGeometry(2000, 2000, 128, 128);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
        map: grassTexture,
        roughness: 0.8,
        metalness: 0.2
    });
    
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.name = 'ground';
    scene.add(ground);
}

// Create realistic sky
function createSky() {
    const sky = new Sky();
    sky.scale.setScalar(1000);
    scene.add(sky);

    const skyUniforms = sky.material.uniforms;

    skyUniforms['turbidity'].value = 10;
    skyUniforms['rayleigh'].value = 2;
    skyUniforms['mieCoefficient'].value = 0.005;
    skyUniforms['mieDirectionalG'].value = 0.8;

    const sunPosition = new THREE.Vector3(500, 150, -1000);
    const parameters = {
        elevation: 2,
        azimuth: 180
    };

    const phi = THREE.MathUtils.degToRad(90 - parameters.elevation);
    const theta = THREE.MathUtils.degToRad(parameters.azimuth);

    sunPosition.setFromSphericalCoords(1, phi, theta);

    skyUniforms['sunPosition'].value.copy(sunPosition);
}

// Create water
function createWater() {
    const waterGeometry = new THREE.PlaneGeometry(2000, 2000);
    const water = new Water(waterGeometry, {
        textureWidth: 512,
        textureHeight: 512,
        waterNormals: new THREE.TextureLoader().load('https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/waternormals.jpg', function (texture) {
            texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        }),
        sunDirection: new THREE.Vector3(0, 1, 0),
        sunColor: 0xffffff,
        waterColor: 0x001e0f,
        distortionScale: 3.7,
        fog: scene.fog !== undefined
    });
    water.rotation.x = -Math.PI / 2;
    water.position.y = -5; // Below ground level
    water.name = 'water';
    scene.add(water);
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
    window.placementIndicator = new THREE.Mesh(geometry, material);
    placementIndicator.visible = false;
    scene.add(placementIndicator);
}
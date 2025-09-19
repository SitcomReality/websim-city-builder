
```javascript
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GameWorld } from './gameWorld.js';
import { BuildMenu } from './buildMenu.js';
import { ContextMenu } from './contextMenu.js';
import { InputHandler } from './input.js';
import { PropertiesPanel } from './propertiesPanel.js';

class CityBuilder {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.container = document.getElementById('game-container');

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });

        this.loader = new GLTFLoader();
        this.modelCache = new Map();

        this.init();
    }

    async init() {
        this.setupRenderer();
        this.setupScene();
        this.setupCamera();

        // Initialize game systems
        this.gameWorld = new GameWorld(this.scene, this.loader, this.modelCache);
        this.buildMenu = new BuildMenu(this.gameWorld);
        this.contextMenu = new ContextMenu(this.gameWorld);
        this.propertiesPanel = new PropertiesPanel(this.gameWorld);
        this.inputHandler = new InputHandler(this.camera, this.renderer, this.gameWorld, this.contextMenu);

        // Load initial models
        await this.loadModels();

        // Setup UI
        this.buildMenu.init();
        this.contextMenu.init();
        this.propertiesPanel.init();
        this.inputHandler.init();

        this.setupRoadTools();

        this.animate();

        window.addEventListener('resize', () => this.onWindowResize());
    }

    setupRoadTools() {
        const roadPathTool = document.getElementById('road-path-tool');
        roadPathTool.addEventListener('click', () => {
            this.gameWorld.setPlacementMode('road-path');
            roadPathTool.classList.add('active');

            // Update info panel
            const modeInfo = document.getElementById('mode-info');
            modeInfo.textContent = 'Road Path Mode: Click to place nodes, Enter to finish, Escape to cancel';
        });

        document.addEventListener('cancelPlacement', () => {
            roadPathTool.classList.remove('active');
            const modeInfo = document.getElementById('mode-info');
            modeInfo.textContent = '';
        });
    }

    setupRenderer() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.setClearColor(0x87CEEB, 1);
    }

    setupScene() {
        // Lighting
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(50, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 1;
        directionalLight.shadow.camera.far = 200;
        directionalLight.shadow.camera.left = -100;
        directionalLight.shadow.camera.right = 100;
        directionalLight.shadow.camera.top = 100;
        directionalLight.shadow.camera.bottom = -100;
        this.scene.add(directionalLight);

        // Ground
        const groundGeometry = new THREE.PlaneGeometry(200, 200);
        const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x90EE90 });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Grid helper
        const gridHelper = new THREE.GridHelper(200, 40, 0x888888, 0xcccccc);
        this.scene.add(gridHelper);
    }

    setupCamera() {
        this.camera.position.set(30, 40, 30);
        this.camera.lookAt(0, 0, 0);
    }

    async loadModels() {
        const modelPaths = [
            // Industrial
            '/assets/models/city-industrial/building-a.glb',
            '/assets/models/city-industrial/building-b.glb',
            '/assets/models/city-industrial/building-c.glb',
            '/assets/models/city-industrial/building-d.glb',
            '/assets/models/city-industrial/building-e.glb',
            '/assets/models/city-industrial/building-f.glb',
            '/assets/models/city-industrial/building-g.glb',
            '/assets/models/city-industrial/building-h.glb',
            '/assets/models/city-industrial/building-i.glb',
            '/assets/models/city-industrial/building-j.glb',
            '/assets/models/city-industrial/building-k.glb',
            '/assets/models/city-industrial/building-l.glb',
            '/assets/models/city-industrial/building-m.glb',
            '/assets/models/city-industrial/building-n.glb',
            '/assets/models/city-industrial/building-o.glb',
            '/assets/models/city-industrial/building-p.glb',
            '/assets/models/city-industrial/building-q.glb',
            '/assets/models/city-industrial/building-r.glb',
            '/assets/models/city-industrial/building-s.glb',
            '/assets/models/city-industrial/building-t.glb',
            '/assets/models/city-industrial/chimney-basic.glb',
            '/assets/models/city-industrial/chimney-small.glb',
            '/assets/models/city-industrial/chimney-medium.glb',
            '/assets/models/city-industrial/chimney-large.glb',
            '/assets/models/city-industrial/detail-tank.glb',
            // Roads
            '/assets/models/city-roads/road-bend-square.glb',
            '/assets/models/city-roads/road-bend-sidewalk.glb',
            '/assets/models/city-roads/road-bend-barrier.glb',
            '/assets/models/city-roads/road-bend-square-barrier.glb',
            '/assets/models/city-roads/bridge-pillar.glb',
            '/assets/models/city-roads/bridge-pillar-wide.glb',
            '/assets/models/city-roads/light-square.glb',
            '/assets/models/city-roads/light-square-double.glb',
            '/assets/models/city-roads/light-square-cross.glb',
            '/assets/models/city-roads/light-curved.glb',
            '/assets/models/city-roads/light-curved-double.glb',
            '/assets/models/city-roads/light-curved-cross.glb',
            '/assets/models/city-roads/construction-cone.glb',
            '/assets/models/city-roads/construction-barrier.glb',
            '/assets/models/city-roads/construction-light.glb'
        ];

        for (const path of modelPaths) {
            try {
                const gltf = await this.loader.loadAsync(path);
                const modelName = path.split('/').pop().replace('.glb', '');
                this.modelCache.set(modelName, gltf);
            } catch (error) {
                console.warn(`Failed to load model: ${path}`, error);
            }
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.inputHandler?.update();
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

// Start the game
new CityBuilder();
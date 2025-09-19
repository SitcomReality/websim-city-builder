import * as THREE from 'three';

export class GameWorld {
    constructor(scene, loader, modelCache) {
        this.scene = scene;
        this.loader = loader;
        this.modelCache = modelCache;
        this.gridSize = 2; // Reduced from 5 to 2
        this.buildings = new Map();
        this.selectedBuilding = null;
        this.placementMode = null;
        this.placementRotation = 0;
        
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.placementPreview = null;
        
        // Road building system
        this.roadBuildingMode = false;
        this.roadNodes = [];
        this.roadPath = [];
        this.currentRoadPreview = null;
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        document.addEventListener('buildingSelected', (e) => {
            this.setPlacementMode(e.detail.buildingType);
        });
        
        document.addEventListener('cancelPlacement', () => {
            this.cancelPlacementMode();
        });
    }
    
    setPlacementMode(buildingType) {
        this.placementMode = buildingType;
        this.placementRotation = 0;
        this.roadBuildingMode = buildingType.includes('road');
        
        if (this.roadBuildingMode) {
            this.roadNodes = [];
            this.roadPath = [];
        } else {
            this.createPlacementPreview();
        }
    }
    
    cancelPlacementMode() {
        this.placementMode = null;
        this.removePlacementPreview();
    }
    
    createPlacementPreview() {
        if (!this.placementMode || !this.modelCache.has(this.placementMode)) return;
        
        this.removePlacementPreview();
        
        const gltf = this.modelCache.get(this.placementMode);
        this.placementPreview = gltf.scene.clone();
        
        // Make preview semi-transparent
        this.placementPreview.traverse((child) => {
            if (child.isMesh) {
                child.material = child.material.clone();
                child.material.transparent = true;
                child.material.opacity = 0.5;
            }
        });
        
        this.scene.add(this.placementPreview);
    }
    
    removePlacementPreview() {
        if (this.placementPreview) {
            this.scene.remove(this.placementPreview);
            this.placementPreview = null;
        }
    }
    
    updatePlacementPreview(position) {
        if (!this.placementPreview) return;
        
        const gridPos = this.snapToGrid(position);
        this.placementPreview.position.copy(gridPos);
        this.placementPreview.rotation.y = this.placementRotation;
        
        // Check if position is valid
        const isValid = this.isValidPlacement(gridPos);
        this.placementPreview.traverse((child) => {
            if (child.isMesh) {
                child.material.color.setHex(isValid ? 0x00ff00 : 0xff0000);
            }
        });
    }
    
    snapToGrid(position) {
        return new THREE.Vector3(
            Math.round(position.x / this.gridSize) * this.gridSize,
            0,
            Math.round(position.z / this.gridSize) * this.gridSize
        );
    }
    
    isValidPlacement(position) {
        const key = `${position.x},${position.z}`;
        return !this.buildings.has(key);
    }
    
    placeBuilding(position) {
        if (!this.placementMode || !this.modelCache.has(this.placementMode)) return false;
        
        if (this.roadBuildingMode) {
            return this.addRoadNode(position);
        }
        
        const gridPos = this.snapToGrid(position);
        if (!this.isValidPlacement(gridPos)) return false;
        
        const gltf = this.modelCache.get(this.placementMode);
        const building = gltf.scene.clone();
        
        building.position.copy(gridPos);
        building.rotation.y = this.placementRotation;
        
        // Enable shadows
        building.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        
        // Store building data
        const buildingData = {
            type: this.placementMode,
            position: gridPos.clone(),
            rotation: this.placementRotation,
            mesh: building,
            properties: {
                name: this.formatBuildingName(this.placementMode),
                type: this.placementMode,
                rotation: this.placementRotation,
                gridPosition: `${gridPos.x}, ${gridPos.z}`
            }
        };
        
        const key = `${gridPos.x},${gridPos.z}`;
        this.buildings.set(key, buildingData);
        
        this.scene.add(building);
        
        // Dispatch event
        document.dispatchEvent(new CustomEvent('buildingPlaced', {
            detail: { building: buildingData, position: gridPos }
        }));
        
        return true;
    }
    
    addRoadNode(position) {
        const gridPos = this.snapToGrid(position);
        this.roadNodes.push(gridPos.clone());
        
        // Create visual node indicator
        const nodeGeometry = new THREE.SphereGeometry(0.3, 8, 8);
        const nodeMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
        const nodeMesh = new THREE.Mesh(nodeGeometry, nodeMaterial);
        nodeMesh.position.copy(gridPos);
        nodeMesh.position.y = 0.3;
        this.scene.add(nodeMesh);
        
        // If we have at least 2 nodes, create road segment
        if (this.roadNodes.length >= 2) {
            this.createRoadSegment();
        }
        
        return true;
    }
    
    createRoadSegment() {
        const startNode = this.roadNodes[this.roadNodes.length - 2];
        const endNode = this.roadNodes[this.roadNodes.length - 1];
        
        // Create road segment between nodes
        const direction = new THREE.Vector3().subVectors(endNode, startNode);
        const distance = direction.length();
        direction.normalize();
        
        // Create road geometry
        const roadGeometry = new THREE.BoxGeometry(1.5, 0.1, distance);
        const roadMaterial = new THREE.MeshLambertMaterial({ color: 0x444444 });
        const roadMesh = new THREE.Mesh(roadGeometry, roadMaterial);
        
        // Position road segment
        const midPoint = new THREE.Vector3().addVectors(startNode, endNode).multiplyScalar(0.5);
        roadMesh.position.copy(midPoint);
        roadMesh.position.y = 0.05;
        
        // Rotate to face direction
        roadMesh.lookAt(endNode.x, midPoint.y, endNode.z);
        
        roadMesh.receiveShadow = true;
        this.scene.add(roadMesh);
        
        this.roadPath.push(roadMesh);
    }
    
    finishRoadBuilding() {
        this.roadBuildingMode = false;
        this.roadNodes = [];
        this.cancelPlacementMode();
    }
    
    formatBuildingName(buildingType) {
        return buildingType.split('-').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
    }
    
    removeBuilding(position) {
        const gridPos = this.snapToGrid(position);
        const key = `${gridPos.x},${gridPos.z}`;
        
        if (this.buildings.has(key)) {
            const building = this.buildings.get(key);
            this.scene.remove(building.mesh);
            this.buildings.delete(key);
            
            document.dispatchEvent(new CustomEvent('buildingRemoved', {
                detail: { position: gridPos }
            }));
            
            return true;
        }
        
        return false;
    }
    
    rotatePlacement() {
        this.placementRotation += Math.PI / 2;
        if (this.placementRotation >= Math.PI * 2) {
            this.placementRotation = 0;
        }
    }
    
    getBuildingAt(position) {
        const gridPos = this.snapToGrid(position);
        const key = `${gridPos.x},${gridPos.z}`;
        return this.buildings.get(key);
    }
    
    selectBuilding(building) {
        if (this.selectedBuilding) {
            this.deselectBuilding();
        }
        
        this.selectedBuilding = building;
        
        // Add selection indicator
        const geometry = new THREE.RingGeometry(this.gridSize * 0.6, this.gridSize * 0.8, 16);
        const material = new THREE.MeshBasicMaterial({ 
            color: 0xffff00, 
            transparent: true, 
            opacity: 0.7,
            side: THREE.DoubleSide
        });
        
        this.selectionIndicator = new THREE.Mesh(geometry, material);
        this.selectionIndicator.position.copy(building.position);
        this.selectionIndicator.position.y = 0.1;
        this.selectionIndicator.rotation.x = -Math.PI / 2;
        
        this.scene.add(this.selectionIndicator);
        
        document.dispatchEvent(new CustomEvent('buildingSelected', {
            detail: { building }
        }));
    }
    
    deselectBuilding() {
        if (this.selectionIndicator) {
            this.scene.remove(this.selectionIndicator);
            this.selectionIndicator = null;
        }
        
        this.selectedBuilding = null;
        
        document.dispatchEvent(new CustomEvent('buildingDeselected'));
    }
}
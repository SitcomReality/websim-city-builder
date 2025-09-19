import * as THREE from 'three';

export class InputHandler {
    constructor(camera, renderer, gameWorld, contextMenu) {
        this.camera = camera;
        this.renderer = renderer;
        this.gameWorld = gameWorld;
        this.contextMenu = contextMenu;

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.isMouseDown = false;
        this.isDragging = false;
        this.lastMousePosition = { x: 0, y: 0 };
        this.mouseDownButton = -1;

        // Camera controls - adjusted for closer zoom
        this.cameraDistance = 25; // Reduced from 50
        this.cameraHeight = 20; // Reduced from 40
        this.cameraAngle = Math.PI / 4;
        this.cameraPitch = Math.atan(this.cameraHeight / this.cameraDistance);
        this.targetPosition = new THREE.Vector3(0, 0, 0);

        // Mobile support
        this.isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        this.touches = [];
        this.lastTouchDistance = 0;

        this.setupEventListeners();
    }

    init() {
        this.updateCameraPosition();
    }

    setupEventListeners() {
        const canvas = this.renderer.domElement;

        // Mouse events
        canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        canvas.addEventListener('wheel', (e) => this.onWheel(e));
        canvas.addEventListener('contextmenu', (e) => this.onContextMenu(e));

        // Touch events for mobile
        canvas.addEventListener('touchstart', (e) => this.onTouchStart(e));
        canvas.addEventListener('touchmove', (e) => this.onTouchMove(e));
        canvas.addEventListener('touchend', (e) => this.onTouchEnd(e));

        // Keyboard events
        document.addEventListener('keydown', (e) => this.onKeyDown(e));

        // Prevent context menu
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    onMouseDown(e) {
        this.isMouseDown = true;
        this.lastMousePosition = { x: e.clientX, y: e.clientY };
        this.mouseDownButton = e.button;

        if (e.button === 1 || e.button === 2) { // Middle or Right mouse button
            e.preventDefault();
        }
    }

    onMouseMove(e) {
        const deltaX = e.clientX - this.lastMousePosition.x;
        const deltaY = e.clientY - this.lastMousePosition.y;

        if (this.isMouseDown && (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2)) {
            this.isDragging = true;
        }

        // Update mouse coordinates for raycasting
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        if (this.isMouseDown) {
            if (e.buttons === 2) { // Right mouse for rotating/tilting
                this.rotateCamera(deltaX, deltaY);
            } else if (e.buttons === 4) { // Middle mouse for panning
                this.panCamera(deltaX, deltaY);
            }
        }

        // Update placement preview
        if (this.gameWorld.placementMode) {
            this.updatePlacementPreview();
        }

        this.lastMousePosition = { x: e.clientX, y: e.clientY };
    }

    onMouseUp(e) {
        if (!this.isDragging) {
            if (e.button === 0) { // Left click
                this.handleLeftClick();
            } else if (e.button === 2) { // Right click
                this.handleRightClick(e);
            }
        }

        this.isMouseDown = false;
        this.isDragging = false;
        this.mouseDownButton = -1;
    }

    onWheel(e) {
        e.preventDefault();
        const zoomSpeed = 0.1;
        const zoomDelta = e.deltaY > 0 ? 1 + zoomSpeed : 1 - zoomSpeed;

        this.cameraDistance = Math.max(5, Math.min(100, this.cameraDistance * zoomDelta)); // Changed min from 10 to 5, max from 200 to 100
        this.updateCameraPosition();
    }

    onContextMenu(e) {
        e.preventDefault();
        // Context menu is now handled in onMouseUp to prevent it from opening on drag
    }

    onTouchStart(e) {
        e.preventDefault();
        this.touches = Array.from(e.touches);

        if (this.touches.length === 2) {
            this.lastTouchDistance = this.getTouchDistance();
        }
    }

    onTouchMove(e) {
        e.preventDefault();
        this.touches = Array.from(e.touches);

        if (this.touches.length === 1) {
            // Single finger - pan
            if (this.lastMousePosition.x !== undefined) {
                const deltaX = this.touches[0].clientX - this.lastMousePosition.x;
                const deltaY = this.touches[0].clientY - this.lastMousePosition.y;
                this.panCamera(deltaX, deltaY);
            }
            this.lastMousePosition = { 
                x: this.touches[0].clientX, 
                y: this.touches[0].clientY 
            };
        } else if (this.touches.length === 2) {
            // Two fingers - zoom
            const currentDistance = this.getTouchDistance();
            if (this.lastTouchDistance > 0) {
                const zoomFactor = currentDistance / this.lastTouchDistance;
                this.cameraDistance = Math.max(5, Math.min(100, this.cameraDistance / zoomFactor)); // Adjusted limits
                this.updateCameraPosition();
            }
            this.lastTouchDistance = currentDistance;
        }
    }

    onTouchEnd(e) {
        e.preventDefault();
        this.touches = Array.from(e.touches);

        if (this.touches.length === 0) {
            this.lastMousePosition = {};
            // Handle tap
            if (!this.isDragging) {
                this.handleTap(e.changedTouches[0]);
            }
            this.isDragging = false;
        } else if (this.touches.length === 1) {
            this.lastTouchDistance = 0;
            this.lastMousePosition = { 
                x: this.touches[0].clientX, 
                y: this.touches[0].clientY 
            };
        }
    }

    onKeyDown(e) {
        switch (e.key) {
            case 'r':
            case 'R':
                if (this.gameWorld.placementMode) {
                    this.gameWorld.rotatePlacement();
                }
                break;
            case 'Escape':
                if (this.gameWorld.roadBuildingMode) {
                    this.gameWorld.finishRoadBuilding();
                } else {
                    this.gameWorld.cancelPlacementMode();
                }
                break;
            case 'Enter':
                if (this.gameWorld.roadBuildingMode) {
                    this.gameWorld.finishRoadBuilding();
                }
                break;
        }
    }

    getTouchDistance() {
        if (this.touches.length < 2) return 0;

        const dx = this.touches[0].clientX - this.touches[1].clientX;
        const dy = this.touches[0].clientY - this.touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    panCamera(deltaX, deltaY) {
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();

        const right = new THREE.Vector3().crossVectors(this.camera.up, forward).normalize();
        
        const panSpeed = 0.05 * (this.cameraDistance / 50);

        this.targetPosition.add(right.multiplyScalar(-deltaX * panSpeed));
        this.targetPosition.add(forward.multiplyScalar(deltaY * panSpeed));

        this.updateCameraPosition();
    }
    
    rotateCamera(deltaX, deltaY) {
        const rotateSpeed = 0.005;
        this.cameraAngle -= deltaX * rotateSpeed;
        
        const pitchSpeed = 0.005;
        this.cameraPitch += deltaY * pitchSpeed;
        this.cameraPitch = Math.max(0.1, Math.min(Math.PI / 2 - 0.1, this.cameraPitch));

        this.updateCameraPosition();
    }

    updateCameraPosition() {
        this.cameraHeight = this.cameraDistance * Math.sin(this.cameraPitch);
        const horizontalDistance = this.cameraDistance * Math.cos(this.cameraPitch);

        const x = this.targetPosition.x + Math.cos(this.cameraAngle) * horizontalDistance;
        const z = this.targetPosition.z + Math.sin(this.cameraAngle) * horizontalDistance;
        const y = this.targetPosition.y + this.cameraHeight;

        this.camera.position.set(x, y, z);
        this.camera.lookAt(this.targetPosition);
    }

    updatePlacementPreview() {
        this.raycaster.setFromCamera(this.mouse, this.camera);

        const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const intersection = new THREE.Vector3();

        if (this.raycaster.ray.intersectPlane(groundPlane, intersection)) {
            this.gameWorld.updatePlacementPreview(intersection);
        }
    }

    handleLeftClick() {
        if (this.gameWorld.placementMode) {
            this.raycaster.setFromCamera(this.mouse, this.camera);

            const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
            const intersection = new THREE.Vector3();

            if (this.raycaster.ray.intersectPlane(groundPlane, intersection)) {
                this.gameWorld.placeBuilding(intersection);
            }
        } else {
            // Try to select a building
            this.raycaster.setFromCamera(this.mouse, this.camera);
            const intersects = this.raycaster.intersectObjects(this.gameWorld.scene.children, true);

            if (intersects.length > 0) {
                const building = this.gameWorld.getBuildingAt(intersects[0].point);
                if (building) {
                    this.gameWorld.selectBuilding(building);
                }
            } else {
                this.gameWorld.deselectBuilding();
            }
        }
    }

    handleRightClick(e) {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.gameWorld.scene.children, true);

        let building = null;
        if (intersects.length > 0) {
            building = this.gameWorld.getBuildingAt(intersects[0].point);
        }

        this.contextMenu.show(e.clientX, e.clientY, building);
    }

    handleTap(touch) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((touch.clientY - rect.top) / rect.height) * 2 + 1;

        this.handleLeftClick();
    }

    update() {
        // Update coordinates display
        const coordsElement = document.getElementById('coordinates');
        if (coordsElement) {
            coordsElement.textContent = `Position: (${this.targetPosition.x.toFixed(1)}, ${this.targetPosition.z.toFixed(1)})`;
        }
    }
}
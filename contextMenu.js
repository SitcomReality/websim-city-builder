export class ContextMenu {
    constructor(gameWorld) {
        this.gameWorld = gameWorld;
        this.isVisible = false;
        this.targetBuilding = null;
    }
    
    init() {
        this.menu = document.getElementById('context-menu');
        this.content = this.menu.querySelector('.context-menu-content');
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        document.addEventListener('click', (e) => {
            if (!this.menu.contains(e.target)) {
                this.hide();
            }
        });
        
        document.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }
    
    show(x, y, building = null) {
        this.targetBuilding = building;
        this.populateMenu();
        
        this.menu.style.left = `${x}px`;
        this.menu.style.top = `${y}px`;
        this.menu.classList.remove('hidden');
        this.isVisible = true;
        
        // Ensure menu stays in viewport
        setTimeout(() => {
            const rect = this.menu.getBoundingClientRect();
            if (rect.right > window.innerWidth) {
                this.menu.style.left = `${x - rect.width}px`;
            }
            if (rect.bottom > window.innerHeight) {
                this.menu.style.top = `${y - rect.height}px`;
            }
        }, 0);
    }
    
    hide() {
        this.menu.classList.add('hidden');
        this.isVisible = false;
        this.targetBuilding = null;
    }
    
    populateMenu() {
        this.content.innerHTML = '';
        
        if (this.targetBuilding) {
            // Building-specific options
            this.addMenuItem('🔧 Properties', () => this.showProperties());
            this.addMenuItem('🔄 Rotate', () => this.rotateBuilding());
            this.addMenuItem('🗑️ Remove', () => this.removeBuilding());
        } else {
            // General options
            this.addMenuItem('🏗️ Build Mode', () => this.enterBuildMode());
            this.addMenuItem('📋 Clear All', () => this.clearAll());
        }
        
        this.addSeparator();
        this.addMenuItem('❌ Cancel', () => this.hide());
    }
    
    addMenuItem(text, callback) {
        const item = document.createElement('div');
        item.className = 'context-menu-item';
        item.textContent = text;
        item.addEventListener('click', () => {
            callback();
            this.hide();
        });
        this.content.appendChild(item);
    }
    
    addSeparator() {
        const separator = document.createElement('div');
        separator.className = 'context-menu-separator';
        this.content.appendChild(separator);
    }
    
    showProperties() {
        if (!this.targetBuilding) return;
        
        console.log('Building properties:', this.targetBuilding);
        // TODO: Implement properties panel
    }
    
    rotateBuilding() {
        if (!this.targetBuilding) return;
        
        this.targetBuilding.rotation += Math.PI / 2;
        if (this.targetBuilding.rotation >= Math.PI * 2) {
            this.targetBuilding.rotation = 0;
        }
        
        this.targetBuilding.mesh.rotation.y = this.targetBuilding.rotation;
    }
    
    removeBuilding() {
        if (!this.targetBuilding) return;
        
        this.gameWorld.removeBuilding(this.targetBuilding.position);
    }
    
    enterBuildMode() {
        // Open build menu if closed
        const buildMenu = document.getElementById('build-menu');
        if (buildMenu.classList.contains('collapsed')) {
            buildMenu.classList.remove('collapsed');
            document.getElementById('toggle-build-menu').textContent = '−';
        }
    }
    
    clearAll() {
        if (confirm('Are you sure you want to clear all buildings?')) {
            this.gameWorld.buildings.forEach((building) => {
                this.gameWorld.scene.remove(building.mesh);
            });
            this.gameWorld.buildings.clear();
        }
    }
}


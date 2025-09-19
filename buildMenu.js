export class BuildMenu {
    constructor(gameWorld) {
        this.gameWorld = gameWorld;
        this.isOpen = true;
        this.selectedCategory = 'industrial';
        
        this.buildingCategories = {
            industrial: [
                'building-a', 'building-b', 'building-c', 'building-d', 'building-e',
                'building-f', 'building-g', 'building-h', 'building-i', 'building-j',
                'building-k', 'building-l', 'building-m', 'building-n', 'building-o',
                'building-p', 'building-q', 'building-r', 'building-s', 'building-t',
                'chimney-basic', 'chimney-small', 'chimney-medium', 'chimney-large',
                'detail-tank'
            ],
            roads: [
                'road-bend-square', 'road-bend-sidewalk', 'road-bend-barrier', 'road-bend-square-barrier',
                'bridge-pillar', 'bridge-pillar-wide',
                'light-square', 'light-square-double', 'light-square-cross',
                'light-curved', 'light-curved-double', 'light-curved-cross',
                'construction-cone', 'construction-barrier', 'construction-light'
            ]
        };
    }
    
    init() {
        this.menu = document.getElementById('build-menu');
        this.toggleButton = document.getElementById('toggle-build-menu');
        
        this.setupEventListeners();
        this.populateMenu();
    }
    
    setupEventListeners() {
        this.toggleButton.addEventListener('click', () => this.toggle());
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.cancelSelection();
            }
        });
    }
    
    toggle() {
        this.isOpen = !this.isOpen;
        this.menu.classList.toggle('collapsed', !this.isOpen);
        this.toggleButton.textContent = this.isOpen ? '−' : '+';
    }
    
    populateMenu() {
        Object.entries(this.buildingCategories).forEach(([category, buildings]) => {
            const container = document.getElementById(`${category}-buildings`);
            if (!container) return;
            
            buildings.forEach(building => {
                const button = this.createBuildingButton(building, category);
                container.appendChild(button);
            });
        });
    }
    
    createBuildingButton(buildingType, category) {
        const button = document.createElement('button');
        button.className = 'building-button';
        button.dataset.building = buildingType;
        button.dataset.category = category;
        
        // Create icon (simplified representation)
        const icon = document.createElement('div');
        icon.className = 'building-icon';
        icon.textContent = this.getBuildingIcon(buildingType);
        
        const label = document.createElement('span');
        label.className = 'building-label';
        label.textContent = this.formatBuildingName(buildingType);
        
        button.appendChild(icon);
        button.appendChild(label);
        
        button.addEventListener('click', () => this.selectBuilding(buildingType));
        
        return button;
    }
    
    getBuildingIcon(buildingType) {
        const icons = {
            'building-a': '🏭', 'building-b': '🏢', 'building-c': '🏗️', 'building-d': '🏭',
            'building-e': '🏢', 'building-f': '🏗️', 'building-g': '🏭', 'building-h': '🏢',
            'building-i': '🏗️', 'building-j': '🏭',
            'building-k': '🏭', 'building-l': '🏢', 'building-m': '🏗️', 'building-n': '🏭',
            'building-o': '🏢', 'building-p': '🏗️', 'building-q': '🏭', 'building-r': '🏢',
            'building-s': '🏗️', 'building-t': '🏭',
            'chimney-basic': '🏭', 'chimney-small': '🏭', 'chimney-medium': '🏭', 'chimney-large': '🏭',
            'detail-tank': '🏭',
            'road-bend-square': '🛣️', 'road-bend-sidewalk': '🛣️', 'road-bend-barrier': '🛣️', 'road-bend-square-barrier': '🛣️',
            'bridge-pillar': '🌉', 'bridge-pillar-wide': '🌉',
            'light-square': '💡', 'light-square-double': '💡', 'light-square-cross': '💡',
            'light-curved': '💡', 'light-curved-double': '💡', 'light-curved-cross': '💡',
            'construction-cone': '🚧', 'construction-barrier': '🚧', 'construction-light': '🚧'
        };
        return icons[buildingType] || '🏗️';
    }
    
    formatBuildingName(buildingType) {
        return buildingType.split('-').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
    }
    
    selectBuilding(buildingType) {
        // Clear previous selection
        document.querySelectorAll('.building-button').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        // Mark new selection
        const button = document.querySelector(`[data-building="${buildingType}"]`);
        if (button) {
            button.classList.add('selected');
        }
        
        // Notify game world
        document.dispatchEvent(new CustomEvent('buildingSelected', {
            detail: { buildingType }
        }));
    }
    
    cancelSelection() {
        document.querySelectorAll('.building-button').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        document.dispatchEvent(new CustomEvent('cancelPlacement'));
    }
}
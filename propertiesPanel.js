
```javascript
export class PropertiesPanel {
    constructor(gameWorld) {
        this.gameWorld = gameWorld;
        this.currentBuilding = null;
    }

    init() {
        this.panel = document.getElementById('properties-panel');
        this.content = document.getElementById('properties-content');
        this.closeButton = document.getElementById('close-properties');

        this.setupEventListeners();
    }

    setupEventListeners() {
        this.closeButton.addEventListener('click', () => this.hide());

        document.addEventListener('showPropertiesPanel', (e) => {
            this.show(e.detail.building);
        });

        document.addEventListener('click', (e) => {
            if (!this.panel.contains(e.target) && !e.target.closest('.context-menu')) {
                // Don't auto-hide for now to allow editing
            }
        });
    }

    show(building) {
        this.currentBuilding = building;
        this.populateProperties();
        this.panel.classList.remove('hidden');
    }

    hide() {
        this.panel.classList.add('hidden');
        this.currentBuilding = null;
    }

    populateProperties() {
        if (!this.currentBuilding) return;

        this.content.innerHTML = '';

        const properties = this.currentBuilding.properties || {};

        // Name
        this.addProperty('Name', properties.name || 'Unknown', true);

        // Type
        this.addProperty('Type', properties.type || 'Unknown');

        // Position
        this.addProperty('Grid Position', properties.gridPosition || 'Unknown');

        // Rotation
        this.addRotationProperty('Rotation', properties.rotation || 0);

        // Custom properties based on building type
        if (properties.type && properties.type.includes('building')) {
            this.addProperty('Category', 'Industrial');
        } else if (properties.type && properties.type.includes('road')) {
            this.addProperty('Category', 'Infrastructure');
        }
    }

    addProperty(label, value, editable = false) {
        const row = document.createElement('div');
        row.className = 'property-row';

        const labelEl = document.createElement('div');
        labelEl.className = 'property-label';
        labelEl.textContent = label;

        if (editable) {
            const input = document.createElement('input');
            input.className = 'property-input';
            input.type = 'text';
            input.value = value;
            input.addEventListener('change', (e) => {
                this.updateProperty(label.toLowerCase(), e.target.value);
            });
            row.appendChild(labelEl);
            row.appendChild(input);
        } else {
            const valueEl = document.createElement('div');
            valueEl.className = 'property-value';
            valueEl.textContent = value;
            row.appendChild(labelEl);
            row.appendChild(valueEl);
        }

        this.content.appendChild(row);
    }

    addRotationProperty(label, value) {
        const row = document.createElement('div');
        row.className = 'property-row';

        const labelEl = document.createElement('div');
        labelEl.className = 'property-label';
        labelEl.textContent = label;

        const rotateButton = document.createElement('button');
        rotateButton.className = 'property-input';
        rotateButton.textContent = `${Math.round((value * 180) / Math.PI)}°`;
        rotateButton.addEventListener('click', () => {
            this.gameWorld.rotatePlacement();
            this.currentBuilding.rotation += Math.PI / 2;
            if (this.currentBuilding.rotation >= Math.PI * 2) {
                this.currentBuilding.rotation = 0;
            }
            this.currentBuilding.mesh.rotation.y = this.currentBuilding.rotation;
            rotateButton.textContent = `${Math.round((this.currentBuilding.rotation * 180) / Math.PI)}°`;
        });

        row.appendChild(labelEl);
        row.appendChild(rotateButton);
        this.content.appendChild(row);
    }

    updateProperty(property, value) {
        if (!this.currentBuilding) return;

        if (property === 'name') {
            this.currentBuilding.properties.name = value;
        }
    }
}
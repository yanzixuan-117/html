// 基础节点类
class BaseNode {
    constructor(config = {}) {
        this.id = config.id || Utils.generateId();
        this.type = config.type || 'base';
        this.title = config.title || '节点';
        this.x = config.x || 100;
        this.y = config.y || 100;
        this.data = config.data || {};
        this.inputs = config.inputs || [];
        this.outputs = config.outputs || [];
        this.status = 'idle'; // idle, running, completed, error
        this.color = config.color || null;
        this.width = config.width || 200;
    }

    // 渲染节点
    render() {
        const nodeEl = document.createElement('div');
        nodeEl.className = 'node';
        nodeEl.id = `node-${this.id}`;
        nodeEl.dataset.nodeId = this.id;
        nodeEl.style.left = `${this.x}px`;
        nodeEl.style.top = `${this.y}px`;
        nodeEl.style.width = `${this.width}px`;

        if (this.color) {
            nodeEl.style.borderColor = this.color;
        }

        nodeEl.innerHTML = this.getTemplate();

        return nodeEl;
    }

    // 获取节点模板
    getTemplate() {
        return `
            <div class="node-header">
                <div class="node-status ${this.status}"></div>
                <span class="node-title">${this.title}</span>
                <button class="node-delete" data-action="delete">×</button>
            </div>
            <div class="node-content">
                ${this.inputs.map(input => `
                    <div class="node-input">
                        <div class="port" data-port="${input.name}" data-node="${this.id}" data-type="input" data-dtype="${input.dtype || 'any'}"></div>
                        <span class="port-label">${input.label || input.name}</span>
                    </div>
                `).join('')}
                ${this.outputs.map(output => `
                    <div class="node-output">
                        <span class="port-label">${output.label || output.name}</span>
                        <div class="port" data-port="${output.name}" data-node="${this.id}" data-type="output" data-dtype="${output.dtype || 'any'}"></div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // 获取属性面板模板
    getPropertiesTemplate() {
        return Object.entries(this.data).map(([key, value]) => {
            const label = value.label || key;
            const inputValue = value.value !== undefined ? value.value : value;

            if (value.type === 'textarea') {
                return `
                    <div class="property-item">
                        <label class="property-label">${label}</label>
                        <textarea class="property-textarea" data-key="${key}">${inputValue}</textarea>
                    </div>
                `;
            } else if (value.type === 'select') {
                return `
                    <div class="property-item">
                        <label class="property-label">${label}</label>
                        <select class="property-select" data-key="${key}">
                            ${value.options.map(opt => `
                                <option value="${opt.value}" ${opt.value === inputValue ? 'selected' : ''}>${opt.label}</option>
                            `).join('')}
                        </select>
                    </div>
                `;
            } else if (value.type === 'checkbox') {
                return `
                    <div class="property-item property-checkbox">
                        <input type="checkbox" class="property-checkbox" data-key="${key}" ${inputValue ? 'checked' : ''}>
                        <span class="property-label">${label}</span>
                    </div>
                `;
            } else {
                return `
                    <div class="property-item">
                        <label class="property-label">${label}</label>
                        <input type="${value.type || 'text'}" class="property-input" value="${inputValue}" data-key="${key}">
                    </div>
                `;
            }
        }).join('');
    }

    // 更新节点数据
    updateData(key, value) {
        if (typeof this.data[key] === 'object' && this.data[key].value !== undefined) {
            this.data[key].value = value;
        } else {
            this.data[key] = value;
        }
    }

    // 设置节点状态
    setStatus(status) {
        this.status = status;
        const nodeEl = document.getElementById(`node-${this.id}`);
        if (nodeEl) {
            const statusEl = nodeEl.querySelector('.node-status');
            if (statusEl) {
                statusEl.className = `node-status ${status}`;
            }
        }
    }

    // 执行节点逻辑
    async execute(inputs = {}) {
        this.setStatus('running');
        try {
            const result = await this.process(inputs);
            this.setStatus('completed');
            return result;
        } catch (error) {
            this.setStatus('error');
            throw error;
        }
    }

    // 处理数据（子类需要实现）
    async process(inputs) {
        throw new Error('Process method must be implemented by subclass');
    }

    // 序列化
    toJSON() {
        return {
            id: this.id,
            type: this.type,
            title: this.title,
            x: this.x,
            y: this.y,
            data: this.data,
            inputs: this.inputs,
            outputs: this.outputs,
            color: this.color,
            width: this.width
        };
    }

    // 反序列化
    static fromJSON(json) {
        return new this(json);
    }
}

// 导出
window.BaseNode = BaseNode;

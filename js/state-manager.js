// 状态管理器
const StateManager = {
    state: {
        nodes: [],
        connections: [],
        selectedNode: null,
        selectedNodes: [], // 多选节点
        selectedConnection: null,
        draggingNode: null,
        connectingFrom: null,
        dragOffset: { x: 0, y: 0 },
        scale: 1,
        pan: { x: 0, y: 0 },
        isPanning: false,
        panStart: { x: 0, y: 0 },
        clipboard: null,
        history: [],
        historyIndex: -1,
        maxHistory: 50,
        // 框选相关
        isBoxSelecting: false,
        boxSelection: { startX: 0, startY: 0, endX: 0, endY: 0 },
        pendingClearSelection: false, // 延迟清除选择标志
        // 分组相关
        groups: [] // 节点分组: { id, nodes: [nodeId, ...], color }
    },

    // 获取状态
    getState() {
        return this.state;
    },

    // 添加节点
    addNode(node) {
        this.state.nodes.push(node);
        this.saveToHistory();
        return node;
    },

    // 删除节点
    removeNode(nodeId) {
        const index = this.state.nodes.findIndex(n => n.id === nodeId);
        if (index > -1) {
            this.state.nodes.splice(index, 1);

            // 删除相关连接
            this.state.connections = this.state.connections.filter(conn => {
                if (conn.from.node === nodeId || conn.to.node === nodeId) {
                    conn.element?.remove();
                    return false;
                }
                return true;
            });

            // 从分组中移除该节点
            this.state.groups = this.state.groups.filter(group => {
                const nodeIndex = group.nodes.indexOf(nodeId);
                if (nodeIndex > -1) {
                    group.nodes.splice(nodeIndex, 1);
                }
                // 如果分组为空，删除分组
                return group.nodes.length > 0;
            });

            // 更新分组显示
            if (window.GroupManager) {
                GroupManager.renderGroups();
            }

            if (this.state.selectedNode?.id === nodeId) {
                this.state.selectedNode = null;
            }

            this.saveToHistory();
            this.updateStatusBar();
        }
    },

    // 获取节点
    getNode(nodeId) {
        return this.state.nodes.find(n => n.id === nodeId);
    },

    // 选择节点
    selectNode(node) {
        // 清除现有选择（包括单选和多选）
        // 先移除样式
        if (this.state.selectedNode) {
            const prevEl = document.getElementById(`node-${this.state.selectedNode.id}`);
            if (prevEl) prevEl.classList.remove('selected');
        }

        this.state.selectedNodes.forEach(n => {
            const nodeEl = document.getElementById(`node-${n.id}`);
            if (nodeEl) nodeEl.classList.remove('selected');
        });

        // 重置状态
        this.state.selectedNodes = [];
        this.state.selectedNode = node;

        if (node) {
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) nodeEl.classList.add('selected');
            PropertiesPanel.show(node);
        } else {
            PropertiesPanel.hide();
        }
    },

    // 多选节点
    selectNodes(nodes) {
        if (!nodes || nodes.length === 0) {
            this.clearSelection();
            return;
        }

        // 先清除当前选择
        const currentSelected = [...this.state.selectedNodes];

        // 移除旧的选择样式
        currentSelected.forEach(node => {
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) nodeEl.classList.remove('selected');
        });

        if (this.state.selectedNode) {
            const prevEl = document.getElementById(`node-${this.state.selectedNode.id}`);
            if (prevEl) prevEl.classList.remove('selected');
        }

        // 设置新的选择
        this.state.selectedNodes = nodes;
        this.state.selectedNode = null;

        // 添加新的选择样式
        nodes.forEach(node => {
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) {
                nodeEl.classList.add('selected');
            }
        });

        // 更新 selectedNode
        if (nodes.length === 1) {
            this.state.selectedNode = nodes[0];
            PropertiesPanel.show(nodes[0]);
        } else {
            this.state.selectedNode = null;
            PropertiesPanel.hide();
        }
    },

    // 清除选择
    clearSelection() {
        // 清除单个选择
        if (this.state.selectedNode) {
            const prevEl = document.getElementById(`node-${this.state.selectedNode.id}`);
            if (prevEl) prevEl.classList.remove('selected');
        }

        // 清除多选
        this.state.selectedNodes.forEach(node => {
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) nodeEl.classList.remove('selected');
        });

        this.state.selectedNode = null;
        this.state.selectedNodes = [];
        PropertiesPanel.hide();
    },

    // 切换节点选择状态
    toggleNodeSelection(node) {
        // 如果当前是单选状态，先转换为多选状态
        if (this.state.selectedNode && this.state.selectedNodes.length === 0) {
            const singleNode = this.state.selectedNode;
            this.state.selectedNodes = [singleNode];
            this.state.selectedNode = null;
        }

        const index = this.state.selectedNodes.findIndex(n => n.id === node.id);

        if (index > -1) {
            // 取消选择
            this.state.selectedNodes.splice(index, 1);
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) nodeEl.classList.remove('selected');
        } else {
            // 添加选择
            this.state.selectedNodes.push(node);
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) nodeEl.classList.add('selected');
        }

        // 更新selectedNode
        if (this.state.selectedNodes.length === 1) {
            this.state.selectedNode = this.state.selectedNodes[0];
            PropertiesPanel.show(this.state.selectedNode);
        } else if (this.state.selectedNodes.length === 0) {
            this.state.selectedNode = null;
            PropertiesPanel.hide();
        } else {
            this.state.selectedNode = null;
            PropertiesPanel.hide();
        }
    },

    // 创建分组
    createGroup(nodeIds) {
        const groupId = Utils.generateId();
        const colors = ['#007acc', '#f9826c', '#4caf50', '#ffeb3b', '#9c27b0', '#ff5722', '#00bcd4'];
        const color = colors[this.state.groups.length % colors.length];

        const group = {
            id: groupId,
            nodes: nodeIds,
            color: color
        };

        this.state.groups.push(group);
        return group;
    },

    // 删除分组
    removeGroup(groupId) {
        const index = this.state.groups.findIndex(g => g.id === groupId);
        if (index > -1) {
            this.state.groups.splice(index, 1);
        }
    },

    // 获取节点所属分组
    getNodeGroup(nodeId) {
        return this.state.groups.find(g => g.nodes.includes(nodeId));
    },

    // 添加连接
    addConnection(connection) {
        // 检查是否已存在
        const exists = this.state.connections.some(
            c => c.from.node === connection.from.node &&
                 c.from.port === connection.from.port &&
                 c.to.node === connection.to.node &&
                 c.to.port === connection.to.port
        );
        if (exists) return false;

        // 验证连接
        const fromNode = this.getNode(connection.from.node);
        const toNode = this.getNode(connection.to.node);

        if (!fromNode || !toNode) return false;
        if (!Utils.validateConnection(fromNode.type, toNode.type, connection.from.port, connection.to.port)) {
            Utils.showNotification('Invalid connection', 'error');
            return false;
        }

        this.state.connections.push(connection);
        this.saveToHistory();
        this.updateStatusBar();
        return true;
    },

    // 删除连接
    removeConnection(connectionId) {
        const index = this.state.connections.findIndex(c => c.id === connectionId);
        if (index > -1) {
            this.state.connections[index].element?.remove();
            this.state.connections.splice(index, 1);
            this.saveToHistory();
            this.updateStatusBar();
        }
    },

    // 清空画布
    clear() {
        this.state.nodes = [];
        this.state.connections = [];
        this.state.selectedNode = null;
        this.state.selectedConnection = null;
        PropertiesPanel.hide();
        this.saveToHistory();
        this.updateStatusBar();
    },

    // 保存到历史记录
    saveToHistory() {
        const snapshot = JSON.stringify({
            nodes: this.state.nodes.map(n => n.toJSON()),
            connections: this.state.connections.map(c => ({
                id: c.id,
                from: c.from,
                to: c.to
            })),
            groups: this.state.groups // 保存分组信息
        });

        // 删除当前指针之后的历史
        this.state.history = this.state.history.slice(0, this.state.historyIndex + 1);
        this.state.history.push(snapshot);

        // 限制历史记录数量
        if (this.state.history.length > this.state.maxHistory) {
            this.state.history.shift();
        } else {
            this.state.historyIndex++;
        }
    },

    // 撤销
    undo() {
        if (this.state.historyIndex > 0) {
            this.state.historyIndex--;
            this.restoreFromHistory();
            Utils.showNotification('撤销', 'info');
        }
    },

    // 重做
    redo() {
        if (this.state.historyIndex < this.state.history.length - 1) {
            this.state.historyIndex++;
            this.restoreFromHistory();
            Utils.showNotification('重做', 'info');
        }
    },

    // 从历史记录恢复
    restoreFromHistory() {
        const snapshot = JSON.parse(this.state.history[this.state.historyIndex]);

        // 清空当前画布
        document.getElementById('canvas').innerHTML = '';
        document.getElementById('connections').innerHTML = '';

        // 重建节点
        this.state.nodes = snapshot.nodes.map(nodeData => {
            const NodeClass = this.getNodeClass(nodeData.type);
            const node = NodeClass.fromJSON(nodeData);
            const nodeEl = node.render();
            document.getElementById('canvas').appendChild(nodeEl);
            NodeManager.setupNodeEvents(nodeEl, node);
            return node;
        });

        // 重建连接
        this.state.connections = snapshot.connections.map(connData => {
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.classList.add('connection-line');
            const connectionId = connData.id;
            path.dataset.connectionId = connectionId;
            document.getElementById('connections').appendChild(path);

            // 添加点击事件
            path.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm('删除此连接?')) {
                    this.removeConnection(connectionId);
                }
            });

            const connection = {
                from: connData.from,
                to: connData.to,
                element: path,
                id: connectionId
            };

            return connection;
        });

        // 重建分组
        this.state.groups = snapshot.groups || [];

        ConnectionManager.updateAllConnections();

        // 重建分组可视化
        if (window.GroupManager) {
            GroupManager.renderGroups();
        }

        this.updateStatusBar();
    },

    // 获取节点类
    getNodeClass(type) {
        const classes = {
            data: DataNode,
            process: ProcessNode,
            output: OutputNode,
            condition: ConditionNode,
            loop: LoopNode
        };
        return classes[type] || BaseNode;
    },

    // 复制节点
    copyNode(nodeId) {
        const node = this.getNode(nodeId);
        if (node) {
            this.state.clipboard = {
                type: 'node',
                data: node.toJSON()
            };
            Utils.showNotification('已复制节点', 'success');
        }
    },

    // 粘贴节点
    pasteNode() {
        if (this.state.clipboard && this.state.clipboard.type === 'node') {
            const NodeClass = this.getNodeClass(this.state.clipboard.data.type);
            const newNode = NodeClass.fromJSON({
                ...this.state.clipboard.data,
                id: Utils.generateId(),
                x: this.state.clipboard.data.x + 50,
                y: this.state.clipboard.data.y + 50
            });

            this.addNode(newNode);

            const nodeEl = newNode.render();
            document.getElementById('canvas').appendChild(nodeEl);
            NodeManager.setupNodeEvents(nodeEl, newNode);
            this.selectNode(newNode);

            Utils.showNotification('已粘贴节点', 'success');
        }
    },

    // 更新状态栏
    updateStatusBar() {
        document.getElementById('node-count').textContent = `节点: ${this.state.nodes.length}`;
        document.getElementById('connection-count').textContent = `连接: ${this.state.connections.length}`;
        document.getElementById('zoom-level').textContent = `${Math.round(this.state.scale * 100)}%`;
    }
};

window.StateManager = StateManager;

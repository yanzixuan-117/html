// 快捷操作管理器 - 常用操作的快捷方式
const ShortcutManager = {
    init() {
        this.initShortcuts();
    },

    initShortcuts() {
        document.addEventListener('keydown', (e) => {
            const state = StateManager.getState();

            // Ctrl+D 复制选中的多个节点
            if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD' && state.selectedNodes.length > 0) {
                e.preventDefault();
                this.duplicateSelectedNodes();
            }

            // Ctrl+Shift+D 快速复制并连接
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyD' && state.selectedNode) {
                e.preventDefault();
                this.duplicateAndConnect();
            }

            // F2 重命名选中的节点（如果有分组则重命名分组）
            if (e.code === 'F2' && state.selectedNodes.length > 0) {
                e.preventDefault();
                this.renameSelected();
            }

            // Esc 取消选择
            if (e.code === 'Escape') {
                e.preventDefault();
                StateManager.clearSelection();
                Utils.showNotification('已取消选择', 'info');
            }

            // Ctrl+/ 折叠/展开节点
            if ((e.ctrlKey || e.metaKey) && e.code === 'Slash') {
                e.preventDefault();
                this.toggleCollapse();
            }

            // Ctrl+1-9 快速选择节点类型
            if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '9') {
                e.preventDefault();
                const index = parseInt(e.key) - 1;
                this.quickCreateNode(index);
            }
        });
    },

    // 复制选中的多个节点
    duplicateSelectedNodes() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length === 0) return;

        const offsetX = 50;
        const offsetY = 50;

        const newNodes = selectedNodes.map(node => {
            const NodeClass = StateManager.getNodeClass(node.type);
            const newNode = NodeClass.fromJSON({
                ...node.toJSON(),
                id: Utils.generateId(),
                x: node.x + offsetX,
                y: node.y + offsetY
            });

            StateManager.addNode(newNode);
            const nodeEl = newNode.render();
            document.getElementById('canvas').appendChild(nodeEl);
            NodeManager.setupNodeEvents(nodeEl, newNode);

            return newNode;
        });

        // 复制节点之间的连接
        const nodeIdMap = {};
        selectedNodes.forEach((oldNode, index) => {
            nodeIdMap[oldNode.id] = newNodes[index].id;
        });

        state.connections.forEach(conn => {
            if (nodeIdMap[conn.from.node] && nodeIdMap[conn.to.node]) {
                const fromNode = StateManager.getNode(nodeIdMap[conn.from.node]);
                const toNode = StateManager.getNode(nodeIdMap[conn.to.node]);
                if (fromNode && toNode) {
                    ConnectionManager.create(fromNode, conn.from.port, toNode, conn.to.port);
                }
            }
        });

        StateManager.selectNodes(newNodes);
        Utils.showNotification(`已复制 ${newNodes.length} 个节点`, 'success');
    },

    // 复制并自动连接
    duplicateAndConnect() {
        const state = StateManager.getState();
        const sourceNode = state.selectedNode;

        if (!sourceNode) return;

        // 复制节点
        const NodeClass = StateManager.getNodeClass(sourceNode.type);
        const newNode = NodeClass.fromJSON({
            ...sourceNode.toJSON(),
            id: Utils.generateId(),
            x: sourceNode.x + 200,
            y: sourceNode.y
        });

        StateManager.addNode(newNode);
        const nodeEl = newNode.render();
        document.getElementById('canvas').appendChild(nodeEl);
        NodeManager.setupNodeEvents(nodeEl, newNode);

        // 尝试自动连接：找到源节点的输出端口和新节点的输入端口
        const sourceOutputs = sourceNode.outputs || [];
        const newInputs = newNode.inputs || [];

        if (sourceOutputs.length > 0 && newInputs.length > 0) {
            ConnectionManager.create(
                sourceNode,
                sourceOutputs[0].name,
                newNode,
                newInputs[0].name
            );
        }

        StateManager.selectNode(newNode);
        Utils.showNotification('已复制并连接节点', 'success');
    },

    // 重命名选中的节点/分组
    renameSelected() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length === 0) return;

        // 如果选中了一个分组，重命名分组
        if (selectedNodes.length === 1) {
            const group = StateManager.getNodeGroup(selectedNodes[0].id);
            if (group) {
                const newName = prompt('输入分组名称:', `分组 (${group.nodes.length})`);
                if (newName !== null) {
                    // 更新分组标题显示
                    const groupBox = document.querySelector(`[data-group-id="${group.id}"] .group-title`);
                    if (groupBox) {
                        groupBox.textContent = newName;
                    }
                    Utils.showNotification('分组已重命名', 'success');
                }
                return;
            }
        }

        // 否则重命名第一个节点
        const node = selectedNodes[0];
        const newName = prompt('输入节点名称:', node.title);
        if (newName !== null && newName.trim() !== '') {
            node.title = newName.trim();
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) {
                const titleEl = nodeEl.querySelector('.node-title');
                if (titleEl) titleEl.textContent = node.title;
            }
            StateManager.saveToHistory();
            Utils.showNotification('节点已重命名', 'success');
        }
    },

    // 折叠/展开节点
    toggleCollapse() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        selectedNodes.forEach(node => {
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) {
                nodeEl.classList.toggle('collapsed');
            }
        });

        Utils.showNotification(`已${selectedNodes[0] && document.getElementById(`node-${selectedNodes[0].id}`)?.classList.contains('collapsed') ? '折叠' : '展开'}节点`, 'info');
    },

    // 快速创建节点
    quickCreateNode(index) {
        const nodeTypes = Object.keys(NodeManager.nodeTypes);
        if (index < nodeTypes.length) {
            const type = nodeTypes[index];
            NodeManager.createNode(type);
        }
    }
};

window.ShortcutManager = ShortcutManager;

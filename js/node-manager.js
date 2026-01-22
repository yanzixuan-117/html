// 节点管理器
const NodeManager = {
    // 节点类型注册表
    nodeTypes: {
        data: {
            class: DataNode,
            name: '数据节点',
            description: '提供数据输入',
            color: '#007acc'
        },
        process: {
            class: ProcessNode,
            name: '处理节点',
            description: '处理和转换数据',
            color: '#f9826c'
        },
        output: {
            class: OutputNode,
            name: '输出节点',
            description: '输出结果',
            color: '#4caf50'
        },
        condition: {
            class: ConditionNode,
            name: '条件节点',
            description: '条件判断',
            color: '#ffeb3b'
        },
        loop: {
            class: LoopNode,
            name: '循环节点',
            description: '循环处理',
            color: '#9c27b0'
        }
    },

    // 创建节点
    createNode(type) {
        const NodeClass = this.nodeTypes[type]?.class;
        if (!NodeClass) {
            Utils.showNotification(`Unknown node type: ${type}`, 'error');
            return null;
        }

        // 计算可见画布区域的中心位置
        const state = StateManager.getState();
        const canvasWidth = window.innerWidth;
        const canvasHeight = window.innerHeight;

        // 考虑平移和缩放，将节点创建在视图中心
        const centerX = (canvasWidth / 2 - state.pan.x) / state.scale;
        const centerY = (canvasHeight / 2 - state.pan.y) / state.scale;

        // 添加一些随机偏移，避免节点完全重叠
        const randomOffsetX = (Math.random() - 0.5) * 100;
        const randomOffsetY = (Math.random() - 0.5) * 100;

        const node = new NodeClass({
            x: Math.max(0, centerX + randomOffsetX),
            y: Math.max(0, centerY + randomOffsetY)
        });

        StateManager.addNode(node);

        const nodeEl = node.render();
        document.getElementById('canvas').appendChild(nodeEl);
        this.setupNodeEvents(nodeEl, node);
        StateManager.selectNode(node);

        Utils.showNotification(`已创建 ${node.title}`, 'success');

        return node;
    },

    // 设置节点事件
    setupNodeEvents(nodeEl, node) {
        const header = nodeEl.querySelector('.node-header');

        // 节点点击事件 - Alt+左键断开连线
        nodeEl.addEventListener('click', (e) => {
            // 检查是否按下了Alt键
            if (e.altKey && e.button === 0) {
                e.stopPropagation();
                this.disconnectNode(node);
                return;
            }

            // Ctrl/Shift+点击添加到选择
            if (e.ctrlKey || e.shiftKey) {
                e.stopPropagation();
                StateManager.toggleNodeSelection(node);
                return;
            }

            // 普通点击 - 检查节点是否已选中
            const state = StateManager.getState();
            const isCurrentlySelected = state.selectedNodes.some(n => n.id === node.id) ||
                                          state.selectedNode?.id === node.id;

            if (isCurrentlySelected && state.selectedNodes.length > 1) {
                // 如果是多选中的一个，不改变选择状态
                e.stopPropagation();
                return;
            }

            // 如果是单个选中的节点，不改变选择状态
            if (state.selectedNode?.id === node.id) {
                e.stopPropagation();
                return;
            }
        });

        // 拖动节点
        header.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('node-delete')) return;

            const state = StateManager.getState();

            // 检查节点是否已在多选列表中
            const isInMultiSelection = state.selectedNodes.some(n => n.id === node.id);

            if (isInMultiSelection && state.selectedNodes.length > 1) {
                // 拖动多个选中的节点
                state.draggingNode = node;
                state.draggingNodes = [...state.selectedNodes];

                // 计算拖动偏移
                const rect = nodeEl.getBoundingClientRect();
                state.dragOffset = {
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top
                };

                // 保存所有选中节点的初始位置
                state.nodesInitialPositions = state.draggingNodes.map(n => ({
                    id: n.id,
                    x: n.x,
                    y: n.y
                }));

                e.stopPropagation();
            } else {
                // 拖动单个节点
                state.draggingNode = node;
                state.draggingNodes = null;

                const rect = nodeEl.getBoundingClientRect();
                state.dragOffset = {
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top
                };

                // 如果没有按Ctrl/Shift，选中当前节点（如果尚未选中）
                if (!e.ctrlKey && !e.shiftKey) {
                    const isSingleSelected = state.selectedNode?.id === node.id;
                    if (!isSingleSelected) {
                        StateManager.selectNode(node);
                    }
                }

                e.stopPropagation();
            }
        });

        // 删除按钮
        const deleteBtn = nodeEl.querySelector('.node-delete');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm(`删除节点 "${node.title}"?`)) {
                    StateManager.removeNode(node.id);
                    nodeEl.remove();
                    Utils.showNotification('节点已删除', 'info');
                }
            });
        }

        // 端口连接事件
        const ports = nodeEl.querySelectorAll('.port');
        ports.forEach(port => {
            port.addEventListener('mousedown', (e) => {
                const portType = port.dataset.type;
                const portName = port.dataset.port;

                if (portType === 'output') {
                    StateManager.getState().connectingFrom = {
                        node: node,
                        port: portName,
                        element: port
                    };
                }
                e.stopPropagation();
            });

            // 端口悬停效果
            port.addEventListener('mouseenter', () => {
                if (StateManager.getState().connectingFrom) {
                    const fromType = StateManager.getState().connectingFrom.element.dataset.type;
                    const toType = port.dataset.type;
                    if (fromType === toType) {
                        port.classList.add('incompatible');
                    }
                }
            });

            port.addEventListener('mouseleave', () => {
                port.classList.remove('incompatible');
            });
        });

        // 右键菜单
        nodeEl.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (window.ContextMenuManager) {
                ContextMenuManager.showNodeMenu(node, e.clientX, e.clientY);
            } else {
                // 降级到旧的菜单
                this.showContextMenu(e, node);
            }
        });
    },

    // 显示右键菜单
    showContextMenu(e, node) {
        const menu = document.getElementById('context-menu');
        menu.classList.remove('hidden');
        menu.style.left = `${e.clientX}px`;
        menu.style.top = `${e.clientY}px`;

        // 清除之前的事件监听
        const items = menu.querySelectorAll('.menu-item');
        items.forEach(item => {
            item.replaceWith(item.cloneNode(true));
        });

        // 添加新的事件监听
        const newItems = menu.querySelectorAll('.menu-item');
        newItems.forEach(item => {
            item.addEventListener('click', () => {
                const action = item.dataset.action;
                switch (action) {
                    case 'duplicate':
                        this.duplicateNode(node);
                        break;
                    case 'delete':
                        StateManager.removeNode(node.id);
                        document.getElementById(`node-${node.id}`)?.remove();
                        break;
                    case 'color':
                        this.changeNodeColor(node);
                        break;
                }
                menu.classList.add('hidden');
            });
        });
    },

    // 复制节点
    duplicateNode(node) {
        StateManager.copyNode(node.id);
        StateManager.pasteNode();
    },

    // 修改节点颜色
    changeNodeColor(node) {
        const colors = ['#007acc', '#f9826c', '#4caf50', '#ffeb3b', '#9c27b0', '#ff5722', '#00bcd4'];
        const currentIndex = colors.indexOf(node.color);
        const nextIndex = (currentIndex + 1) % colors.length;
        node.color = colors[nextIndex];

        const nodeEl = document.getElementById(`node-${node.id}`);
        if (nodeEl) {
            nodeEl.style.borderColor = node.color;
        }
    },

    // 获取节点列表
    getNodeList() {
        return Object.entries(this.nodeTypes).map(([type, config]) => ({
            type,
            name: config.name,
            description: config.description,
            color: config.color
        }));
    },

    // 搜索节点
    searchNodes(query) {
        if (!query) return this.getNodeList();

        const lowerQuery = query.toLowerCase();
        return this.getNodeList().filter(node =>
            node.name.toLowerCase().includes(lowerQuery) ||
            node.description.toLowerCase().includes(lowerQuery)
        );
    },

    // 断开节点的所有连接
    disconnectNode(node) {
        const state = StateManager.getState();
        const connectionsToRemove = state.connections.filter(
            c => c.from.node === node.id || c.to.node === node.id
        );

        if (connectionsToRemove.length === 0) {
            Utils.showNotification('该节点没有连接', 'info');
            return;
        }

        // 移除连接的DOM元素
        connectionsToRemove.forEach(conn => {
            conn.element?.remove();
            // 更新端口状态
            ConnectionManager.updatePortStatus(conn.from.node, conn.from.port, false);
            ConnectionManager.updatePortStatus(conn.to.node, conn.to.port, false);
        });

        // 从状态中移除连接
        state.connections = state.connections.filter(
            c => c.from.node !== node.id && c.to.node !== node.id
        );

        StateManager.saveToHistory();
        StateManager.updateStatusBar();
        Utils.showNotification(`已断开 ${connectionsToRemove.length} 条连接`, 'success');
    }
};

window.NodeManager = NodeManager;

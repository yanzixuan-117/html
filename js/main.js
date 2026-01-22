// 主程序
document.addEventListener('DOMContentLoaded', () => {
    // 初始化节点列表
    initNodePalette();

    // 初始化选择管理器
    SelectionManager.init();

    // 初始化分组管理器
    GroupManager.init();

    // 初始化快捷操作管理器
    ShortcutManager.init();

    // 初始化对齐管理器
    // AlignManager (通过快捷键或右键菜单调用)

    // 初始化右键菜单管理器
    ContextMenuManager.init();

    // 初始化缩放管理器
    ZoomManager.init();

    // 初始化快捷键
    initKeyboardShortcuts();

    // 初始化工具栏按钮
    initToolbar();

    // 初始化鼠标事件
    initMouseEvents();

    // 初始化右键菜单
    initContextMenu();

    // 初始化通知栏
    initNotification();

    // 保存初始状态
    StateManager.saveToHistory();

    // 更新小地图
    Minimap.render();

    console.log('Node Editor initialized');
});

// 初始化节点面板
function initNodePalette() {
    const nodeList = document.getElementById('node-list');
    const searchInput = document.getElementById('node-search');

    // 渲染节点列表
    function renderNodeList(nodes) {
        nodeList.innerHTML = nodes.map(node => `
            <div class="node-template" data-node-type="${node.type}">
                <div class="node-template-name" style="border-left: 3px solid ${node.color}; padding-left: 8px;">
                    ${node.name}
                </div>
                <div class="node-template-desc">${node.description}</div>
            </div>
        `).join('');

        // 添加点击事件
        nodeList.querySelectorAll('.node-template').forEach(template => {
            template.addEventListener('click', () => {
                const type = template.dataset.nodeType;
                NodeManager.createNode(type);
            });
        });
    }

    // 初始渲染
    renderNodeList(NodeManager.getNodeList());

    // 搜索功能
    searchInput.addEventListener('input', Utils.debounce((e) => {
        const query = e.target.value;
        const filtered = NodeManager.searchNodes(query);
        renderNodeList(filtered);
    }, 300));
}

// 初始化工具栏
function initToolbar() {
    // 节点创建按钮
    document.querySelectorAll('.tool-btn[data-node-type]').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.nodeType;
            NodeManager.createNode(type);
        });
    });
}

// 初始化鼠标事件
function initMouseEvents() {
    const container = document.getElementById('container');
    const state = StateManager.getState();

    // 鼠标按下事件
    container.addEventListener('mousedown', (e) => {
        // 中键按下 (button 1)
        if (e.button === 1) {
            e.preventDefault();
            state.isPanning = true;
            state.panStart = { x: e.clientX, y: e.clientY };
            container.style.cursor = 'grabbing';
            return false;
        }
    });

    // 鼠标移动
    document.addEventListener('mousemove', (e) => {
        // 拖动节点
        if (state.draggingNode) {
            const x = (e.clientX - state.dragOffset.x - state.pan.x) / state.scale;
            const y = (e.clientY - state.dragOffset.y - state.pan.y) / state.scale;

            state.draggingNode.x = x;
            state.draggingNode.y = y;

            const nodeEl = document.getElementById(`node-${state.draggingNode.id}`);
            if (nodeEl) {
                nodeEl.classList.add('dragging'); // 添加拖动样式
                nodeEl.style.left = x + 'px';
                nodeEl.style.top = y + 'px';
            }

            // 批量移动选中的节点
            if (state.draggingNodes && state.nodesInitialPositions) {
                const deltaX = x - state.nodesInitialPositions.find(p => p.id === state.draggingNode.id).x;
                const deltaY = y - state.nodesInitialPositions.find(p => p.id === state.draggingNode.id).y;

                state.draggingNodes.forEach(node => {
                    if (node.id === state.draggingNode.id) return; // 跳过主节点

                    const initialPos = state.nodesInitialPositions.find(p => p.id === node.id);
                    node.x = initialPos.x + deltaX;
                    node.y = initialPos.y + deltaY;

                    const el = document.getElementById(`node-${node.id}`);
                    if (el) {
                        el.classList.add('dragging');
                        el.style.left = node.x + 'px';
                        el.style.top = node.y + 'px';
                    }
                });

                // 更新分组框
                if (window.GroupManager) {
                    GroupManager.updateGroupBoxes();
                }
            }

            ConnectionManager.updateAllConnectionsImmediate(); // 拖动节点时立即更新

            // 检测附近的节点（智能连接）
            if (window.NodeEnhancements && NodeEnhancements.detectNearbyNodes) {
                NodeEnhancements.detectNearbyNodes(state.draggingNode);
            }

            Minimap.render();
        }

        // 拖动连接
        if (state.connectingFrom) {
            ConnectionManager.drawTempConnection(e);
        }

        // 平移画布（空格键或中键）
        if (state.isPanning) {
            const dx = e.clientX - state.panStart.x;
            const dy = e.clientY - state.panStart.y;
            state.pan.x += dx;
            state.pan.y += dy;
            state.panStart = { x: e.clientX, y: e.clientY };
            Minimap.updateTransform();
            ConnectionManager.updateAllConnections(); // 平移时使用节流更新
        }
    });

    // 鼠标释放
    document.addEventListener('mouseup', (e) => {
        // 中键释放
        if (e.button === 1) {
            e.preventDefault();
            state.isPanning = false;
            container.style.cursor = 'default';
            return false;
        }

        // 完成连接
        if (state.connectingFrom) {
            const target = e.target;

            if (target.classList.contains('port') && target.dataset.type === 'input') {
                const toNode = StateManager.getNode(target.dataset.node);
                if (toNode && toNode.id !== state.connectingFrom.node.id) {
                    ConnectionManager.create(
                        state.connectingFrom.node,
                        state.connectingFrom.port,
                        toNode,
                        target.dataset.port
                    );
                }
            }

            ConnectionManager.clearTempConnection();
            state.connectingFrom = null;
        }

        // 停止拖动节点
        if (state.draggingNode) {
            // 移除所有拖动节点的样式
            if (state.draggingNodes) {
                state.draggingNodes.forEach(node => {
                    const el = document.getElementById(`node-${node.id}`);
                    if (el) el.classList.remove('dragging');
                });
            } else {
                const nodeEl = document.getElementById(`node-${state.draggingNode.id}`);
                if (nodeEl) nodeEl.classList.remove('dragging');
            }

            // 注意：快速连接逻辑已经在 node-enhancements.js 的 mouseup 事件中独立处理
            // 不需要在这里调用

            StateManager.saveToHistory();
            state.draggingNode = null;
            state.draggingNodes = null;
            state.nodesInitialPositions = null;
        }
    });

    // 阻止中键默认行为（滚动）
    container.addEventListener('contextmenu', (e) => {
        // 只允许在节点上触发右键菜单
        if (!e.target.closest('.node')) {
            e.preventDefault();
        }
    });

    // 鼠标滚轮缩放（以鼠标位置为中心）
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();

        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // 计算缩放前的世界坐标
        const worldX = (mouseX - state.pan.x) / state.scale;
        const worldY = (mouseY - state.pan.y) / state.scale;

        // 计算新缩放比例
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        const newScale = Math.max(0.1, Math.min(3, state.scale * delta));

        // 调整 pan 使缩放以鼠标位置为中心
        state.pan.x = mouseX - worldX * newScale;
        state.pan.y = mouseY - worldY * newScale;
        state.scale = newScale;

        Minimap.updateTransform();
    }, { passive: false });

    // 点击空白处取消选择
    canvas.addEventListener('click', (e) => {
        if (e.target === canvas) {
            const state = StateManager.getState();
            // 只有在不是框选操作、没有待清除标志、且框选未完成时才清除选择
            if (!state.isBoxSelecting && !state.pendingClearSelection) {
                // 检查是否刚刚完成框选
                if (window.SelectionManager && window.SelectionManager.boxSelectionCompleted) {
                    return; // 刚完成框选，不清除选择
                }
                StateManager.clearSelection();
            }
            // 重置待清除标志
            state.pendingClearSelection = false;
        }
    });

    // 双击画布重置视图
    canvas.addEventListener('dblclick', (e) => {
        if (e.target === canvas) {
            state.scale = 1;
            state.pan = { x: 0, y: 0 };
            Minimap.updateTransform();
            Utils.showNotification('视图已重置', 'info');
        }
    });
}

// 初始化快捷键
function initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        const state = StateManager.getState();
        const canvas = document.getElementById('canvas');

        // 空格键平移
        if (e.code === 'Space' && !e.repeat) {
            e.preventDefault();
            state.isPanning = true;
            state.panStart = { x: e.clientX, y: e.clientY };
            canvas.style.cursor = 'grab';
        }

        // 删除
        if (e.code === 'Delete' && state.selectedNode) {
            e.preventDefault();
            StateManager.removeNode(state.selectedNode.id);
            document.getElementById(`node-${state.selectedNode.id}`)?.remove();
        }

        // Ctrl+Z 撤销
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
            e.preventDefault();
            StateManager.undo();
        }

        // Ctrl+Y 重做
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
            e.preventDefault();
            StateManager.redo();
        }

        // Ctrl+S 保存
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
            e.preventDefault();
            FileManager.saveWorkflow();
        }

        // Ctrl+O 打开
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyO') {
            e.preventDefault();
            document.getElementById('btn-load').click();
        }

        // Ctrl+C 复制
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyC' && state.selectedNode) {
            e.preventDefault();
            StateManager.copyNode(state.selectedNode.id);
        }

        // Ctrl+V 粘贴
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyV') {
            e.preventDefault();
            StateManager.pasteNode();
        }

        // Ctrl+D 快速复制
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD' && state.selectedNode) {
            e.preventDefault();
            NodeManager.duplicateNode(state.selectedNode);
        }

        // Ctrl+A 全选
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyA') {
            e.preventDefault();
            StateManager.selectNodes([...StateManager.getState().nodes]);
            Utils.showNotification(`已全选 ${StateManager.getState().nodes.length} 个节点`, 'info');
        }

        // Alt+G 打组/取消打组（在GroupManager中处理）
        if (e.altKey && e.code === 'KeyG') {
            // 已在GroupManager中处理
        }

        // Delete 删除选中的多个节点
        if (e.code === 'Delete' && state.selectedNodes.length > 0) {
            e.preventDefault();
            state.selectedNodes.forEach(node => {
                StateManager.removeNode(node.id);
                document.getElementById(`node-${node.id}`)?.remove();
            });
            StateManager.clearSelection();
        }

        // F 搜索
        if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            document.getElementById('node-search').focus();
        }

        // R 运行
        if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            WorkflowExecutor.execute();
        }
    });

    document.addEventListener('keyup', (e) => {
        const state = StateManager.getState();
        const canvas = document.getElementById('canvas');

        if (e.code === 'Space') {
            state.isPanning = false;
            canvas.style.cursor = 'grab';
        }
    });
}

// 初始化右键菜单
function initContextMenu() {
    const menu = document.getElementById('context-menu');

    // 点击其他地方关闭菜单
    document.addEventListener('click', () => {
        menu.classList.add('hidden');
    });
}

// 初始化通知栏
function initNotification() {
    const notification = document.getElementById('notification');
    const closeBtn = notification.querySelector('.notification-close');

    // 检查是否已显示过通知
    const hasSeenNotification = localStorage.getItem('nodeEditor_notification_shown');

    if (!hasSeenNotification) {
        // 延迟显示通知
        setTimeout(() => {
            notification.classList.remove('hidden');
        }, 1000);
    }

    // 关闭按钮
    closeBtn.addEventListener('click', () => {
        notification.classList.add('hidden');
        localStorage.setItem('nodeEditor_notification_shown', 'true');
    });

    // 5秒后自动关闭
    setTimeout(() => {
        notification.classList.add('hidden');
        if (!hasSeenNotification) {
            localStorage.setItem('nodeEditor_notification_shown', 'true');
        }
    }, 8000);
}

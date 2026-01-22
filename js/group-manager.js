// 分组管理器 - 处理节点打组功能
const GroupManager = {
    // 初始化
    init() {
        this.initShortcuts();
        this.renderGroups();
    },

    // 初始化快捷键
    initShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Alt+G 打组/取消打组
            if (e.altKey && e.code === 'KeyG') {
                e.preventDefault();
                this.toggleGroup();
            }
        });
    },

    // 切换分组状态
    toggleGroup() {
        const state = StateManager.getState();

        // 确保使用 selectedNodes（多选）
        let selectedNodes = state.selectedNodes;

        // 如果只有单选，尝试转换为多选
        if (selectedNodes.length === 0 && state.selectedNode) {
            selectedNodes = [state.selectedNode];
        }

        if (selectedNodes.length === 0) {
            Utils.showNotification('请先选择要打组的节点', 'warning');
            return;
        }

        // 检查选中的节点是否已经在同一个分组中
        const commonGroup = this.findCommonGroup(selectedNodes);

        if (commonGroup) {
            // 取消打组
            this.ungroup(commonGroup.id);
            Utils.showNotification('已取消分组', 'success');
        } else {
            // 创建分组
            this.groupNodes(selectedNodes);
            Utils.showNotification(`已创建分组 (${selectedNodes.length} 个节点)`, 'success');
        }
    },

    // 查找选中节点的公共分组
    findCommonGroup(nodes) {
        const state = StateManager.getState();

        if (nodes.length === 0) return null;

        // 检查是否有任何节点已经在某个分组中
        const nodeGroups = nodes.map(node => {
            return state.groups.find(g => g.nodes.includes(node.id));
        }).filter(g => g !== undefined);

        if (nodeGroups.length === 0) {
            // 所有节点都没有分组
            return null;
        }

        // 获取唯一的分组
        const uniqueGroups = [...new Set(nodeGroups)];

        if (uniqueGroups.length === 1) {
            // 所有节点都在同一个分组中
            return uniqueGroups[0];
        }

        // 节点分散在不同的分组中，或者部分有分组部分没有
        // 这种情况下应该取消打组，然后重新打组
        return null;
    },

    // 将节点打组
    groupNodes(nodes) {
        const nodeIds = nodes.map(n => n.id);

        // 如果某些节点已经在其他分组中，先移除
        const state = StateManager.getState();
        state.groups = state.groups.filter(group => {
            const remainingNodes = group.nodes.filter(id => !nodeIds.includes(id));
            if (remainingNodes.length < group.nodes.length) {
                // 有些节点被移除了，更新分组
                if (remainingNodes.length > 0) {
                    group.nodes = remainingNodes;
                    return true;
                } else {
                    // 分组空了，删除它
                    return false;
                }
            }
            return true;
        });

        // 创建新分组
        const group = StateManager.createGroup(nodeIds);
        StateManager.saveToHistory(); // 保存到历史记录
        this.renderGroups();
    },

    // 取消分组
    ungroup(groupId) {
        StateManager.removeGroup(groupId);
        StateManager.saveToHistory(); // 保存到历史记录
        this.renderGroups();
    },

    // 渲染分组可视化
    renderGroups() {
        const state = StateManager.getState();

        // 移除旧的分组框
        document.querySelectorAll('.group-box').forEach(el => el.remove());

        // 为每个分组创建视觉框
        state.groups.forEach(group => {
            if (group.nodes.length === 0) return;

            // 获取分组中所有节点的边界
            const nodeElements = group.nodes
                .map(nodeId => document.getElementById(`node-${nodeId}`))
                .filter(el => el !== null);

            if (nodeElements.length === 0) return;

            // 计算边界
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

            nodeElements.forEach(el => {
                const x = parseFloat(el.style.left);
                const y = parseFloat(el.style.top);
                const width = el.offsetWidth;
                const height = el.offsetHeight;

                minX = Math.min(minX, x);
                minY = Math.min(minY, y);
                maxX = Math.max(maxX, x + width);
                maxY = Math.max(maxY, y + height);
            });

            // 创建分组框
            const groupBox = document.createElement('div');
            groupBox.className = 'group-box';
            groupBox.dataset.groupId = group.id;
            groupBox.style.left = (minX - 20) + 'px';
            groupBox.style.top = (minY - 40) + 'px';
            groupBox.style.width = (maxX - minX + 40) + 'px';
            groupBox.style.height = (maxY - minY + 60) + 'px';
            groupBox.style.borderColor = group.color;
            groupBox.style.backgroundColor = group.color + '10';
            groupBox.style.pointerEvents = 'auto'; // 启用交互

            // 添加分组标题
            const title = document.createElement('div');
            title.className = 'group-title';
            title.style.backgroundColor = group.color;
            title.textContent = `分组 (${group.nodes.length})`;
            title.style.pointerEvents = 'auto'; // 标题也可点击
            groupBox.appendChild(title);

            // 添加点击事件 - 选中分组内的所有节点
            groupBox.addEventListener('click', (e) => {
                e.stopPropagation();
                this.selectGroupNodes(group.id);
            });

            // 添加拖动事件
            this.setupGroupDrag(groupBox, group);

            document.getElementById('canvas').appendChild(groupBox);
        });
    },

    // 选中分组内的所有节点
    selectGroupNodes(groupId) {
        const state = StateManager.getState();
        const group = state.groups.find(g => g.id === groupId);

        if (!group) return;

        const groupNodes = group.nodes
            .map(nodeId => StateManager.getNode(nodeId))
            .filter(node => node !== null);

        if (groupNodes.length > 0) {
            StateManager.selectNodes(groupNodes);
            Utils.showNotification(`已选中分组内的 ${groupNodes.length} 个节点`, 'info');
        }
    },

    // 设置分组框的拖动
    setupGroupDrag(groupBox, group) {
        let isDragging = false;
        let startX, startY;
        let nodesInitialPositions = [];

        groupBox.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return; // 只响应左键
            e.stopPropagation();

            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;

            // 保存分组内所有节点的初始位置
            const state = StateManager.getState();
            nodesInitialPositions = group.nodes
                .map(nodeId => {
                    const node = StateManager.getNode(nodeId);
                    if (node) {
                        return { id: node.id, x: node.x, y: node.y };
                    }
                    return null;
                })
                .filter(pos => pos !== null);

            groupBox.style.cursor = 'grabbing';
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;

            const deltaX = (e.clientX - startX) / StateManager.getState().scale;
            const deltaY = (e.clientY - startY) / StateManager.getState().scale;

            // 移动分组内的所有节点
            nodesInitialPositions.forEach(initialPos => {
                const node = StateManager.getNode(initialPos.id);
                if (node) {
                    node.x = initialPos.x + deltaX;
                    node.y = initialPos.y + deltaY;

                    const nodeEl = document.getElementById(`node-${node.id}`);
                    if (nodeEl) {
                        nodeEl.classList.add('dragging');
                        nodeEl.style.left = node.x + 'px';
                        nodeEl.style.top = node.y + 'px';
                    }
                }
            });

            // 更新连接线
            ConnectionManager.updateAllConnectionsImmediate();

            // 更新分组框位置
            this.updateGroupBoxes();

            // 更新小地图
            Minimap.render();
        });

        document.addEventListener('mouseup', (e) => {
            if (isDragging) {
                isDragging = false;

                // 移除拖动样式
                group.nodes.forEach(nodeId => {
                    const nodeEl = document.getElementById(`node-${nodeId}`);
                    if (nodeEl) nodeEl.classList.remove('dragging');
                });

                groupBox.style.cursor = 'default';

                // 保存到历史记录
                StateManager.saveToHistory();
            }
        });
    },

    // 更新分组框位置（在节点移动时调用）
    updateGroupBoxes() {
        this.renderGroups();
    }
};

window.GroupManager = GroupManager;

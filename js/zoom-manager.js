// 视图和缩放管理器
const ZoomManager = {
    init() {
        this.initShortcuts();
    },

    initShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+0 重置视图
            if ((e.ctrlKey || e.metaKey) && e.code === 'Digit0') {
                e.preventDefault();
                this.resetView();
            }

            // Ctrl++ 放大
            if ((e.ctrlKey || e.metaKey) && e.code === 'Equal' && !e.shiftKey) {
                e.preventDefault();
                this.zoomIn();
            }

            // Ctrl+- 缩小
            if ((e.ctrlKey || e.metaKey) && e.code === 'Minus') {
                e.preventDefault();
                this.zoomOut();
            }

            // Ctrl+Shift+= 放大
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'Equal') {
                e.preventDefault();
                this.zoomIn();
            }

            // Ctrl+9 适应画布
            if ((e.ctrlKey || e.metaKey) && e.code === 'Digit9') {
                e.preventDefault();
                this.fitToCanvas();
            }

            // Ctrl+8 适应选区
            if ((e.ctrlKey || e.metaKey) && e.code === 'Digit8') {
                e.preventDefault();
                this.fitToSelection();
            }
        });
    },

    // 重置视图
    resetView() {
        const state = StateManager.getState();
        state.scale = 1;
        state.pan = { x: 0, y: 0 };
        Minimap.updateTransform();
        ConnectionManager.updateAllConnections();
        Utils.showNotification('视图已重置', 'info');
    },

    // 放大
    zoomIn() {
        const state = StateManager.getState();
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;

        const worldX = (centerX - state.pan.x) / state.scale;
        const worldY = (centerY - state.pan.y) / state.scale;

        state.scale = Math.min(3, state.scale * 1.2);

        state.pan.x = centerX - worldX * state.scale;
        state.pan.y = centerY - worldY * state.scale;

        Minimap.updateTransform();
        ConnectionManager.updateAllConnections();
        Utils.showNotification(`缩放: ${Math.round(state.scale * 100)}%`, 'info');
    },

    // 缩小
    zoomOut() {
        const state = StateManager.getState();
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;

        const worldX = (centerX - state.pan.x) / state.scale;
        const worldY = (centerY - state.pan.y) / state.scale;

        state.scale = Math.max(0.1, state.scale / 1.2);

        state.pan.x = centerX - worldX * state.scale;
        state.pan.y = centerY - worldY * state.scale;

        Minimap.updateTransform();
        ConnectionManager.updateAllConnections();
        Utils.showNotification(`缩放: ${Math.round(state.scale * 100)}%`, 'info');
    },

    // 适应画布
    fitToCanvas() {
        const state = StateManager.getState();
        const nodes = state.nodes;

        if (nodes.length === 0) {
            this.resetView();
            return;
        }

        // 计算所有节点的边界
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

        nodes.forEach(node => {
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) {
                const width = nodeEl.offsetWidth;
                const height = nodeEl.offsetHeight;
                minX = Math.min(minX, node.x);
                minY = Math.min(minY, node.y);
                maxX = Math.max(maxX, node.x + width);
                maxY = Math.max(maxY, node.y + height);
            }
        });

        const contentWidth = maxX - minX;
        const contentHeight = maxY - minY;
        const padding = 50;

        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        const scaleX = (viewportWidth - padding * 2) / contentWidth;
        const scaleY = (viewportHeight - padding * 2) / contentHeight;
        const newScale = Math.min(scaleX, scaleY, 1); // 不超过100%

        state.scale = Math.max(0.1, Math.min(3, newScale));

        // 居中显示
        const contentCenterX = (minX + maxX) / 2;
        const contentCenterY = (minY + maxY) / 2;

        state.pan.x = viewportWidth / 2 - contentCenterX * state.scale;
        state.pan.y = viewportHeight / 2 - contentCenterY * state.scale;

        Minimap.updateTransform();
        ConnectionManager.updateAllConnections();
        Utils.showNotification(`已适应画布 (${Math.round(state.scale * 100)}%)`, 'success');
    },

    // 适应选区
    fitToSelection() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length === 0) {
            Utils.showNotification('请先选择节点', 'warning');
            return;
        }

        if (selectedNodes.length === 1) {
            // 单个节点，居中显示
            const node = selectedNodes[0];
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (!nodeEl) return;

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;

            const nodeCenterX = node.x + nodeEl.offsetWidth / 2;
            const nodeCenterY = node.y + nodeEl.offsetHeight / 2;

            state.scale = 1;
            state.pan.x = viewportWidth / 2 - nodeCenterX;
            state.pan.y = viewportHeight / 2 - nodeCenterY;
        } else {
            // 多个节点，计算边界
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

            selectedNodes.forEach(node => {
                const nodeEl = document.getElementById(`node-${node.id}`);
                if (nodeEl) {
                    const width = nodeEl.offsetWidth;
                    const height = nodeEl.offsetHeight;
                    minX = Math.min(minX, node.x);
                    minY = Math.min(minY, node.y);
                    maxX = Math.max(maxX, node.x + width);
                    maxY = Math.max(maxY, node.y + height);
                }
            });

            const contentWidth = maxX - minX;
            const contentHeight = maxY - minY;
            const padding = 50;

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;

            const scaleX = (viewportWidth - padding * 2) / contentWidth;
            const scaleY = (viewportHeight - padding * 2) / contentHeight;
            const newScale = Math.min(scaleX, scaleY, 1);

            state.scale = Math.max(0.1, Math.min(3, newScale));

            const contentCenterX = (minX + maxX) / 2;
            const contentCenterY = (minY + maxY) / 2;

            state.pan.x = viewportWidth / 2 - contentCenterX * state.scale;
            state.pan.y = viewportHeight / 2 - contentCenterY * state.scale;
        }

        Minimap.updateTransform();
        ConnectionManager.updateAllConnections();
        Utils.showNotification(`已适应选区 (${Math.round(state.scale * 100)}%)`, 'success');
    },

    // 缩放到指定比例
    zoomTo(scale) {
        const state = StateManager.getState();
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;

        const worldX = (centerX - state.pan.x) / state.scale;
        const worldY = (centerY - state.pan.y) / state.scale;

        state.scale = Math.max(0.1, Math.min(3, scale));

        state.pan.x = centerX - worldX * state.scale;
        state.pan.y = centerY - worldY * state.scale;

        Minimap.updateTransform();
        ConnectionManager.updateAllConnections();
    },

    // 平移到指定位置
    panTo(x, y) {
        const state = StateManager.getState();
        state.pan.x = x;
        state.pan.y = y;
        Minimap.updateTransform();
        ConnectionManager.updateAllConnections();
    }
};

window.ZoomManager = ZoomManager;

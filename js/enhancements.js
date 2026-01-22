// 增强功能
document.addEventListener('DOMContentLoaded', () => {
    // 自动保存功能
    const AUTO_SAVE_INTERVAL = 60000; // 1分钟
    let autoSaveTimer;

    function startAutoSave() {
        autoSaveTimer = setInterval(() => {
            const state = StateManager.getState();
            if (state.nodes.length > 0) {
                localStorage.setItem('node-editor-autosave', JSON.stringify({
                    nodes: state.nodes.map(n => n.toJSON()),
                    connections: state.connections.map(c => ({
                        from: c.from,
                        to: c.to
                    })),
                    viewport: {
                        scale: state.scale,
                        pan: state.pan
                    }
                }));
                console.log('Auto-saved');
            }
        }, AUTO_SAVE_INTERVAL);
    }

    function loadAutoSave() {
        const autosave = localStorage.getItem('node-editor-autosave');
        if (autosave) {
            try {
                const data = JSON.parse(autosave);
                // 提示用户是否恢复
                if (confirm('检测到自动保存的工作流，是否恢复？')) {
                    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
                    const file = new File([blob], 'autosave.json', { type: 'application/json' });
                    FileManager.loadWorkflow(file);
                }
            } catch (e) {
                console.error('Failed to load autosave:', e);
            }
        }
    }

    // 节点对齐功能
    function alignNodes(alignment) {
        const state = StateManager.getState();
        const selectedNodes = state.nodes.filter(node => {
            const nodeEl = document.getElementById(`node-${node.id}`);
            return nodeEl && nodeEl.classList.contains('selected');
        });

        if (selectedNodes.length < 2) {
            Utils.showNotification('请至少选择2个节点', 'warning');
            return;
        }

        switch (alignment) {
            case 'left':
                {
                    const minX = Math.min(...selectedNodes.map(n => n.x));
                    selectedNodes.forEach(node => {
                        node.x = minX;
                        const nodeEl = document.getElementById(`node-${node.id}`);
                        if (nodeEl) nodeEl.style.left = minX + 'px';
                    });
                }
                break;
            case 'right':
                {
                    const maxX = Math.max(...selectedNodes.map(n => n.x + 200));
                    selectedNodes.forEach(node => {
                        node.x = maxX - 200;
                        const nodeEl = document.getElementById(`node-${node.id}`);
                        if (nodeEl) nodeEl.style.left = node.x + 'px';
                    });
                }
                break;
            case 'top':
                {
                    const minY = Math.min(...selectedNodes.map(n => n.y));
                    selectedNodes.forEach(node => {
                        node.y = minY;
                        const nodeEl = document.getElementById(`node-${node.id}`);
                        if (nodeEl) nodeEl.style.top = minY + 'px';
                    });
                }
                break;
            case 'bottom':
                {
                    const maxY = Math.max(...selectedNodes.map(n => n.y + 60));
                    selectedNodes.forEach(node => {
                        node.y = maxY - 60;
                        const nodeEl = document.getElementById(`node-${node.id}`);
                        if (nodeEl) nodeEl.style.top = node.y + 'px';
                    });
                }
                break;
            case 'horizontal':
                {
                    const avgY = selectedNodes.reduce((sum, n) => sum + n.y, 0) / selectedNodes.length;
                    selectedNodes.forEach(node => {
                        node.y = avgY;
                        const nodeEl = document.getElementById(`node-${node.id}`);
                        if (nodeEl) nodeEl.style.top = avgY + 'px';
                    });
                }
                break;
            case 'vertical':
                {
                    const avgX = selectedNodes.reduce((sum, n) => sum + n.x, 0) / selectedNodes.length;
                    selectedNodes.forEach(node => {
                        node.x = avgX;
                        const nodeEl = document.getElementById(`node-${node.id}`);
                        if (nodeEl) nodeEl.style.left = avgX + 'px';
                    });
                }
                break;
        }

        ConnectionManager.updateAllConnections();
        StateManager.saveToHistory();
        Utils.showNotification('节点已对齐', 'success');
    }

    // 缩放适应
    function fitToView() {
        const state = StateManager.getState();
        const nodes = state.nodes;

        if (nodes.length === 0) return;

        const padding = 100;
        const minX = Math.min(...nodes.map(n => n.x)) - padding;
        const maxX = Math.max(...nodes.map(n => n.x + 200)) + padding;
        const minY = Math.min(...nodes.map(n => n.y)) - padding;
        const maxY = Math.max(...nodes.map(n => n.y + 60)) + padding;

        const canvasWidth = window.innerWidth;
        const canvasHeight = window.innerHeight;

        const contentWidth = maxX - minX;
        const contentHeight = maxY - minY;

        const scaleX = canvasWidth / contentWidth;
        const scaleY = canvasHeight / contentHeight;
        const newScale = Math.min(scaleX, scaleY, 1);

        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;

        state.scale = newScale;
        state.pan.x = canvasWidth / 2 - centerX * newScale;
        state.pan.y = canvasHeight / 2 - centerY * newScale;

        Minimap.updateTransform();
        Utils.showNotification('已适应视图', 'info');
    }

    // 添加缩放适应按钮到工具栏
    function addZoomButtons() {
        const toolbar = document.getElementById('toolbar');

        const zoomButtons = document.createElement('div');
        zoomButtons.style.cssText = `
            display: flex;
            gap: 4px;
            margin-left: 8px;
        `;

        const buttons = [
            { text: '➕', action: () => zoomIn(), title: '放大' },
            { text: '➖', action: () => zoomOut(), title: '缩小' },
            { text: '🎯', action: () => fitToView(), title: '适应视图' },
            { text: '🔄', action: () => resetView(), title: '重置视图' }
        ];

        buttons.forEach(btn => {
            const button = document.createElement('button');
            button.className = 'tool-btn';
            button.textContent = btn.text;
            button.title = btn.title;
            button.style.cssText = 'padding: 8px 12px;';
            button.addEventListener('click', btn.action);
            zoomButtons.appendChild(button);
        });

        toolbar.appendChild(zoomButtons);
    }

    function zoomIn() {
        const state = StateManager.getState();
        state.scale = Math.min(3, state.scale * 1.2);
        Minimap.updateTransform();
    }

    function zoomOut() {
        const state = StateManager.getState();
        state.scale = Math.max(0.1, state.scale / 1.2);
        Minimap.updateTransform();
    }

    function resetView() {
        const state = StateManager.getState();
        state.scale = 1;
        state.pan = { x: 0, y: 0 };
        Minimap.updateTransform();
        Utils.showNotification('视图已重置', 'info');
    }

    // 导出增强功能到全局
    window.NodeEditorEnhancements = {
        alignNodes,
        fitToView,
        startAutoSave,
        loadAutoSave
    };

    // 初始化
    startAutoSave();
    addZoomButtons();

    // 页面加载时检查自动保存
    setTimeout(loadAutoSave, 1000);
});

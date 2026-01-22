// 文件管理器
const FileManager = {
    // 保存工作流
    saveWorkflow() {
        const state = StateManager.getState();
        const workflow = {
            version: '1.0.0',
            timestamp: new Date().toISOString(),
            nodes: state.nodes.map(n => n.toJSON()),
            connections: state.connections.map(c => ({
                from: c.from,
                to: c.to
            })),
            viewport: {
                scale: state.scale,
                pan: state.pan
            }
        };

        const json = JSON.stringify(workflow, null, 2);
        const filename = `workflow-${Date.now()}.json`;
        Utils.downloadFile(json, filename);

        Utils.showNotification('工作流已保存', 'success');
    },

    // 加载工作流
    async loadWorkflow(file) {
        try {
            const json = await Utils.readFile(file);
            const workflow = JSON.parse(json);

            // 清空当前画布
            StateManager.clear();

            // 恢复视口
            if (workflow.viewport) {
                const state = StateManager.getState();
                state.scale = workflow.viewport.scale;
                state.pan = workflow.viewport.pan;
                Minimap.updateTransform();
            }

            // 重建节点
            workflow.nodes.forEach(nodeData => {
                const NodeClass = StateManager.getNodeClass(nodeData.type);
                const node = NodeClass.fromJSON(nodeData);
                StateManager.addNode(node);

                const nodeEl = node.render();
                document.getElementById('canvas').appendChild(nodeEl);
                NodeManager.setupNodeEvents(nodeEl, node);
            });

            // 重建连接
            workflow.connections.forEach(connData => {
                const fromNode = StateManager.getNode(connData.from.node);
                const toNode = StateManager.getNode(connData.to.node);
                if (fromNode && toNode) {
                    ConnectionManager.create(fromNode, connData.from.port, toNode, connData.to.port);
                }
            });

            // 加载完成后保存历史状态
            StateManager.saveToHistory();

            Utils.showNotification('工作流已加载', 'success');
        } catch (error) {
            console.error('Failed to load workflow:', error);
            Utils.showNotification('加载工作流失败: ' + error.message, 'error');
        }
    },

    // 导出为图片
    exportToImage() {
        const canvas = document.getElementById('canvas');
        const connections = document.getElementById('connections');

        // 使用 html2canvas 或类似库导出
        Utils.showNotification('图片导出功能需要额外的库支持', 'info');
    }
};

// 设置文件输入
document.addEventListener('DOMContentLoaded', () => {
    // 创建隐藏的文件输入
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            FileManager.loadWorkflow(file);
        }
        fileInput.value = '';
    });

    // 绑定加载按钮
    document.getElementById('btn-load').addEventListener('click', () => {
        fileInput.click();
    });

    // 绑定保存按钮
    document.getElementById('btn-save').addEventListener('click', () => {
        FileManager.saveWorkflow();
    });
});

window.FileManager = FileManager;

// 工作流执行器
const WorkflowExecutor = {
    async execute() {
        const state = StateManager.getState();
        const nodes = state.nodes;
        const connections = state.connections;

        if (nodes.length === 0) {
            Utils.showNotification('没有可执行的节点', 'warning');
            return;
        }

        Utils.showNotification('开始执行工作流...', 'info');
        document.getElementById('status-text').textContent = '运行中...';

        try {
            // 构建执行图
            const executionGraph = this.buildExecutionGraph(nodes, connections);

            // 找到起始节点（没有输入的节点）
            const startNodes = nodes.filter(node =>
                !connections.some(c => c.to.node === node.id)
            );

            // 执行工作流
            const results = await this.executeNodes(startNodes, executionGraph);

            document.getElementById('status-text').textContent = '执行完成';
            Utils.showNotification('工作流执行完成', 'success');

            return results;
        } catch (error) {
            console.error('Workflow execution error:', error);
            document.getElementById('status-text').textContent = '执行错误';
            Utils.showNotification(`执行错误: ${error.message}`, 'error');
        }
    },

    buildExecutionGraph(nodes, connections) {
        const graph = {};

        nodes.forEach(node => {
            graph[node.id] = {
                node,
                inputs: [],
                outputs: []
            };
        });

        connections.forEach(conn => {
            graph[conn.to.node].inputs.push({
                fromNode: conn.from.node,
                fromPort: conn.from.port,
                toPort: conn.to.port
            });
            graph[conn.from.node].outputs.push({
                toNode: conn.to.node,
                fromPort: conn.from.port,
                toPort: conn.to.port
            });
        });

        return graph;
    },

    async executeNodes(nodes, graph, context = {}) {
        const results = [];

        for (const node of nodes) {
            try {
                // 收集输入数据
                const inputs = {};
                const nodeData = graph[node.id];

                if (nodeData && nodeData.inputs.length > 0) {
                    for (const input of nodeData.inputs) {
                        const fromResult = context[input.fromNode];
                        if (fromResult && fromResult[input.fromPort] !== undefined) {
                            inputs[input.toPort] = fromResult[input.fromPort];
                        }
                    }
                }

                // 执行节点
                const result = await node.execute(inputs);
                context[node.id] = result;
                results.push({ node, result });

                // 执行下游节点
                const downstreamNodes = nodeData.outputs.map(output => {
                    const downstreamNode = graph[output.toNode].node;
                    return downstreamNode;
                });

                if (downstreamNodes.length > 0) {
                    await this.executeNodes(downstreamNodes, graph, context);
                }
            } catch (error) {
                node.setStatus('error');
                throw error;
            }
        }

        return results;
    }
};

// 初始化工作流执行器
document.addEventListener('DOMContentLoaded', () => {
    // 绑定运行按钮
    document.getElementById('btn-run').addEventListener('click', () => {
        WorkflowExecutor.execute();
    });
});

window.WorkflowExecutor = WorkflowExecutor;

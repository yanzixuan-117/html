// 节点增强功能 - 快速连接模式
const NodeEnhancements = {
    // 配置
    config: {
        snapDistance: 400, // 感应距离（像素）- 增大以确保能检测到
        enabled: true
    },

    // 状态
    modifierPressed: false,
    nearestNode: null,

    // 初始化
    init() {
        this.setupModifierKey();
        this.setupProximityDetection();
    },

    // 设置修饰键监听
    setupModifierKey() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Shift' || e.key === 'Control') {
                this.modifierPressed = true;
            }
        });

        document.addEventListener('keyup', (e) => {
            if (e.key === 'Shift' || e.key === 'Control') {
                this.modifierPressed = false;
                this.clearHints();
                this.nearestNode = null;
            }
        });
    },

    // 设置近距离检测
    setupProximityDetection() {
        const state = StateManager.getState();

        // 保存当前正在拖动的节点和最近节点
        let lastDraggingNode = null;
        let lastNearestNode = null;

        // 鼠标移动时检测
        document.addEventListener('mousemove', (e) => {
            if (state.draggingNode && this.config.enabled && this.modifierPressed) {
                this.detectNearbyNodes(state.draggingNode);
                lastDraggingNode = state.draggingNode;
                lastNearestNode = this.nearestNode;
            } else if (!this.modifierPressed) {
                this.clearHints();
                this.nearestNode = null;
                lastDraggingNode = null;
                lastNearestNode = null;
            }
        });

        // 鼠标释放时尝试连接（使用捕获阶段，优先于 main.js 执行）
        document.addEventListener('mouseup', (e) => {
            if (lastDraggingNode && this.config.enabled && this.modifierPressed && lastNearestNode) {
                console.log('[QuickConnect] 触发连接');
                this.tryQuickConnect(lastDraggingNode, lastNearestNode);
            }
            this.clearHints();
            this.nearestNode = null;
            lastDraggingNode = null;
            lastNearestNode = null;
        }, true); // 使用捕获阶段
    },

    // 清除视觉提示
    clearHints() {
        document.querySelectorAll('.node.proximity-hint').forEach(el => {
            el.classList.remove('proximity-hint');
        });
        document.querySelectorAll('.connection-hint').forEach(el => el.remove());
    },

    // 检测附近的节点
    detectNearbyNodes(draggingNode) {
        const state = StateManager.getState();
        const draggingEl = document.getElementById(`node-${draggingNode.id}`);
        if (!draggingEl) return;

        const draggingCenterX = draggingNode.x + draggingEl.offsetWidth / 2;
        const draggingCenterY = draggingNode.y + draggingEl.offsetHeight / 2;

        this.nearestNode = null;
        let minDistance = Infinity;

        this.clearHints();

        // 遍历所有其他节点，找到最近的
        state.nodes.forEach(node => {
            if (node.id === draggingNode.id) return;

            const nodeEl = document.getElementById(`node-${node.id}`);
            if (!nodeEl) return;

            const centerX = node.x + nodeEl.offsetWidth / 2;
            const centerY = node.y + nodeEl.offsetHeight / 2;

            // 计算中心点距离
            const distance = Math.sqrt(
                Math.pow(draggingCenterX - centerX, 2) +
                Math.pow(draggingCenterY - centerY, 2)
            );

            // 找到最近的节点
            if (distance < minDistance) {
                minDistance = distance;
                this.nearestNode = node;
            }
        });

        // 如果找到最近的节点，显示提示
        if (this.nearestNode) {
            const nearestEl = document.getElementById(`node-${this.nearestNode.id}`);
            if (nearestEl) {
                nearestEl.classList.add('proximity-hint');
                this.showConnectionHint(draggingNode, this.nearestNode);
            }
        }
    },

    // 显示连接提示
    showConnectionHint(node1, node2) {
        document.querySelectorAll('.connection-hint').forEach(el => el.remove());

        const fromEl = document.querySelector(`#node-${node1.id} .port[data-type="output"]`);
        const toEl = document.querySelector(`#node-${node2.id} .port[data-type="input"]`);

        if (!fromEl || !toEl) return;

        const fromRect = fromEl.getBoundingClientRect();
        const toRect = toEl.getBoundingClientRect();

        const x1 = fromRect.left + fromRect.width / 2;
        const y1 = fromRect.top + fromRect.height / 2;
        const x2 = toRect.left + toRect.width / 2;
        const y2 = toRect.top + toRect.height / 2;

        const hintLine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        hintLine.classList.add('connection-hint');
        hintLine.style.cssText = `
            fill: none;
            stroke: #4caf50;
            stroke-width: 3;
            stroke-dasharray: 5, 5;
            opacity: 0.8;
            pointer-events: none;
            animation: hintPulse 1s infinite;
        `;

        const path = Utils.generateBezierPath(x1, y1, x2, y2);
        hintLine.setAttribute('d', path);
        document.getElementById('connections').appendChild(hintLine);

        if (!document.getElementById('hint-animation-style')) {
            const style = document.createElement('style');
            style.id = 'hint-animation-style';
            style.textContent = `
                @keyframes hintPulse {
                    0%, 100% { opacity: 0.5; stroke-width: 3; }
                    50% { opacity: 1; stroke-width: 4; }
                }
            `;
            document.head.appendChild(style);
        }
    },

    // 尝试快速连接
    tryQuickConnect(draggingNode, targetNode) {
        console.log('[QuickConnect] 尝试连接:', {
            dragging: draggingNode.title,
            target: targetNode.title
        });

        const exists = StateManager.getState().connections.some(
            c => (c.from.node === draggingNode.id && c.to.node === targetNode.id) ||
                 (c.from.node === targetNode.id && c.to.node === draggingNode.id)
        );

        if (exists) {
            Utils.showNotification('连接已存在', 'info');
            return;
        }

        // 找到最适合作为输出的节点（左边的作为输出）
        const fromNode = this.findBestFromNode(draggingNode, targetNode);
        const toNode = fromNode === draggingNode ? targetNode : draggingNode;

        console.log('[QuickConnect] 连接方向:', {
            from: fromNode.title,
            to: toNode.title
        });

        const fromPort = this.getFirstOutputPort(fromNode);
        const toPort = this.getFirstInputPort(toNode);

        console.log('[QuickConnect] 端口:', {
            fromPort,
            toPort
        });

        if (fromPort && toPort) {
            ConnectionManager.create(fromNode, fromPort, toNode, toPort);
            Utils.showNotification(`✓ 快速连接: ${fromNode.title} → ${toNode.title}`, 'success');
        } else {
            console.log('[QuickConnect] 端口缺失:', {
                fromPort,
                toPort,
                fromNode: fromNode.title,
                toNode: toNode.title
            });
            Utils.showNotification('无法连接：没有可用的端口', 'warning');
        }
    },

    // 找到最适合作为输出的节点
    findBestFromNode(node1, node2) {
        return node1.x < node2.x ? node1 : node2;
    },

    // 获取第一个输出端口
    getFirstOutputPort(node) {
        const nodeEl = document.getElementById(`node-${node.id}`);
        if (!nodeEl) {
            console.log('[QuickConnect] 找不到节点元素:', node.id);
            return null;
        }
        const port = nodeEl.querySelector('.port[data-type="output"]');
        if (!port) {
            console.log('[QuickConnect] 节点没有输出端口:', node.title);
        }
        return port ? port.dataset.port : null;
    },

    // 获取第一个输入端口
    getFirstInputPort(node) {
        const nodeEl = document.getElementById(`node-${node.id}`);
        if (!nodeEl) {
            console.log('[QuickConnect] 找不到节点元素:', node.id);
            return null;
        }
        const port = nodeEl.querySelector('.port[data-type="input"]');
        if (!port) {
            console.log('[QuickConnect] 节点没有输入端口:', node.title);
        }
        return port ? port.dataset.port : null;
    }
};

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    NodeEnhancements.init();
});

window.NodeEnhancements = NodeEnhancements;

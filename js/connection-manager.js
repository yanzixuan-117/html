// 连接管理器
const ConnectionManager = {
    // 节流更新标志
    updateScheduled: false,
    updateRAF: null,

    // 创建连接
    create(fromNode, fromPort, toNode, toPort) {
        const connection = {
            id: Utils.generateId(),
            from: { node: fromNode.id, port: fromPort },
            to: { node: toNode.id, port: toPort },
            element: null
        };

        if (!StateManager.addConnection(connection)) {
            return null;
        }

        // 创建SVG路径
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.classList.add('connection-line');
        path.dataset.connectionId = connection.id;

        path.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm('删除此连接?')) {
                StateManager.removeConnection(connection.id);
            }
        });

        document.getElementById('connections').appendChild(path);
        connection.element = path;

        // 更新端口状态
        this.updatePortStatus(fromNode.id, fromPort, true);
        this.updatePortStatus(toNode.id, toPort, true);

        // 更新连接线
        this.updateConnection(connection);

        return connection;
    },

    // 更新端口状态
    updatePortStatus(nodeId, portName, connected) {
        const port = document.querySelector(`#node-${nodeId} .port[data-port="${portName}"]`);
        if (port) {
            port.classList.toggle('connected', connected);
        }
    },

    // 更新所有连接（带节流优化）
    updateAllConnections() {
        if (this.updateScheduled) return;

        this.updateScheduled = true;

        this.updateRAF = requestAnimationFrame(() => {
            StateManager.getState().connections.forEach(conn => {
                this.updateConnection(conn);
            });
            this.updateScheduled = false;
        });
    },

    // 强制立即更新所有连接（用于拖动节点等需要实时更新的场景）
    updateAllConnectionsImmediate() {
        if (this.updateRAF) {
            cancelAnimationFrame(this.updateRAF);
            this.updateScheduled = false;
        }

        StateManager.getState().connections.forEach(conn => {
            this.updateConnection(conn);
        });
    },

    // 更新单个连接
    updateConnection(connection) {
        const fromNode = StateManager.getNode(connection.from.node);
        const toNode = StateManager.getNode(connection.to.node);

        if (!fromNode || !toNode) return;

        const fromEl = document.querySelector(`#node-${fromNode.id} .port[data-port="${connection.from.port}"][data-type="output"]`);
        const toEl = document.querySelector(`#node-${toNode.id} .port[data-port="${connection.to.port}"][data-type="input"]`);

        if (!fromEl || !toEl) return;

        const state = StateManager.getState();

        // 使用 getBoundingClientRect 获取准确的端口位置
        const fromRect = fromEl.getBoundingClientRect();
        const toRect = toEl.getBoundingClientRect();
        const canvasRect = document.getElementById('canvas').getBoundingClientRect();

        // 计算端口中心相对于画布的位置（未缩放）
        const fromX = (fromRect.left + fromRect.width / 2 - canvasRect.left) / state.scale;
        const fromY = (fromRect.top + fromRect.height / 2 - canvasRect.top) / state.scale;
        const toX = (toRect.left + toRect.width / 2 - canvasRect.left) / state.scale;
        const toY = (toRect.top + toRect.height / 2 - canvasRect.top) / state.scale;

        // 应用画布变换到SVG坐标
        const x1 = fromX * state.scale + state.pan.x;
        const y1 = fromY * state.scale + state.pan.y;
        const x2 = toX * state.scale + state.pan.x;
        const y2 = toY * state.scale + state.pan.y;

        const path = Utils.generateBezierPath(x1, y1, x2, y2);
        connection.element.setAttribute('d', path);
    },

    // 绘制临时连接线
    drawTempConnection(e) {
        let tempLine = document.querySelector('.temp-connection');
        if (!tempLine) {
            tempLine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            tempLine.classList.add('temp-connection');
            document.getElementById('connections').appendChild(tempLine);
        }

        const state = StateManager.getState();
        const fromEl = state.connectingFrom.element;

        // 使用 getBoundingClientRect 获取准确的端口位置
        const fromRect = fromEl.getBoundingClientRect();
        const canvasRect = document.getElementById('canvas').getBoundingClientRect();

        // 计算端口中心相对于画布的位置（未缩放）
        const fromX = (fromRect.left + fromRect.width / 2 - canvasRect.left) / state.scale;
        const fromY = (fromRect.top + fromRect.height / 2 - canvasRect.top) / state.scale;

        // 应用画布变换
        const x1 = fromX * state.scale + state.pan.x;
        const y1 = fromY * state.scale + state.pan.y;
        const x2 = e.clientX;
        const y2 = e.clientY;

        const path = Utils.generateBezierPath(x1, y1, x2, y2);
        tempLine.setAttribute('d', path);
    },

    // 清除临时连接线
    clearTempConnection() {
        const tempLine = document.querySelector('.temp-connection');
        if (tempLine) tempLine.remove();
    },

    // 检测端口兼容性
    checkPortCompatibility(fromPort, toPort) {
        const fromDtype = fromPort.dataset.dtype;
        const toDtype = toPort.dataset.dtype;

        if (fromDtype === 'any' || toDtype === 'any') return true;
        return fromDtype === toDtype;
    },

    // 获取连接的数据流
    getConnectionData(connectionId) {
        const connection = StateManager.getState().connections.find(c => c.id === connectionId);
        if (!connection) return null;

        const fromNode = StateManager.getNode(connection.from.node);
        const toNode = StateManager.getNode(connection.to.node);

        return { fromNode, toNode, connection };
    },

    // 删除节点的所有连接
    removeNodeConnections(nodeId) {
        const state = StateManager.getState();
        const toRemove = state.connections.filter(
            c => c.from.node === nodeId || c.to.node === nodeId
        );

        toRemove.forEach(conn => {
            conn.element?.remove();
        });

        state.connections = state.connections.filter(
            c => c.from.node !== nodeId && c.to.node !== nodeId
        );
    }
};

window.ConnectionManager = ConnectionManager;

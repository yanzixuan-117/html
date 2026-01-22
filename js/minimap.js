// 小地图管理器
const Minimap = {
    canvas: document.getElementById('minimap'),
    ctx: null,
    width: 200,
    height: 150,

    init() {
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        // 点击小地图导航
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) / this.width;
            const y = (e.clientY - rect.top) / this.height;

            // 计算实际画布尺寸
            const mainCanvas = document.getElementById('canvas');
            const mainRect = mainCanvas.getBoundingClientRect();

            // 移动主画布
            const state = StateManager.getState();
            state.pan = {
                x: -x * mainRect.width * state.scale + mainRect.width / 2,
                y: -y * mainRect.height * state.scale + mainRect.height / 2
            };

            this.updateTransform();
            ConnectionManager.updateAllConnections(); // 确保连接线更新
        });
    },

    render() {
        if (!this.ctx) return;

        const state = StateManager.getState();
        const nodes = state.nodes;
        const connections = state.connections;

        // 清空画布
        this.ctx.clearRect(0, 0, this.width, this.height);

        // 计算所有节点的边界
        if (nodes.length === 0) {
            // 没有节点时直接返回
            return;
        }

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        nodes.forEach(node => {
            minX = Math.min(minX, node.x);
            minY = Math.min(minY, node.y);
            maxX = Math.max(maxX, node.x + (node.width || 200));
            maxY = Math.max(maxY, node.y + 60);
        });

        // 添加一些内边距
        const padding = 100;
        minX = Math.max(0, minX - padding);
        minY = Math.max(0, minY - padding);
        maxX += padding;
        maxY += padding;

        const contentWidth = maxX - minX;
        const contentHeight = maxY - minY;

        // 计算缩放比例，确保所有内容都能显示在小地图中
        const scaleX = this.width / contentWidth;
        const scaleY = this.height / contentHeight;
        const minimapScale = Math.min(scaleX, scaleY, 0.5); // 最多缩放到50%

        // 计算偏移量，使内容居中
        const offsetX = (this.width - contentWidth * minimapScale) / 2 - minX * minimapScale;
        const offsetY = (this.height - contentHeight * minimapScale) / 2 - minY * minimapScale;

        // 保存缩放和偏移供视口矩形使用
        this.minimapScale = minimapScale;
        this.minimapOffsetX = offsetX;
        this.minimapOffsetY = offsetY;

        // 绘制连接线
        this.ctx.strokeStyle = '#007acc';
        this.ctx.lineWidth = 1;
        connections.forEach(conn => {
            const fromNode = nodes.find(n => n.id === conn.from.node);
            const toNode = nodes.find(n => n.id === conn.to.node);

            if (fromNode && toNode) {
                this.ctx.beginPath();
                this.ctx.moveTo(
                    fromNode.x * minimapScale + offsetX,
                    fromNode.y * minimapScale + offsetY
                );
                this.ctx.lineTo(
                    toNode.x * minimapScale + offsetX,
                    toNode.y * minimapScale + offsetY
                );
                this.ctx.stroke();
            }
        });

        // 绘制节点
        nodes.forEach(node => {
            this.ctx.fillStyle = node.color || '#2d2d2d';
            this.ctx.fillRect(
                node.x * minimapScale + offsetX,
                node.y * minimapScale + offsetY,
                (node.width || 200) * minimapScale,
                60 * minimapScale
            );
        });

        // 绘制视口矩形
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(
            (-state.pan.x * minimapScale / state.scale) + offsetX,
            (-state.pan.y * minimapScale / state.scale) + offsetY,
            viewportWidth * minimapScale / state.scale,
            viewportHeight * minimapScale / state.scale
        );
    },

    updateTransform() {
        const state = StateManager.getState();
        const canvas = document.getElementById('canvas');
        canvas.style.transform = `translate(${state.pan.x}px, ${state.pan.y}px) scale(${state.scale})`;
        ConnectionManager.updateAllConnections(); // 更新连接线
        this.scheduleRender(); // 使用节流渲染小地图
        StateManager.updateStatusBar();
    },

    // 节流渲染小地图
    scheduleRender() {
        if (this.renderScheduled) return;

        this.renderScheduled = true;
        requestAnimationFrame(() => {
            this.render();
            this.renderScheduled = false;
        });
    }
};

// 初始化小地图
document.addEventListener('DOMContentLoaded', () => {
    Minimap.init();
});

window.Minimap = Minimap;

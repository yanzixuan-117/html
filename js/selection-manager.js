// 选择管理器 - 处理框选和多选功能
const SelectionManager = {
    selectionBox: null,
    dragStartPos: null,
    minDragDistance: 8, // 合理的拖动阈值，避免误触

    // 初始化
    init() {
        this.createSelectionBox();
        this.initEvents();
    },

    // 创建选择框元素
    createSelectionBox() {
        const box = document.createElement('div');
        box.id = 'selection-box';
        box.className = 'selection-box';
        box.style.display = 'none';
        box.style.pointerEvents = 'none'; // 不干扰鼠标事件
        box.style.position = 'absolute';
        box.style.zIndex = '9999';
        box.style.transition = 'none'; // 禁用过渡，确保实时跟随
        box.style.willChange = 'left, top, width, height'; // 优化性能
        document.getElementById('container').appendChild(box);
        this.selectionBox = box;
    },

    // 初始化事件
    initEvents() {
        const container = document.getElementById('container');
        const canvas = document.getElementById('canvas');
        const state = StateManager.getState();

        // 鼠标按下 - 可能开始框选（在整个容器上监听）
        container.addEventListener('mousedown', (e) => {
            // 只响应左键点击空白处（canvas或container本身）
            if (e.button !== 0) return;
            if (e.target !== canvas && e.target !== container) return;

            // 记录起始位置和键盘状态
            this.dragStartPos = {
                x: e.clientX,
                y: e.clientY
            };

            // 记录键盘状态
            this.wasCtrlPressed = e.ctrlKey;
            this.wasShiftPressed = e.shiftKey;

            // 标记模式（但不立即清除选择）
            state.pendingClearSelection = !e.ctrlKey && !e.shiftKey;

            // 重置框选完成标志
            this.boxSelectionCompleted = false;
        });

        // 鼠标移动 - 更新选择框
        document.addEventListener('mousemove', (e) => {
            if (!this.dragStartPos) return;

            const dx = e.clientX - this.dragStartPos.x;
            const dy = e.clientY - this.dragStartPos.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            // 立即开始框选，无需等待
            if (distance > this.minDragDistance) {
                if (!state.isBoxSelecting) {
                    state.isBoxSelecting = true;

                    // 开始框选时才清除选择
                    if (state.pendingClearSelection && !this.wasCtrlPressed && !this.wasShiftPressed) {
                        StateManager.clearSelection();
                    }

                    // 初始化选择区域
                    const rect = container.getBoundingClientRect();
                    const startMouseX = this.dragStartPos.x - rect.left;
                    const startMouseY = this.dragStartPos.y - rect.top;

                    const worldX = (startMouseX - state.pan.x) / state.scale;
                    const worldY = (startMouseY - state.pan.y) / state.scale;

                    state.boxSelection = {
                        startX: worldX,
                        startY: worldY,
                        endX: worldX,
                        endY: worldY
                    };

                    this.updateSelectionBox();
                }

                // 更新选择框
                const rect = container.getBoundingClientRect();
                const mouseX = e.clientX - rect.left;
                const mouseY = e.clientY - rect.top;

                const worldX = (mouseX - state.pan.x) / state.scale;
                const worldY = (mouseY - state.pan.y) / state.scale;

                state.boxSelection.endX = worldX;
                state.boxSelection.endY = worldY;

                this.updateSelectionBox();

                // 使用节流来优化高亮更新性能
                if (!this.highlightThrottle) {
                    this.highlightThrottle = true;
                    requestAnimationFrame(() => {
                        this.highlightNodesInBox();
                        this.highlightThrottle = false;
                    });
                }
            }
        });

        // 鼠标释放 - 完成框选
        document.addEventListener('mouseup', () => {
            if (!this.dragStartPos) return;

            if (state.isBoxSelecting) {
                // 完成框选
                state.isBoxSelecting = false;
                this.selectNodesInBox();
                this.hideSelectionBox();

                // 标记框选已完成，防止随后的click事件清空选择
                this.boxSelectionCompleted = true;
                setTimeout(() => {
                    this.boxSelectionCompleted = false;
                }, 100);
            }

            // 重置状态
            this.dragStartPos = null;
            this.wasCtrlPressed = false;
            this.wasShiftPressed = false;
        });

        // 阻止选择框干扰事件
        this.selectionBox.addEventListener('mousedown', (e) => {
            e.stopPropagation();
        });
    },

    // 更新选择框显示
    updateSelectionBox() {
        const state = StateManager.getState();
        const { startX, startY, endX, endY } = state.boxSelection;

        // 世界坐标转换为屏幕坐标（相对于容器）
        const screenLeft = Math.min(startX, endX) * state.scale + state.pan.x;
        const screenTop = Math.min(startY, endY) * state.scale + state.pan.y;
        const screenWidth = Math.abs(endX - startX) * state.scale;
        const screenHeight = Math.abs(endY - startY) * state.scale;

        // 确保最小可见尺寸
        const finalWidth = Math.max(screenWidth, 1);
        const finalHeight = Math.max(screenHeight, 1);

        // 设置选择框位置（相对于容器）
        this.selectionBox.style.left = screenLeft + 'px';
        this.selectionBox.style.top = screenTop + 'px';
        this.selectionBox.style.width = finalWidth + 'px';
        this.selectionBox.style.height = finalHeight + 'px';
        this.selectionBox.style.display = 'block';
    },

    // 隐藏选择框
    hideSelectionBox() {
        this.selectionBox.style.display = 'none';
    },

    // 高亮框选区域内的节点
    highlightNodesInBox() {
        const state = StateManager.getState();
        const { startX, startY, endX, endY } = state.boxSelection;

        // 将世界坐标转换为屏幕坐标进行比较
        const selectionLeft = Math.min(startX, endX) * state.scale + state.pan.x;
        const selectionTop = Math.min(startY, endY) * state.scale + state.pan.y;
        const selectionRight = Math.max(startX, endX) * state.scale + state.pan.x;
        const selectionBottom = Math.max(startY, endY) * state.scale + state.pan.y;

        state.nodes.forEach(node => {
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (!nodeEl || !nodeEl.offsetParent) return;

            // 获取节点在屏幕上的实际边界
            const rect = nodeEl.getBoundingClientRect();
            const containerRect = document.getElementById('container').getBoundingClientRect();

            // 节点相对于容器的屏幕坐标
            const nodeLeft = rect.left - containerRect.left;
            const nodeTop = rect.top - containerRect.top;
            const nodeRight = nodeLeft + rect.width;
            const nodeBottom = nodeTop + rect.height;

            // 判断是否相交（使用屏幕坐标）
            const intersects = !(
                nodeRight < selectionLeft ||
                nodeLeft > selectionRight ||
                nodeBottom < selectionTop ||
                nodeTop > selectionBottom
            );

            if (intersects) {
                if (!nodeEl.classList.contains('in-selection')) {
                    nodeEl.classList.add('in-selection');
                }
            } else {
                if (nodeEl.classList.contains('in-selection')) {
                    nodeEl.classList.remove('in-selection');
                }
            }
        });
    },

    // 选中框选区域内的节点
    selectNodesInBox() {
        const state = StateManager.getState();
        const { startX, startY, endX, endY } = state.boxSelection;

        // 将世界坐标转换为屏幕坐标进行比较
        const selectionLeft = Math.min(startX, endX) * state.scale + state.pan.x;
        const selectionTop = Math.min(startY, endY) * state.scale + state.pan.y;
        const selectionRight = Math.max(startX, endX) * state.scale + state.pan.x;
        const selectionBottom = Math.max(startY, endY) * state.scale + state.pan.y;

        const selectedNodes = [];

        state.nodes.forEach(node => {
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (!nodeEl || !nodeEl.offsetParent) return;

            // 获取节点在屏幕上的实际边界
            const rect = nodeEl.getBoundingClientRect();
            const containerRect = document.getElementById('container').getBoundingClientRect();

            // 节点相对于容器的屏幕坐标
            const nodeLeft = rect.left - containerRect.left;
            const nodeTop = rect.top - containerRect.top;
            const nodeRight = nodeLeft + rect.width;
            const nodeBottom = nodeTop + rect.height;

            // 判断是否相交（使用屏幕坐标）
            const intersects = !(
                nodeRight < selectionLeft ||
                nodeLeft > selectionRight ||
                nodeBottom < selectionTop ||
                nodeTop > selectionBottom
            );

            if (intersects) {
                selectedNodes.push(node);
            }

            // 移除高亮样式
            nodeEl.classList.remove('in-selection');
        });

        // 根据模式处理选择
        if (selectedNodes.length > 0) {
            if (state.pendingClearSelection) {
                // 替换模式：直接使用新选中的节点
                StateManager.selectNodes(selectedNodes);
            } else {
                // 添加模式：合并到现有选择
                const currentSelected = [...state.selectedNodes];
                const newSelection = [...new Set([...currentSelected, ...selectedNodes])];
                StateManager.selectNodes(newSelection);
            }
            Utils.showNotification(`已选中 ${selectedNodes.length} 个节点`, 'info');
        }

        // 重置标志
        state.pendingClearSelection = false;
    }
};

window.SelectionManager = SelectionManager;

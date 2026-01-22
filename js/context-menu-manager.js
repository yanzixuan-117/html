// 增强的右键菜单管理器
const ContextMenuManager = {
    currentMenu: null,
    currentSubmenu: null,

    init() {
        this.initCanvasContextMenu();
        this.initNodeContextMenu();
        this.initGlobalEvents();
    },

    // 初始化全局事件
    initGlobalEvents() {
        // ESC键关闭菜单
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideMenu();
            }
        });

        // 点击其他地方关闭菜单
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.context-menu')) {
                this.hideMenu();
            }
        });
    },

    // 画布右键菜单
    initCanvasContextMenu() {
        const canvas = document.getElementById('canvas');

        canvas.addEventListener('contextmenu', (e) => {
            if (e.target !== canvas) return;

            e.preventDefault();
            this.showCanvasMenu(e.clientX, e.clientY);
        });
    },

    // 节点右键菜单
    initNodeContextMenu() {
        // 节点的右键菜单在 NodeManager 中处理
        // 这里只需要添加 showNodeMenu 方法供外部调用
    },

    // 显示画布菜单
    showCanvasMenu(x, y) {
        const state = StateManager.getState();
        const canPaste = state.clipboard !== null;

        const menuItems = [
            {
                label: '➕ 创建节点',
                submenu: [
                    { label: '数据节点', action: () => NodeManager.createNode('data') },
                    { label: '处理节点', action: () => NodeManager.createNode('process') },
                    { label: '输出节点', action: () => NodeManager.createNode('output') },
                    { label: '条件节点', action: () => NodeManager.createNode('condition') },
                    { label: '循环节点', action: () => NodeManager.createNode('loop') }
                ]
            },
            { divider: true }
        ];

        // 只有剪贴板有内容时才显示粘贴选项
        if (canPaste) {
            menuItems.push({ label: '📋 粘贴', action: () => StateManager.pasteNode(), shortcut: 'Ctrl+V' });
        }

        menuItems.push(
            { label: '🔍 查找节点', action: () => this.focusSearch(), shortcut: 'F' },
            { divider: true },
            { label: '🎨 自动布局', action: () => this.autoLayout() },
            { label: '🗑 清空画布', action: () => this.clearCanvas() },
            { divider: true },
            { label: '💾 保存', action: () => FileManager.saveWorkflow(), shortcut: 'Ctrl+S' },
            { label: '📂 加载', action: () => document.getElementById('btn-load').click(), shortcut: 'Ctrl+O' }
        );

        const menu = this.createMenu(menuItems);
        this.showMenu(menu, x, y);
    },

    // 显示节点菜单
    showNodeMenu(node, x, y) {
        const state = StateManager.getState();
        const hasGroup = StateManager.getNodeGroup(node.id) !== null;
        const isMultipleSelected = state.selectedNodes.length > 1;

        const menuItems = [
            { label: '📋 复制', action: () => this.copyNodes(), shortcut: 'Ctrl+C' },
            { label: '📄 粘贴', action: () => StateManager.pasteNode(), shortcut: 'Ctrl+V' },
            { divider: true },
            {
                label: '📐 对齐',
                submenu: [
                    { label: '左对齐', action: () => AlignManager.alignLeft() },
                    { label: '右对齐', action: () => AlignManager.alignRight() },
                    { label: '顶部对齐', action: () => AlignManager.alignTop() },
                    { label: '底部对齐', action: () => AlignManager.alignBottom() },
                    { label: '水平居中', action: () => AlignManager.alignCenter() },
                    { label: '垂直居中', action: () => AlignManager.alignMiddle() },
                    { divider: true },
                    { label: '水平分布', action: () => AlignManager.distributeHorizontal() },
                    { label: '垂直分布', action: () => AlignManager.distributeVertical() }
                ]
            },
            { divider: true },
            {
                label: hasGroup ? '📦 取消分组' : '📦 创建分组',
                action: () => GroupManager.toggleGroup(),
                shortcut: 'Alt+G'
            },
            { label: '🎨 更改颜色', action: () => NodeManager.changeNodeColor(node) },
            { label: '✂️ 断开连接', action: () => NodeManager.disconnectNode(node) },
            { divider: true },
            { label: '🗑 删除', action: () => this.deleteSelectedNodes(), shortcut: 'Delete' }
        ];

        const menu = this.createMenu(menuItems);
        this.showMenu(menu, x, y);
    },

    // 复制选中的节点
    copyNodes() {
        const state = StateManager.getState();
        if (state.selectedNodes.length > 0) {
            // 复制多个
            ShortcutManager.duplicateSelectedNodes();
        } else if (state.selectedNode) {
            // 复制单个
            StateManager.copyNode(state.selectedNode.id);
        }
    },

    // 删除选中的节点
    deleteSelectedNodes() {
        const state = StateManager.getState();
        if (state.selectedNodes.length > 0) {
            if (confirm(`确定要删除 ${state.selectedNodes.length} 个节点吗？`)) {
                state.selectedNodes.forEach(node => {
                    StateManager.removeNode(node.id);
                    document.getElementById(`node-${node.id}`)?.remove();
                });
                StateManager.clearSelection();
                Utils.showNotification('已删除节点', 'success');
            }
        } else if (state.selectedNode) {
            if (confirm(`删除节点 "${state.selectedNode.title}"?`)) {
                StateManager.removeNode(state.selectedNode.id);
                document.getElementById(`node-${state.selectedNode.id}`)?.remove();
                Utils.showNotification('节点已删除', 'success');
            }
        }
    },

    // 聚焦搜索框
    focusSearch() {
        const searchInput = document.getElementById('node-search');
        if (searchInput) {
            searchInput.focus();
            searchInput.select();
        }
    },

    // 创建菜单DOM
    createMenu(items) {
        const menu = document.createElement('div');
        menu.className = 'context-menu enhanced';

        items.forEach(item => {
            if (item.divider) {
                const divider = document.createElement('div');
                divider.className = 'menu-divider';
                menu.appendChild(divider);
            } else if (item.submenu) {
                const menuItem = this.createMenuItem(item.label, true);
                const submenu = this.createMenu(item.submenu);
                submenu.classList.add('submenu', 'hidden');

                menuItem.addEventListener('mouseenter', () => {
                    // 隐藏其他子菜单
                    document.querySelectorAll('.submenu.visible').forEach(el => {
                        if (el !== submenu) el.classList.add('hidden');
                    });

                    const rect = menuItem.getBoundingClientRect();
                    const viewportWidth = window.innerWidth;

                    // 计算子菜单位置
                    let submenuLeft = rect.right;
                    if (submenuLeft + 200 > viewportWidth) {
                        // 如果右侧空间不足，显示在左侧
                        submenuLeft = rect.left - 200;
                    }

                    submenu.style.left = submenuLeft + 'px';
                    submenu.style.top = rect.top + 'px';
                    submenu.classList.remove('hidden');
                    submenu.classList.add('visible');
                });

                menuItem.addEventListener('mouseleave', (e) => {
                    // 延迟隐藏，允许鼠标移动到子菜单
                    setTimeout(() => {
                        if (!submenu.matches(':hover')) {
                            submenu.classList.add('hidden');
                            submenu.classList.remove('visible');
                        }
                    }, 100);
                });

                submenu.addEventListener('mouseleave', () => {
                    submenu.classList.add('hidden');
                    submenu.classList.remove('visible');
                });

                menu.appendChild(menuItem);
                // 将子菜单添加到body而不是menu中
                document.body.appendChild(submenu);
            } else {
                const menuItem = this.createMenuItem(item.label, false);
                if (item.shortcut) {
                    const shortcut = document.createElement('span');
                    shortcut.className = 'menu-shortcut';
                    shortcut.textContent = item.shortcut;
                    menuItem.appendChild(shortcut);
                }

                menuItem.addEventListener('click', (e) => {
                    e.stopPropagation();
                    item.action();
                    this.hideMenu();
                });

                menu.appendChild(menuItem);
            }
        });

        return menu;
    },

    // 创建菜单项
    createMenuItem(label, hasSubmenu) {
        const item = document.createElement('div');
        item.className = 'menu-item';
        item.textContent = label;
        if (hasSubmenu) {
            item.classList.add('has-submenu');
        }
        return item;
    },

    // 显示菜单
    showMenu(menu, x, y) {
        this.hideMenu();

        // 先添加到DOM以获取尺寸
        menu.style.visibility = 'hidden';
        menu.style.display = 'block';
        document.body.appendChild(menu);

        // 确保菜单不会超出视口
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const menuRect = menu.getBoundingClientRect();

        let finalX = x;
        let finalY = y;

        // 调整X位置
        if (x + menuRect.width > viewportWidth - 10) {
            finalX = viewportWidth - menuRect.width - 10;
        }
        if (finalX < 10) finalX = 10;

        // 调整Y位置
        if (y + menuRect.height > viewportHeight - 10) {
            finalY = viewportHeight - menuRect.height - 10;
        }
        if (finalY < 10) finalY = 10;

        menu.style.left = finalX + 'px';
        menu.style.top = finalY + 'px';
        menu.style.visibility = 'visible';
        menu.style.display = 'block';

        this.currentMenu = menu;
    },

    // 隐藏菜单
    hideMenu() {
        if (this.currentMenu) {
            this.currentMenu.remove();
            this.currentMenu = null;
        }

        // 移除所有子菜单
        document.querySelectorAll('.context-menu.enhanced.submenu').forEach(el => {
            el.remove();
        });
    },

    // 自动布局
    autoLayout() {
        const state = StateManager.getState();
        const nodes = state.nodes;

        if (nodes.length === 0) {
            Utils.showNotification('没有节点需要布局', 'info');
            return;
        }

        // 简单的网格布局
        const cols = Math.ceil(Math.sqrt(nodes.length));
        const gapX = 250;
        const gapY = 150;
        const startX = 50;
        const startY = 50;

        nodes.forEach((node, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);

            node.x = startX + col * gapX;
            node.y = startY + row * gapY;

            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) {
                nodeEl.style.left = node.x + 'px';
                nodeEl.style.top = node.y + 'px';
            }
        });

        ConnectionManager.updateAllConnections();
        GroupManager.updateGroupBoxes();
        StateManager.saveToHistory();
        Utils.showNotification('已自动布局', 'success');
    },

    // 清空画布
    clearCanvas() {
        if (confirm('确定要清空画布吗？此操作不可撤销。')) {
            StateManager.clear();
            document.getElementById('canvas').innerHTML = '';
            document.getElementById('connections').innerHTML = '';
            Utils.showNotification('画布已清空', 'info');
        }
    }
};

window.ContextMenuManager = ContextMenuManager;

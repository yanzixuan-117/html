// 属性面板管理器
const PropertiesPanel = {
    panel: document.getElementById('properties-panel'),
    content: document.getElementById('properties-content'),
    closeBtn: document.getElementById('close-properties'),

    init() {
        // 关闭按钮
        this.closeBtn.addEventListener('click', () => this.hide());

        // 监听属性变化
        this.content.addEventListener('change', (e) => {
            const target = e.target;
            const key = target.dataset.key;

            if (key && StateManager.getState().selectedNode) {
                const node = StateManager.getState().selectedNode;
                let value;

                if (target.type === 'checkbox') {
                    value = target.checked;
                } else {
                    value = target.value;
                }

                node.updateData(key, value);
                StateManager.saveToHistory();
            }
        });
    },

    show(node) {
        if (!node) return;

        this.panel.classList.remove('hidden');
        this.content.innerHTML = node.getPropertiesTemplate();
    },

    hide() {
        this.panel.classList.add('hidden');
    },

    update(node) {
        if (this.panel.classList.contains('hidden')) return;
        this.show(node);
    }
};

// 初始化属性面板
document.addEventListener('DOMContentLoaded', () => {
    PropertiesPanel.init();
});

window.PropertiesPanel = PropertiesPanel;

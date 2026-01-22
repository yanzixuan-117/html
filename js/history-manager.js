// 历史管理器（撤销/重做）
const HistoryManager = {
    init() {
        // 撤销按钮
        document.getElementById('btn-undo').addEventListener('click', () => {
            StateManager.undo();
        });

        // 重做按钮
        document.getElementById('btn-redo').addEventListener('click', () => {
            StateManager.redo();
        });

        // 清空按钮
        document.getElementById('btn-clear').addEventListener('click', () => {
            if (confirm('确定要清空画布吗？此操作无法撤销。')) {
                StateManager.clear();
                document.getElementById('canvas').innerHTML = '';
                document.getElementById('connections').innerHTML = '';
                Utils.showNotification('画布已清空', 'info');
            }
        });
    }
};

// 初始化历史管理器
document.addEventListener('DOMContentLoaded', () => {
    HistoryManager.init();
});

window.HistoryManager = HistoryManager;

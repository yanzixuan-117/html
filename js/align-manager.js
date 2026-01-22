// 对齐和分布管理器
const AlignManager = {
    // 左对齐
    alignLeft() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length < 2) {
            Utils.showNotification('请至少选择2个节点', 'warning');
            return;
        }

        const minX = Math.min(...selectedNodes.map(n => n.x));

        selectedNodes.forEach(node => {
            node.x = minX;
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) nodeEl.style.left = minX + 'px';
        });

        ConnectionManager.updateAllConnectionsImmediate();
        GroupManager.updateGroupBoxes();
        StateManager.saveToHistory();
        Utils.showNotification('已左对齐', 'success');
    },

    // 右对齐
    alignRight() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length < 2) {
            Utils.showNotification('请至少选择2个节点', 'warning');
            return;
        }

        const maxX = Math.max(...selectedNodes.map(n => {
            const el = document.getElementById(`node-${n.id}`);
            return n.x + (el ? el.offsetWidth : 0);
        }));

        selectedNodes.forEach(node => {
            const el = document.getElementById(`node-${node.id}`);
            const width = el ? el.offsetWidth : 0;
            node.x = maxX - width;
            if (el) el.style.left = node.x + 'px';
        });

        ConnectionManager.updateAllConnectionsImmediate();
        GroupManager.updateGroupBoxes();
        StateManager.saveToHistory();
        Utils.showNotification('已右对齐', 'success');
    },

    // 顶部对齐
    alignTop() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length < 2) {
            Utils.showNotification('请至少选择2个节点', 'warning');
            return;
        }

        const minY = Math.min(...selectedNodes.map(n => n.y));

        selectedNodes.forEach(node => {
            node.y = minY;
            const nodeEl = document.getElementById(`node-${node.id}`);
            if (nodeEl) nodeEl.style.top = minY + 'px';
        });

        ConnectionManager.updateAllConnectionsImmediate();
        GroupManager.updateGroupBoxes();
        StateManager.saveToHistory();
        Utils.showNotification('已顶部对齐', 'success');
    },

    // 底部对齐
    alignBottom() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length < 2) {
            Utils.showNotification('请至少选择2个节点', 'warning');
            return;
        }

        const maxY = Math.max(...selectedNodes.map(n => {
            const el = document.getElementById(`node-${n.id}`);
            return n.y + (el ? el.offsetHeight : 0);
        }));

        selectedNodes.forEach(node => {
            const el = document.getElementById(`node-${node.id}`);
            const height = el ? el.offsetHeight : 0;
            node.y = maxY - height;
            if (el) el.style.top = node.y + 'px';
        });

        ConnectionManager.updateAllConnectionsImmediate();
        GroupManager.updateGroupBoxes();
        StateManager.saveToHistory();
        Utils.showNotification('已底部对齐', 'success');
    },

    // 水平居中对齐
    alignCenter() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length < 2) {
            Utils.showNotification('请至少选择2个节点', 'warning');
            return;
        }

        // 计算平均中心X坐标
        const centers = selectedNodes.map(n => {
            const el = document.getElementById(`node-${n.id}`);
            const width = el ? el.offsetWidth : 0;
            return n.x + width / 2;
        });

        const avgCenter = centers.reduce((a, b) => a + b, 0) / centers.length;

        selectedNodes.forEach(node => {
            const el = document.getElementById(`node-${node.id}`);
            const width = el ? el.offsetWidth : 0;
            node.x = avgCenter - width / 2;
            if (el) el.style.left = node.x + 'px';
        });

        ConnectionManager.updateAllConnectionsImmediate();
        GroupManager.updateGroupBoxes();
        StateManager.saveToHistory();
        Utils.showNotification('已水平居中对齐', 'success');
    },

    // 垂直居中对齐
    alignMiddle() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length < 2) {
            Utils.showNotification('请至少选择2个节点', 'warning');
            return;
        }

        // 计算平均中心Y坐标
        const centers = selectedNodes.map(n => {
            const el = document.getElementById(`node-${n.id}`);
            const height = el ? el.offsetHeight : 0;
            return n.y + height / 2;
        });

        const avgCenter = centers.reduce((a, b) => a + b, 0) / centers.length;

        selectedNodes.forEach(node => {
            const el = document.getElementById(`node-${node.id}`);
            const height = el ? el.offsetHeight : 0;
            node.y = avgCenter - height / 2;
            if (el) el.style.top = node.y + 'px';
        });

        ConnectionManager.updateAllConnectionsImmediate();
        GroupManager.updateGroupBoxes();
        StateManager.saveToHistory();
        Utils.showNotification('已垂直居中对齐', 'success');
    },

    // 水平分布
    distributeHorizontal() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length < 3) {
            Utils.showNotification('请至少选择3个节点', 'warning');
            return;
        }

        // 按X坐标排序
        const sorted = [...selectedNodes].sort((a, b) => a.x - b.x);

        const firstNode = sorted[0];
        const lastNode = sorted[sorted.length - 1];
        const firstEl = document.getElementById(`node-${firstNode.id}`);
        const lastEl = document.getElementById(`node-${lastNode.id}`);

        const firstRight = firstNode.x + (firstEl ? firstEl.offsetWidth : 0);
        const lastLeft = lastNode.x;
        const totalWidth = lastLeft - firstRight;
        const gap = totalWidth / (sorted.length - 1);

        sorted.forEach((node, index) => {
            if (index === 0 || index === sorted.length - 1) return;

            const el = document.getElementById(`node-${node.id}`);
            const elWidth = el ? el.offsetWidth : 0;
            const newX = firstRight + gap * index - elWidth / 2;
            node.x = newX;
            if (el) el.style.left = newX + 'px';
        });

        ConnectionManager.updateAllConnectionsImmediate();
        GroupManager.updateGroupBoxes();
        StateManager.saveToHistory();
        Utils.showNotification('已水平分布', 'success');
    },

    // 垂直分布
    distributeVertical() {
        const state = StateManager.getState();
        const selectedNodes = state.selectedNodes;

        if (selectedNodes.length < 3) {
            Utils.showNotification('请至少选择3个节点', 'warning');
            return;
        }

        // 按Y坐标排序
        const sorted = [...selectedNodes].sort((a, b) => a.y - b.y);

        const firstNode = sorted[0];
        const lastNode = sorted[sorted.length - 1];
        const firstEl = document.getElementById(`node-${firstNode.id}`);
        const lastEl = document.getElementById(`node-${lastNode.id}`);

        const firstBottom = firstNode.y + (firstEl ? firstEl.offsetHeight : 0);
        const lastTop = lastNode.y;
        const totalHeight = lastTop - firstBottom;
        const gap = totalHeight / (sorted.length - 1);

        sorted.forEach((node, index) => {
            if (index === 0 || index === sorted.length - 1) return;

            const el = document.getElementById(`node-${node.id}`);
            const elHeight = el ? el.offsetHeight : 0;
            const newY = firstBottom + gap * index - elHeight / 2;
            node.y = newY;
            if (el) el.style.top = newY + 'px';
        });

        ConnectionManager.updateAllConnectionsImmediate();
        GroupManager.updateGroupBoxes();
        StateManager.saveToHistory();
        Utils.showNotification('已垂直分布', 'success');
    }
};

window.AlignManager = AlignManager;

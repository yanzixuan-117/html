# 节点编辑器 - 细节优化清单

## 🎨 CSS/视觉优化

### 1. 节点样式改进
- [ ] 添加节点拖动时的视觉反馈（transform: scale）
- [ ] 优化节点阴影性能（使用 will-change）
- [ ] 添加端口的数据类型颜色标识
- [ ] 改进选中节点的动画效果
- [ ] 添加节点最小化/折叠功能

### 2. 连接线视觉效果
- [ ] 添加连接线渐变色
- [ ] 添加数据流动画效果
- [ ] 改进连接线粗细的缩放适配
- [ ] 添加连接线箭头
- [ ] 优化贝塞尔曲线的弯曲度

### 3. UI 细节
- [ ] 工具栏按钮添加图标
- [ ] 改进按钮悬停效果
- [ ] 添加工具提示（tooltip）
- [ ] 优化面板的打开/关闭动画
- [ ] 添加加载状态指示器

## ⚡ 性能优化

### 1. 渲染优化
- [ ] 虚拟化渲染大量节点
- [ ] 使用 Canvas 替代 SVG 绘制连接线
- [ ] 只渲染可见区域内的元素
- [ ] 添加对象池重用 DOM 元素
- [ ] 优化小地图渲染频率

### 2. 事件处理
- [ ] 添加事件委托减少监听器数量
- [ ] 优化鼠标移动事件的节流
- [ ] 添加 passive 事件监听器
- [ ] 减少不必要的重绘和回流

### 3. 内存优化
- [ ] 清理未使用的 DOM 元素
- [ ] 清理事件监听器
- [ ] 优化历史记录内存占用
- [ ] 添加内存泄漏检测

## 🔧 功能增强

### 1. 交互改进
- [ ] 添加键盘导航（Tab 切换节点）
- [ ] 添加节点吸附对齐
- [ ] 添加智能连接提示
- [ ] 改进端口悬停效果
- [ ] 添加连接预览

### 2. 编辑功能
- [ ] 实现真正的多选功能
- [ ] 添加批量操作（删除、复制、移动）
- [ ] 添加节点对齐工具
- [ ] 添加节点分布工具
- [ ] 添加撤销/重做的可视化反馈

### 3. 用户体验
- [ ] 添加欢迎教程
- [ ] 添加操作提示
- [ ] 改进错误提示信息
- [ ] 添加快捷键提示面板
- [ ] 添加操作历史侧边栏

## 🐛 Bug 修复

### 1. 已知问题
- [ ] 临时连接线使用 offsetLeft/Top（应使用 getBoundingClientRect）
- [ ] 属性面板隐藏时样式为 .hidden 而不是 display: none
- [ ] 节点搜索区分大小写
- [ ] 右键菜单可能超出屏幕边界
- [ ] 删除节点时可能没有清理所有引用

### 2. 边缘情况
- [ ] 极端缩放级别的显示问题
- [ ] 大量节点时的性能问题
- [ ] 快速操作可能导致的状态不一致
- [ ] 历史记录恢复后的事件绑定

## 📱 兼容性改进

### 1. 浏览器兼容
- [ ] Firefox 的特定问题
- [ ] Safari 的特定问题
- [ ] 移动浏览器支持
- [ ] 降级方案

### 2. 可访问性
- [ ] 添加 ARIA 标签
- [ ] 键盘导航支持
- [ ] 屏幕阅读器支持
- [ ] 高对比度模式

## 🎯 优先级排序

### 高优先级（影响使用）
1. ✅ 修复临时连接线的位置计算
2. ✅ 优化属性面板的显示/隐藏
3. ✅ 添加节点拖动性能优化
4. ✅ 改进错误处理

### 中优先级（改善体验）
1. 添加端口类型颜色标识
2. 实现真正的多选功能
3. 添加连接线动画效果
4. 改进工具提示

### 低优先级（锦上添花）
1. 添加主题切换
2. 添加更多视觉效果
3. 添加教程系统
4. 添加插件系统

---

## 🔍 具体修复建议

### 1. 修复临时连接线位置

**文件**: `js/connection-manager.js:104-106`

**当前代码**:
```javascript
const fromX = fromNode.x + fromEl.offsetLeft + fromEl.offsetWidth / 2;
const fromY = fromNode.y + fromEl.offsetTop + fromEl.offsetHeight / 2;
```

**应该改为**:
```javascript
const fromRect = fromEl.getBoundingClientRect();
const canvasRect = document.getElementById('canvas').getBoundingClientRect();
const fromX = (fromRect.left + fromRect.width / 2 - canvasRect.left) / state.scale;
const fromY = (fromRect.top + fromRect.height / 2 - canvasRect.top) / state.scale;
```

### 2. 修复属性面板隐藏

**文件**: `js/properties-panel.js`

**问题**: 使用 `.hidden` 类但 CSS 中可能没有正确定义

**修复**: 确保使用 `display: none;`

### 3. 添加节点拖动性能优化

**文件**: `css/main.css`

**添加**:
```css
.node {
    will-change: transform;
}

.node:not(.dragging) {
    will-change: auto;
}
```

### 4. 改进连接线视觉效果

**文件**: `css/main.css`

**添加渐变效果**:
```css
.connection-line {
    stroke: url(#connectionGradient);
}

/* 在 HTML 中添加 */
<svg style="position: absolute; width: 0; height: 0;">
    <defs>
        <linearGradient id="connectionGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style="stop-color:#007acc;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#4caf50;stop-opacity:1" />
        </linearGradient>
    </defs>
</svg>
```

### 5. 添加端口类型颜色

**文件**: `js/node-types/base.js`

**修改端口模板生成**:
```javascript
const typeColors = {
    any: '#007acc',
    string: '#f9826c',
    number: '#4caf50',
    boolean: '#ffeb3b',
    json: '#9c27b0',
    array: '#00bcd4'
};

this.inputs.forEach(input => {
    const color = typeColors[input.dtype] || typeColors.any;
    // 在端口样式中使用颜色
});
```

---

**建议优先实施**: 标记为 ✅ 的项目
**测试重点**: 临时连接线位置、属性面板显示、拖动性能

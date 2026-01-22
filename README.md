# 节点编辑器 - Node Editor

一个功能强大的可视化节点编辑器，类似于 ComfyUI 的工作流系统。

## 功能特性

### 核心功能
- ✅ **可视化节点系统** - 拖拽创建和连接节点
- ✅ **多种节点类型** - 数据节点、处理节点、输出节点、条件节点、循环节点
- ✅ **智能连接** - 贝塞尔曲线连接，自动端口检测
- ✅ **撤销/重做** - 完整的历史记录管理
- ✅ **保存/加载** - 工作流序列化和反序列化
- ✅ **工作流执行** - 运行和测试你的节点流程

### 交互功能
- ✅ **画布操作** - 平移、缩放、网格背景
- ✅ **小地图** - 快速导航和大纲视图
- ✅ **节点搜索** - 快速查找和过滤节点
- ✅ **属性编辑** - 实时编辑节点参数
- ✅ **右键菜单** - 复制、删除、颜色标记
- ✅ **快捷键** - 丰富的键盘快捷键支持
- ✅ **快速连接** - 按住 Shift/Ctrl 拖动节点自动连接
- ✅ **智能感应** - 节点靠近时显示连接提示

### 节点类型

1. **数据节点** (DataNode)
   - 支持多种数据类型：字符串、数字、布尔值、JSON、数组
   - 常量模式切换
   - 多行文本输入

2. **处理节点** (ProcessNode)
   - 8种操作类型：过滤、映射、归约、转换、排序、分割、合并、数学运算
   - 自定义条件和表达式
   - 灵活的参数配置

3. **输出节点** (OutputNode)
   - 多种输出方式：控制台、弹窗、下载文件、页面元素
   - 支持多种格式：JSON、文本、CSV
   - 自定义文件名

4. **条件节点** (ConditionNode)
   - 8种操作符：==、!=、>、<、>=、<=、&&、||
   - 真假值独立配置
   - 自动类型转换

5. **循环节点** (LoopNode)
   - 4种循环类型：遍历数组、重复N次、条件循环、范围循环
   - 可配置步长和范围
   - 防止无限循环保护

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Space + 拖动` | 平移画布 |
| `鼠标中键 + 拖动` | 平移画布 |
| `滚轮` | 缩放画布（以鼠标为中心） |
| `双击画布` | 重置视图 |
| `Shift + 拖动节点` | 快速连接模式 |
| `Ctrl + 拖动节点` | 快速连接模式 |
| `Delete` | 删除选中节点 |
| `Ctrl+Z` | 撤销 |
| `Ctrl+Y` | 重做 |
| `Ctrl+S` | 保存工作流 |
| `Ctrl+O` | 加载工作流 |
| `Ctrl+C` | 复制节点 |
| `Ctrl+V` | 粘贴节点 |
| `Ctrl+D` | 快速复制 |
| `F` | 搜索节点 |
| `R` | 运行工作流 |

## 项目结构

```
node-editor/
├── index.html              # 主HTML文件
├── css/
│   └── main.css           # 主样式文件
├── js/
│   ├── main.js            # 主程序入口
│   ├── utils.js           # 工具函数
│   ├── state-manager.js   # 状态管理
│   ├── node-manager.js    # 节点管理
│   ├── connection-manager.js  # 连接管理
│   ├── node-enhancements.js   # 快速连接增强
│   ├── properties-panel.js    # 属性面板
│   ├── minimap.js         # 小地图
│   ├── history-manager.js     # 撤销/重做
│   ├── file-manager.js    # 文件操作
│   ├── workflow-executor.js   # 工作流执行
│   └── node-types/        # 节点类型定义
│       ├── base.js        # 基础节点类
│       ├── data-node.js   # 数据节点
│       ├── process-node.js    # 处理节点
│       ├── output-node.js     # 输出节点
│       ├── condition-node.js  # 条件节点
│       └── loop-node.js   # 循环节点
├── docs/                  # 文档
│   ├── QUICK_START.md     # 快速开始指南
│   ├── TROUBLESHOOTING.md # 故障排查
│   ├── QUICK_CONNECTION.md  # 快速连接说明
│   └── SMART_CONNECTION.md  # 智能连接说明
└── assets/                # 资源文件
```

## 使用方法

### 基础操作

1. **打开编辑器**
   在浏览器中打开 `index.html`

2. **添加节点**
   - 点击工具栏的节点按钮
   - 或从节点库中拖拽节点

3. **连接节点**
   - **方法1（快速连接）**: 按住 Shift 或 Ctrl 键，拖动节点靠近另一个节点，看到绿色边框后释放鼠标
   - **方法2（手动连接）**: 从输出端口拖拽到输入端口
   - 端口会显示连接状态

4. **编辑节点**
   - 点击节点选中
   - 在右侧属性面板编辑参数

5. **运行工作流**
   - 点击"运行"按钮
   - 或按 `R` 键

6. **保存/加载**
   - 使用 Ctrl+S 保存工作流
   - 使用 Ctrl+O 加载工作流

### 快速连接功能

**快速连接**让你能够更高效地创建节点连接：

- ✅ 按住 **Shift** 或 **Ctrl** 键拖动节点
- ✅ 自动检测附近节点（400px范围内）
- ✅ 显示绿色边框和虚线预览
- ✅ 释放鼠标自动创建连接
- ✅ 节点位置保持不变

详细说明请查看：
- [快速开始指南](QUICK_START.md)
- [快速连接说明](QUICK_CONNECTION.md)
- [智能连接说明](SMART_CONNECTION.md)

## 扩展开发

### 添加新的节点类型

1. 在 `js/node-types/` 创建新文件
2. 继承 `BaseNode` 类
3. 实现 `process()` 方法
4. 在 `state-manager.js` 注册节点类型

示例：

```javascript
class CustomNode extends BaseNode {
    constructor(config = {}) {
        super({
            type: 'custom',
            title: '自定义节点',
            ...config
        });

        this.inputs = [
            { name: 'input', label: '输入', dtype: 'any' }
        ];

        this.outputs = [
            { name: 'output', label: '输出', dtype: 'any' }
        ];
    }

    async process(inputs) {
        // 处理逻辑
        const result = inputs.input * 2;
        return { output: result };
    }
}
```

## 技术栈

- 纯 HTML5 + CSS3 + JavaScript (ES6+)
- SVG 绘制连接线
- Canvas 绘制小地图
- LocalStorage（可选）持久化

## 浏览器兼容性

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## 未来计划

- [x] 鼠标中键平移画布
- [x] 缩放以鼠标位置为中心
- [x] 双击重置视图
- [x] 框选多个节点
- [x] 自动保存功能
- [x] 快速连接功能
- [x] 智能节点感应
- [ ] 多选和批量操作（部分完成）
- [ ] 节点分组
- [ ] 自定义主题
- [ ] 云端同步
- [ ] 协作编辑
- [ ] 更多节点类型
- [ ] 插件系统
- [ ] 导出为代码
- [ ] 节点对齐工具

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

## 联系方式

如有问题或建议，请通过 Issue 联系。

// 处理节点
class ProcessNode extends BaseNode {
    constructor(config = {}) {
        super({
            type: 'process',
            title: '数据处理',
            ...config
        });

        this.data = {
            operation: {
                label: '操作类型',
                value: config.data?.operation?.value || 'filter',
                type: 'select',
                options: [
                    { value: 'filter', label: '过滤' },
                    { value: 'map', label: '映射' },
                    { value: 'reduce', label: '归约' },
                    { value: 'transform', label: '转换' },
                    { value: 'sort', label: '排序' },
                    { value: 'split', label: '分割' },
                    { value: 'join', label: '合并' },
                    { value: 'math', label: '数学运算' }
                ]
            },
            condition: {
                label: '条件/表达式',
                value: config.data?.condition?.value || '',
                type: 'textarea'
            },
            parameter: {
                label: '参数',
                value: config.data?.parameter?.value || '',
                type: 'text'
            }
        };

        this.inputs = [
            { name: 'input', label: '输入数据', dtype: 'any' }
        ];

        this.outputs = [
            { name: 'result', label: '结果', dtype: 'any' }
        ];
    }

    async process(inputs) {
        const input = inputs.input;
        const operation = this.data.operation.value;
        const condition = this.data.condition.value;
        const parameter = this.data.parameter.value;

        let result;

        switch (operation) {
            case 'filter':
                if (Array.isArray(input)) {
                    const predicate = new Function('item', `return ${condition}`);
                    result = input.filter(predicate);
                } else {
                    throw new Error('Filter operation requires array input');
                }
                break;

            case 'map':
                if (Array.isArray(input)) {
                    const mapper = new Function('item', `return ${condition}`);
                    result = input.map(mapper);
                } else {
                    throw new Error('Map operation requires array input');
                }
                break;

            case 'reduce':
                if (Array.isArray(input)) {
                    const reducer = new Function('acc', 'item', `return ${condition}`);
                    result = input.reduce(reducer, parameter || 0);
                } else {
                    throw new Error('Reduce operation requires array input');
                }
                break;

            case 'transform':
                // 简单的转换操作
                result = input;
                if (condition) {
                    const transformer = new Function('input', 'param', condition);
                    result = transformer(input, parameter);
                }
                break;

            case 'sort':
                if (Array.isArray(input)) {
                    const comparator = condition ?
                        new Function('a', 'b', `return ${condition}`) :
                        (a, b) => String(a).localeCompare(String(b));
                    result = [...input].sort(comparator);
                } else {
                    throw new Error('Sort operation requires array input');
                }
                break;

            case 'split':
                const separator = parameter || ',';
                result = String(input).split(separator);
                break;

            case 'join':
                const joinSeparator = parameter || ',';
                if (Array.isArray(input)) {
                    result = input.join(joinSeparator);
                } else {
                    result = String(input);
                }
                break;

            case 'math':
                const mathOperations = {
                    add: (a, b) => a + b,
                    subtract: (a, b) => a - b,
                    multiply: (a, b) => a * b,
                    divide: (a, b) => a / b
                };
                const mathOp = parameter || 'add';
                if (typeof mathOperations[mathOp] === 'function') {
                    result = mathOperations[mathOp](input, parseFloat(condition) || 0);
                } else {
                    throw new Error(`Unknown math operation: ${mathOp}`);
                }
                break;

            default:
                result = input;
        }

        return { result };
    }
}

window.ProcessNode = ProcessNode;

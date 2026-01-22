// 循环节点
class LoopNode extends BaseNode {
    constructor(config = {}) {
        super({
            type: 'loop',
            title: '循环处理',
            ...config
        });

        this.data = {
            loopType: {
                label: '循环类型',
                value: config.data?.loopType?.value || 'forEach',
                type: 'select',
                options: [
                    { value: 'forEach', label: '遍历数组' },
                    { value: 'times', label: '重复N次' },
                    { value: 'while', label: '条件循环' },
                    { value: 'range', label: '范围循环' }
                ]
            },
            iterations: {
                label: '迭代次数',
                value: config.data?.iterations?.value || 10,
                type: 'number'
            },
            condition: {
                label: '循环条件',
                value: config.data?.condition?.value || 'true',
                type: 'textarea'
            },
            start: {
                label: '起始值',
                value: config.data?.start?.value || 0,
                type: 'number'
            },
            end: {
                label: '结束值',
                value: config.data?.end?.value || 10,
                type: 'number'
            },
            step: {
                label: '步长',
                value: config.data?.step?.value || 1,
                type: 'number'
            }
        };

        this.inputs = [
            { name: 'input', label: '输入数据', dtype: 'any' }
        ];

        this.outputs = [
            { name: 'result', label: '结果', dtype: 'array' },
            { name: 'index', label: '索引', dtype: 'number' }
        ];
    }

    async process(inputs) {
        const input = inputs.input;
        const loopType = this.data.loopType.value;
        let result = [];

        switch (loopType) {
            case 'forEach':
                if (Array.isArray(input)) {
                    result = input;
                } else {
                    throw new Error('forEach requires array input');
                }
                break;

            case 'times':
                const iterations = parseInt(this.data.iterations.value) || 0;
                for (let i = 0; i < iterations; i++) {
                    result.push(i);
                }
                break;

            case 'while':
                let condition = new Function('input', `return ${this.data.condition.value}`);
                let tempInput = input;
                while (condition(tempInput)) {
                    result.push(tempInput);
                    // 防止无限循环
                    if (result.length > 10000) {
                        throw new Error('Loop exceeded maximum iterations');
                    }
                    tempInput = tempInput;
                }
                break;

            case 'range':
                const start = parseInt(this.data.start.value) || 0;
                const end = parseInt(this.data.end.value) || 10;
                const step = parseInt(this.data.step.value) || 1;
                for (let i = start; i < end; i += step) {
                    result.push(i);
                }
                break;
        }

        return { result, index: result.length - 1 };
    }
}

window.LoopNode = LoopNode;

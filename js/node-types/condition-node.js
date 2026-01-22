// 条件节点
class ConditionNode extends BaseNode {
    constructor(config = {}) {
        super({
            type: 'condition',
            title: '条件判断',
            ...config
        });

        this.data = {
            operator: {
                label: '操作符',
                value: config.data?.operator?.value || '==',
                type: 'select',
                options: [
                    { value: '==', label: '等于' },
                    { value: '!=', label: '不等于' },
                    { value: '>', label: '大于' },
                    { value: '<', label: '小于' },
                    { value: '>=', label: '大于等于' },
                    { value: '<=', label: '小于等于' },
                    { value: '&&', label: '逻辑与' },
                    { value: '||', label: '逻辑或' }
                ]
            },
            compareValue: {
                label: '比较值',
                value: config.data?.compareValue?.value || '',
                type: 'text'
            },
            trueValue: {
                label: '真值输出',
                value: config.data?.trueValue?.value !== undefined ? config.data.trueValue.value : 'true',
                type: 'text'
            },
            falseValue: {
                label: '假值输出',
                value: config.data?.falseValue?.value !== undefined ? config.data.falseValue.value : 'false',
                type: 'text'
            }
        };

        this.inputs = [
            { name: 'input', label: '输入值', dtype: 'any' }
        ];

        this.outputs = [
            { name: 'result', label: '结果', dtype: 'any' }
        ];
    }

    async process(inputs) {
        const input = inputs.input;
        const operator = this.data.operator.value;
        const compareValue = this.parseValue(this.data.compareValue.value);
        const trueValue = this.parseValue(this.data.trueValue.value);
        const falseValue = this.parseValue(this.data.falseValue.value);

        let condition = false;

        switch (operator) {
            case '==':
                condition = input == compareValue;
                break;
            case '!=':
                condition = input != compareValue;
                break;
            case '>':
                condition = input > compareValue;
                break;
            case '<':
                condition = input < compareValue;
                break;
            case '>=':
                condition = input >= compareValue;
                break;
            case '<=':
                condition = input <= compareValue;
                break;
            case '&&':
                condition = input && compareValue;
                break;
            case '||':
                condition = input || compareValue;
                break;
        }

        return { result: condition ? trueValue : falseValue };
    }

    parseValue(value) {
        // 尝试解析为数字
        if (!isNaN(value) && value !== '') {
            return Number(value);
        }
        // 尝试解析为布尔值
        if (value === 'true') return true;
        if (value === 'false') return false;
        // 尝试解析为JSON
        try {
            return JSON.parse(value);
        } catch {
            return value;
        }
    }
}

window.ConditionNode = ConditionNode;

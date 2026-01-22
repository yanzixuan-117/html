// 数据节点
class DataNode extends BaseNode {
    constructor(config = {}) {
        super({
            type: 'data',
            title: '数据源',
            ...config
        });

        this.data = {
            dataType: {
                label: '数据类型',
                value: config.data?.dataType?.value || 'string',
                type: 'select',
                options: [
                    { value: 'string', label: '字符串' },
                    { value: 'number', label: '数字' },
                    { value: 'boolean', label: '布尔值' },
                    { value: 'json', label: 'JSON' },
                    { value: 'array', label: '数组' }
                ]
            },
            value: {
                label: '数据值',
                value: config.data?.value?.value || '',
                type: 'textarea'
            },
            constant: {
                label: '常量模式',
                value: config.data?.constant?.value !== undefined ? config.data.constant.value : true,
                type: 'checkbox'
            }
        };

        this.outputs = [
            { name: 'data', label: '数据', dtype: 'any' }
        ];
    }

    async process(inputs) {
        const dataType = this.data.dataType.value;
        let value = this.data.value.value;

        // 根据数据类型转换值
        switch (dataType) {
            case 'number':
                value = parseFloat(value) || 0;
                break;
            case 'boolean':
                value = Boolean(value);
                break;
            case 'json':
                try {
                    value = JSON.parse(value);
                } catch (e) {
                    throw new Error('Invalid JSON format');
                }
                break;
            case 'array':
                try {
                    value = JSON.parse(value);
                    if (!Array.isArray(value)) {
                        throw new Error('Value must be an array');
                    }
                } catch (e) {
                    value = [];
                }
                break;
        }

        return { data: value };
    }
}

window.DataNode = DataNode;

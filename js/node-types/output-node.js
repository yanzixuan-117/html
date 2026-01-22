// 输出节点
class OutputNode extends BaseNode {
    constructor(config = {}) {
        super({
            type: 'output',
            title: '输出目标',
            ...config
        });

        this.data = {
            outputType: {
                label: '输出类型',
                value: config.data?.outputType?.value || 'console',
                type: 'select',
                options: [
                    { value: 'console', label: '控制台' },
                    { value: 'alert', label: '弹窗' },
                    { value: 'download', label: '下载文件' },
                    { value: 'element', label: '页面元素' }
                ]
            },
            format: {
                label: '输出格式',
                value: config.data?.format?.value || 'json',
                type: 'select',
                options: [
                    { value: 'json', label: 'JSON' },
                    { value: 'text', label: '文本' },
                    { value: 'csv', label: 'CSV' }
                ]
            },
            filename: {
                label: '文件名',
                value: config.data?.filename?.value || 'output',
                type: 'text'
            },
            elementId: {
                label: '元素ID',
                value: config.data?.elementId?.value || '',
                type: 'text'
            }
        };

        this.inputs = [
            { name: 'data', label: '数据', dtype: 'any' }
        ];
    }

    async process(inputs) {
        const data = inputs.data;
        const outputType = this.data.outputType.value;
        const format = this.data.format.value;

        let output;

        // 格式化输出
        switch (format) {
            case 'json':
                output = JSON.stringify(data, null, 2);
                break;
            case 'csv':
                if (Array.isArray(data)) {
                    const headers = Object.keys(data[0] || {});
                    const rows = data.map(row => headers.map(h => row[h]).join(','));
                    output = [headers.join(','), ...rows].join('\n');
                } else {
                    output = String(data);
                }
                break;
            default:
                output = String(data);
        }

        // 输出数据
        switch (outputType) {
            case 'console':
                console.log('Output:', data);
                break;

            case 'alert':
                alert(output);
                break;

            case 'download':
                const filename = `${this.data.filename.value}.${format === 'csv' ? 'csv' : 'json'}`;
                Utils.downloadFile(output, filename);
                break;

            case 'element':
                const elementId = this.data.elementId.value;
                const element = document.getElementById(elementId);
                if (element) {
                    element.textContent = output;
                } else {
                    Utils.showNotification(`Element with ID "${elementId}" not found`, 'error');
                }
                break;
        }

        return { success: true, output };
    }
}

window.OutputNode = OutputNode;

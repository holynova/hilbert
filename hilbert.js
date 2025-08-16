class HilbertCurve {
    constructor(canvas) {
        this.canvas = canvas;
        this.setupHighDPICanvas();
        this.ctx = canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
        this.points = [];
        this.animationId = null;
        this.isAnimating = false;
    }

    // 设置高DPI canvas
    setupHighDPICanvas() {
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();
        
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        
        const ctx = this.canvas.getContext('2d');
        ctx.scale(dpr, dpr);
    }

    // 计算希尔伯特曲线的点坐标
    hilbert2D(n, x, y, xi, xj, yi, yj, points) {
        if (n <= 0) {
            points.push({
                x: x + (xi + yi) / 2,
                y: y + (xj + yj) / 2
            });
        } else {
            this.hilbert2D(n - 1, x, y, yi / 2, yj / 2, xi / 2, xj / 2, points);
            this.hilbert2D(n - 1, x + xi / 2, y + xj / 2, xi / 2, xj / 2, yi / 2, yj / 2, points);
            this.hilbert2D(n - 1, x + xi / 2 + yi / 2, y + xj / 2 + yj / 2, xi / 2, xj / 2, yi / 2, yj / 2, points);
            this.hilbert2D(n - 1, x + xi / 2 + yi, y + xj / 2 + yj, -yi / 2, -yj / 2, -xi / 2, -xj / 2, points);
        }
    }

    // 生成希尔伯特曲线的所有点
    generatePoints(order) {
        const points = [];
        const size = Math.pow(2, order);
        
        this.hilbert2D(order, 0, 0, size, 0, 0, size, points);
        
        // 获取画布实际显示尺寸（考虑高DPI）
        const rect = this.canvas.getBoundingClientRect();
        const displayWidth = rect.width;
        const displayHeight = rect.height;
        
        // 自适应边距和缩放
        const padding = Math.min(displayWidth, displayHeight) * 0.1; // 10%边距
        const availableWidth = displayWidth - 2 * padding;
        const availableHeight = displayHeight - 2 * padding;
        
        // 保持正方形比例进行缩放
        const scale = Math.min(availableWidth, availableHeight) / (size - 1);
        
        // 计算居中偏移
        const offsetX = (displayWidth - (size - 1) * scale) / 2;
        const offsetY = (displayHeight - (size - 1) * scale) / 2;
        
        return points.map(point => ({
            x: point.x * scale + offsetX,
            y: point.y * scale + offsetY
        }));
    }

    // 清除画布
    clear() {
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();
        this.ctx.clearRect(0, 0, rect.width, rect.height);
        this.points = [];
        this.updatePointCount();
    }

    // 绘制曲线
    draw(order, color = '#2563eb', lineWidth = 2) {
        this.clear();
        this.points = this.generatePoints(order);
        
        if (this.points.length === 0) return;

        this.ctx.save();
        
        // 设置精确的绘制参数
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth;
        this.ctx.lineCap = 'butt';
        this.ctx.lineJoin = 'miter';
        this.ctx.miterLimit = 1;
        this.ctx.globalAlpha = 1.0;
        this.ctx.globalCompositeOperation = 'source-over';

        // 使用整数坐标避免亚像素渲染
        this.ctx.beginPath();
        this.ctx.moveTo(Math.round(this.points[0].x), Math.round(this.points[0].y));
        
        for (let i = 1; i < this.points.length; i++) {
            this.ctx.lineTo(Math.round(this.points[i].x), Math.round(this.points[i].y));
        }
        
        this.ctx.stroke();
        this.ctx.restore();
        this.updatePointCount();
    }

    // 动画绘制
    animate(order, color = '#2563eb', lineWidth = 2, speed = 20) {
        this.clear();
        this.points = this.generatePoints(order);
        
        if (this.points.length === 0) return;

        this.isAnimating = true;
        let currentIndex = 0;

        this.ctx.save();
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth;
        this.ctx.lineCap = 'butt';
        this.ctx.lineJoin = 'miter';
        this.ctx.miterLimit = 1;
        this.ctx.globalAlpha = 1.0;
        this.ctx.globalCompositeOperation = 'source-over';

        const animate = () => {
            if (currentIndex >= this.points.length - 1) {
                this.isAnimating = false;
                this.ctx.restore();
                return;
            }

            this.ctx.beginPath();
            this.ctx.moveTo(Math.round(this.points[currentIndex].x), Math.round(this.points[currentIndex].y));
            this.ctx.lineTo(Math.round(this.points[currentIndex + 1].x), Math.round(this.points[currentIndex + 1].y));
            this.ctx.stroke();

            currentIndex++;
            this.updatePointCount(currentIndex + 1);

            if (this.isAnimating) {
                this.animationId = setTimeout(() => {
                    requestAnimationFrame(animate);
                }, speed);
            }
        };

        // 绘制起始点
        this.ctx.beginPath();
        this.ctx.arc(Math.round(this.points[0].x), Math.round(this.points[0].y), lineWidth * 2, 0, 2 * Math.PI);
        this.ctx.fillStyle = color;
        this.ctx.fill();

        requestAnimationFrame(animate);
    }

    // 停止动画
    stopAnimation() {
        this.isAnimating = false;
        if (this.animationId) {
            clearTimeout(this.animationId);
            this.animationId = null;
        }
    }

    // 更新点数显示
    updatePointCount(count = null) {
        const pointCountElement = document.getElementById('pointCount');
        if (pointCountElement) {
            pointCountElement.textContent = count || this.points.length;
        }
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', function() {
    const canvas = document.getElementById('hilbertCanvas');
    const hilbert = new HilbertCurve(canvas);

    // 获取控件元素
    const orderSlider = document.getElementById('order');
    const orderValue = document.getElementById('order-value');
    const speedSelect = document.getElementById('speed');
    const colorInput = document.getElementById('color');
    const lineWidthSlider = document.getElementById('lineWidth');
    const lineWidthValue = document.getElementById('lineWidth-value');
    const drawBtn = document.getElementById('drawBtn');
    const clearBtn = document.getElementById('clearBtn');
    const animateBtn = document.getElementById('animateBtn');

    // 更新显示值
    orderSlider.addEventListener('input', (e) => {
        orderValue.textContent = e.target.value;
    });

    lineWidthSlider.addEventListener('input', (e) => {
        lineWidthValue.textContent = e.target.value;
    });

    // 绘制按钮事件
    drawBtn.addEventListener('click', () => {
        hilbert.stopAnimation();
        const order = parseInt(orderSlider.value);
        const color = colorInput.value;
        const lineWidth = parseInt(lineWidthSlider.value);
        hilbert.draw(order, color, lineWidth);
    });

    // 清除按钮事件
    clearBtn.addEventListener('click', () => {
        hilbert.stopAnimation();
        hilbert.clear();
    });

    // 动画按钮事件
    animateBtn.addEventListener('click', () => {
        hilbert.stopAnimation();
        const order = parseInt(orderSlider.value);
        const color = colorInput.value;
        const lineWidth = parseInt(lineWidthSlider.value);
        const speed = parseInt(speedSelect.value);
        
        if (speed === 0) {
            hilbert.draw(order, color, lineWidth);
        } else {
            hilbert.animate(order, color, lineWidth, speed);
        }
    });

    // 响应式画布大小调整
    function resizeCanvas() {
        const container = document.querySelector('.canvas-container');
        const maxWidth = Math.min(600, container.clientWidth - 60);
        
        canvas.style.width = maxWidth + 'px';
        canvas.style.height = maxWidth + 'px';
        
        hilbert.setupHighDPICanvas();
        
        // 重新绘制当前曲线
        if (hilbert.points.length > 0) {
            const order = parseInt(orderSlider.value);
            const color = colorInput.value;
            const lineWidth = parseInt(lineWidthSlider.value);
            hilbert.draw(order, color, lineWidth);
        }
    }

    // 初始调整大小并绘制默认曲线（5阶白色快速动画）
    resizeCanvas();
    setTimeout(() => {
        hilbert.animate(5, '#ffffff', 2, 5);
    }, 500);

    // 监听窗口大小变化
    window.addEventListener('resize', resizeCanvas);

    // 防止页面刷新时丢失状态
    window.addEventListener('beforeunload', () => {
        hilbert.stopAnimation();
    });
});
/**
 * BrushTool - Freehand drawing/brush tool
 * Allows users to draw on the canvas with customizable brush settings
 */
class BrushTool {
    constructor() {
        this.type = 'brush';
        this.isDrawing = false;
        this.points = [];
        this.strokes = []; // All completed strokes

        // Brush settings
        this.brushSize = 5;
        this.brushColor = '#ffffff';
        this.brushOpacity = 1;
    }

    /**
     * Set brush size
     * @param {number} size - Brush size in pixels
     */
    setBrushSize(size) {
        this.brushSize = size;
    }

    /**
     * Set brush color
     * @param {string} color - Brush color (hex)
     */
    setBrushColor(color) {
        this.brushColor = color;
    }

    /**
     * Set brush opacity
     * @param {number} opacity - Opacity (0-1)
     */
    setBrushOpacity(opacity) {
        this.brushOpacity = opacity;
    }

    /**
     * Start drawing stroke
     * @param {number} x - Start X position
     * @param {number} y - Start Y position
     */
    startDraw(x, y) {
        this.isDrawing = true;
        this.points = [{ x, y }];
    }

    /**
     * Continue drawing stroke
     * @param {number} x - Current X position
     * @param {number} y - Current Y position
     */
    updateDraw(x, y) {
        if (!this.isDrawing) return;
        this.points.push({ x, y });
    }

    /**
     * End drawing and save stroke
     * @param {number} x - End X position
     * @param {number} y - End Y position
     * @returns {Object} Stroke data
     */
    endDraw(x, y) {
        if (!this.isDrawing) return null;

        this.points.push({ x, y });
        this.isDrawing = false;

        if (this.points.length < 2) return null;

        const stroke = {
            type: 'brush',
            points: [...this.points],
            size: this.brushSize,
            color: this.brushColor,
            opacity: this.brushOpacity
        };

        this.strokes.push(stroke);
        this.points = [];
        return stroke;
    }

    /**
     * Render preview during drawing
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderPreview(ctx) {
        if (!this.isDrawing || this.points.length < 2) return;

        ctx.save();
        ctx.strokeStyle = this.brushColor;
        ctx.lineWidth = this.brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = this.brushOpacity;

        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);

        for (let i = 1; i < this.points.length; i++) {
            ctx.lineTo(this.points[i].x, this.points[i].y);
        }

        ctx.stroke();
        ctx.restore();
    }

    /**
     * Render a completed stroke
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} stroke - Stroke data
     */
    render(ctx, stroke) {
        const { points, size, color, opacity } = stroke;
        if (!points || points.length < 2) return;

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = opacity;

        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
        }

        ctx.stroke();
        ctx.restore();
    }

    /**
     * Render all strokes
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderAllStrokes(ctx) {
        this.strokes.forEach(stroke => this.render(ctx, stroke));
    }

    /**
     * Get all strokes
     * @returns {Array} All strokes
     */
    getStrokes() {
        return this.strokes;
    }

    /**
     * Clear all strokes
     */
    clearStrokes() {
        this.strokes = [];
    }

    /**
     * Remove last stroke (undo)
     * @returns {Object|null} Removed stroke
     */
    removeLastStroke() {
        return this.strokes.pop() || null;
    }

    /**
     * Add stroke (redo)
     * @param {Object} stroke - Stroke to add
     */
    addStroke(stroke) {
        this.strokes.push(stroke);
    }

    /**
     * Scale strokes for export
     * @param {number} scale - Scale factor
     * @returns {Array} Scaled strokes
     */
    scaleStrokes(scale) {
        return this.strokes.map(stroke => ({
            ...stroke,
            points: stroke.points.map(p => ({
                x: p.x * scale,
                y: p.y * scale
            })),
            size: stroke.size * scale
        }));
    }

    /**
     * Check if point is near any stroke (for selection, future use)
     * @param {number} x - Point X
     * @param {number} y - Point Y
     * @returns {boolean} True if near a stroke
     */
    isPointNearStroke(x, y) {
        for (const stroke of this.strokes) {
            for (const point of stroke.points) {
                const dist = Math.sqrt((point.x - x) ** 2 + (point.y - y) ** 2);
                if (dist < stroke.size + 5) return true;
            }
        }
        return false;
    }

    getStrokeAtPoint(x, y) {
        const hitPad = 8;
        for (let i = this.strokes.length - 1; i >= 0; i--) {
            const stroke = this.strokes[i];
            const pts = stroke.points;
            if (!pts || pts.length < 2) continue;
            const threshold = Math.max(stroke.size / 2, 6) + hitPad;
            for (let j = 0; j < pts.length - 1; j++) {
                const a = pts[j];
                const b = pts[j + 1];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const lenSq = dx * dx + dy * dy;
                const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / lenSq));
                const px = a.x + t * dx;
                const py = a.y + t * dy;
                if (Math.hypot(x - px, y - py) <= threshold) return i;
            }
        }
        return -1;
    }

    moveStrokeBy(index, dx, dy) {
        const stroke = this.strokes[index];
        if (!stroke || !stroke.points) return;
        stroke.points = stroke.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
    }

    deleteStroke(index) {
        if (index >= 0 && index < this.strokes.length) {
            this.strokes.splice(index, 1);
        }
    }

    /**
     * Reset tool state
     */
    reset() {
        this.isDrawing = false;
        this.points = [];
        this.strokes = [];
    }
}

/**
 * FreeDrawTool - Free-form drawing selection tool
 * Allows users to create custom shape selections by drawing
 */
class FreeDrawTool {
    constructor() {
        this.type = 'freedraw';
        this.points = [];
        this.isActive = false;
        this.minPointDistance = 5;
    }

    /**
     * Start drawing path
     * @param {number} x - Start X position
     * @param {number} y - Start Y position
     */
    startDraw(x, y) {
        this.points = [{ x, y }];
        this.isActive = true;
    }

    /**
     * Update path as mouse moves
     * @param {number} x - Current X position
     * @param {number} y - Current Y position
     */
    updateDraw(x, y) {
        if (!this.isActive) return;

        const lastPoint = this.points[this.points.length - 1];
        const distance = CanvasUtils.distance(lastPoint.x, lastPoint.y, x, y);

        // Only add point if far enough from last point
        if (distance >= this.minPointDistance) {
            this.points.push({ x, y });
        }
    }

    /**
     * End drawing and return selection data
     * @param {number} x - End X position
     * @param {number} y - End Y position
     * @returns {Object} Path selection data
     */
    endDraw(x, y) {
        this.points.push({ x, y });
        this.isActive = false;

        // Simplify and smooth the path
        const simplifiedPoints = this.simplifyPath(this.points);

        return {
            type: 'freedraw',
            points: simplifiedPoints,
            bounds: this.calculateBounds(simplifiedPoints)
        };
    }

    /**
     * Simplify path by removing redundant points
     * @param {Array} points - Original points
     * @returns {Array} Simplified points
     */
    simplifyPath(points) {
        if (points.length < 3) return points;

        // Douglas-Peucker algorithm (simplified)
        const tolerance = 3;
        const simplified = [points[0]];

        for (let i = 1; i < points.length - 1; i++) {
            const prev = simplified[simplified.length - 1];
            const next = points[i + 1];
            const curr = points[i];

            // Calculate perpendicular distance
            const dx = next.x - prev.x;
            const dy = next.y - prev.y;
            const length = Math.sqrt(dx * dx + dy * dy);

            if (length > 0) {
                const distance = Math.abs(dy * curr.x - dx * curr.y + next.x * prev.y - next.y * prev.x) / length;

                if (distance > tolerance) {
                    simplified.push(curr);
                }
            }
        }

        simplified.push(points[points.length - 1]);
        return simplified;
    }

    /**
     * Calculate bounding box of points
     * @param {Array} points - Path points
     * @returns {{x: number, y: number, width: number, height: number}} Bounds
     */
    calculateBounds(points) {
        if (!points || points.length === 0) {
            return { x: 0, y: 0, width: 0, height: 0 };
        }

        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        points.forEach(p => {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x);
            maxY = Math.max(maxY, p.y);
        });

        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY
        };
    }

    /**
     * Render preview during drawing
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderPreview(ctx) {
        if (!this.isActive || this.points.length < 2) return;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);

        for (let i = 1; i < this.points.length; i++) {
            ctx.lineTo(this.points[i].x, this.points[i].y);
        }

        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Render completed selection
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} selection - Selection data
     * @param {boolean} isActive - Whether this selection is active
     */
    render(ctx, selection, isActive = false) {
        const { points } = selection;
        if (!points || points.length < 2) return;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
        }

        ctx.closePath();
        ctx.fillStyle = isActive ? 'rgba(59, 130, 246, 0.06)' : 'rgba(59, 130, 246, 0.03)';
        ctx.fill();

        ctx.strokeStyle = isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = isActive ? 2 : 1.5;
        ctx.setLineDash(isActive ? [6, 4] : [8, 4]);
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Check if point is inside selection using ray casting
     * @param {number} x - Point X
     * @param {number} y - Point Y
     * @param {Object} selection - Selection data
     * @returns {boolean} True if inside
     */
    isPointInside(x, y, selection) {
        if (!selection || !selection.points || selection.points.length < 3) {
            return false;
        }

        const points = selection.points;
        let inside = false;

        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            const xi = points[i].x, yi = points[i].y;
            const xj = points[j].x, yj = points[j].y;

            const intersect = ((yi > y) !== (yj > y)) &&
                (x < (xj - xi) * (y - yi) / (yj - yi) + xi);

            if (intersect) inside = !inside;
        }

        return inside;
    }

    /**
     * Get selection center
     * @param {Object} selection - Selection data
     * @returns {{x: number, y: number}} Center point
     */
    getCenter(selection) {
        if (!selection.bounds) {
            selection.bounds = this.calculateBounds(selection.points);
        }

        return {
            x: selection.bounds.x + selection.bounds.width / 2,
            y: selection.bounds.y + selection.bounds.height / 2
        };
    }

    /**
     * Get selection bounding box
     * @param {Object} selection - Selection data
     * @returns {{x: number, y: number, width: number, height: number}} Bounds
     */
    getBounds(selection) {
        if (!selection.bounds) {
            selection.bounds = this.calculateBounds(selection.points);
        }
        return selection.bounds;
    }

    /**
     * Move selection to new center
     * @param {Object} selection - Selection data
     * @param {number} centerX - New center X
     * @param {number} centerY - New center Y
     */
    moveTo(selection, centerX, centerY) {
        const currentCenter = this.getCenter(selection);
        const dx = centerX - currentCenter.x;
        const dy = centerY - currentCenter.y;

        selection.points = selection.points.map(p => ({
            x: p.x + dx,
            y: p.y + dy
        }));

        selection.bounds = this.calculateBounds(selection.points);
    }

    /**
     * Resize selection (simplified - uniform scale from center)
     * @param {Object} selection - Selection data
     * @param {number} x - Mouse X
     * @param {number} y - Mouse Y
     * @param {number} handleIndex - Handle being dragged
     */
    resize(selection, x, y, handleIndex) {
        // Free draw doesn't support handle-based resizing
        // Could implement uniform scaling in the future
    }

    /**
     * Create clipping path for selection
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} selection - Selection data
     */
    createClipPath(ctx, selection) {
        const { points } = selection;
        if (!points || points.length < 3) return;

        ctx.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
        }

        ctx.closePath();
    }

    /**
     * Create mask (legacy method)
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} selection - Selection data
     */
    createMask(ctx, selection) {
        this.createClipPath(ctx, selection);
        ctx.clip();
    }

    /**
     * Scale selection for export
     * @param {Object} selection - Selection data
     * @param {number} scale - Scale factor
     * @returns {Object} Scaled selection
     */
    scaleSelection(selection, scale) {
        const scaledPoints = selection.points.map(p => ({
            x: p.x * scale,
            y: p.y * scale
        }));

        return {
            type: 'freedraw',
            points: scaledPoints,
            bounds: this.calculateBounds(scaledPoints)
        };
    }

    /**
     * Reset tool state
     */
    reset() {
        this.points = [];
        this.isActive = false;
    }
}

/**
 * CircleTool - Circular selection tool
 * Allows users to create and manipulate circular selections
 */
class CircleTool {
    constructor() {
        this.type = 'circle';
        this.startX = 0;
        this.startY = 0;
        this.currentX = 0;
        this.currentY = 0;
        this.isActive = false;
    }

    /**
     * Start drawing circle
     * @param {number} x - Start X position
     * @param {number} y - Start Y position
     */
    startDraw(x, y) {
        this.startX = x;
        this.startY = y;
        this.currentX = x;
        this.currentY = y;
        this.isActive = true;
    }

    /**
     * Update circle as mouse moves
     * @param {number} x - Current X position
     * @param {number} y - Current Y position
     */
    updateDraw(x, y) {
        this.currentX = x;
        this.currentY = y;
    }

    /**
     * End drawing and return selection data
     * @param {number} x - End X position
     * @param {number} y - End Y position
     * @returns {Object} Circle selection data
     */
    endDraw(x, y) {
        this.currentX = x;
        this.currentY = y;
        this.isActive = false;

        const centerX = (this.startX + this.currentX) / 2;
        const centerY = (this.startY + this.currentY) / 2;
        const radiusX = Math.abs(this.currentX - this.startX) / 2;
        const radiusY = Math.abs(this.currentY - this.startY) / 2;
        const radius = Math.max(radiusX, radiusY, 10); // Minimum radius of 10

        return {
            type: 'circle',
            centerX,
            centerY,
            radius
        };
    }

    /**
     * Render preview during drawing
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderPreview(ctx) {
        if (!this.isActive) return;

        const centerX = (this.startX + this.currentX) / 2;
        const centerY = (this.startY + this.currentY) / 2;
        const radiusX = Math.abs(this.currentX - this.startX) / 2;
        const radiusY = Math.abs(this.currentY - this.startY) / 2;
        const radius = Math.max(radiusX, radiusY);

        // Draw semi-transparent fill
        ctx.save();
        ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();

        // Draw dashed border
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 4]);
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
        const { centerX, centerY, radius } = selection;

        ctx.save();
        ctx.fillStyle = isActive ? 'rgba(59, 130, 246, 0.06)' : 'rgba(59, 130, 246, 0.03)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = isActive ? 2 : 1.5;
        ctx.setLineDash(isActive ? [6, 4] : [8, 4]);
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Check if point is inside selection
     * @param {number} x - Point X
     * @param {number} y - Point Y
     * @param {Object} selection - Selection data
     * @returns {boolean} True if inside
     */
    isPointInside(x, y, selection) {
        if (!selection) return false;
        const { centerX, centerY, radius } = selection;
        return CanvasUtils.isPointInCircle(x, y, centerX, centerY, radius);
    }

    /**
     * Get selection center
     * @param {Object} selection - Selection data
     * @returns {{x: number, y: number}} Center point
     */
    getCenter(selection) {
        return {
            x: selection.centerX,
            y: selection.centerY
        };
    }

    /**
     * Get selection bounding box
     * @param {Object} selection - Selection data
     * @returns {{x: number, y: number, width: number, height: number}} Bounds
     */
    getBounds(selection) {
        const { centerX, centerY, radius } = selection;
        return {
            x: centerX - radius,
            y: centerY - radius,
            width: radius * 2,
            height: radius * 2
        };
    }

    /**
     * Move selection to new center
     * @param {Object} selection - Selection data
     * @param {number} x - New center X
     * @param {number} y - New center Y
     */
    moveTo(selection, x, y) {
        selection.centerX = x;
        selection.centerY = y;
    }

    /**
     * Resize selection based on handle
     * @param {Object} selection - Selection data
     * @param {number} x - Mouse X
     * @param {number} y - Mouse Y
     * @param {number} handleIndex - Handle being dragged
     */
    resize(selection, x, y, handleIndex) {
        const { centerX, centerY } = selection;
        const newRadius = Math.max(10, CanvasUtils.distance(x, y, centerX, centerY));
        selection.radius = newRadius;
    }

    /**
     * Create clipping path for selection
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} selection - Selection data
     */
    createClipPath(ctx, selection) {
        const { centerX, centerY, radius } = selection;
        ctx.moveTo(centerX + radius, centerY);
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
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
        return {
            type: 'circle',
            centerX: selection.centerX * scale,
            centerY: selection.centerY * scale,
            radius: selection.radius * scale
        };
    }

    /**
     * Reset tool state
     */
    reset() {
        this.startX = 0;
        this.startY = 0;
        this.currentX = 0;
        this.currentY = 0;
        this.isActive = false;
    }
}

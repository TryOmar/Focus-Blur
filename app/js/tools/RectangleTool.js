/**
 * RectangleTool - Rectangular selection tool
 * Allows users to create and manipulate rectangular selections
 */
class RectangleTool {
    constructor() {
        this.type = 'rectangle';
        this.startX = 0;
        this.startY = 0;
        this.currentX = 0;
        this.currentY = 0;
        this.isActive = false;
    }

    /**
     * Start drawing rectangle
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
     * Update rectangle as mouse moves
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
     * @returns {Object} Rectangle selection data
     */
    endDraw(x, y) {
        this.currentX = x;
        this.currentY = y;
        this.isActive = false;

        const rectX = Math.min(this.startX, this.currentX);
        const rectY = Math.min(this.startY, this.currentY);
        const width = Math.max(Math.abs(this.currentX - this.startX), 20);
        const height = Math.max(Math.abs(this.currentY - this.startY), 20);

        return {
            type: 'rectangle',
            x: rectX,
            y: rectY,
            width,
            height
        };
    }

    /**
     * Render preview during drawing
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderPreview(ctx) {
        if (!this.isActive) return;

        const x = Math.min(this.startX, this.currentX);
        const y = Math.min(this.startY, this.currentY);
        const width = Math.abs(this.currentX - this.startX);
        const height = Math.abs(this.currentY - this.startY);

        ctx.save();
        ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
        ctx.fillRect(x, y, width, height);

        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 4]);
        ctx.strokeRect(x, y, width, height);
        ctx.restore();
    }

    /**
     * Render completed selection
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} selection - Selection data
     * @param {boolean} isActive - Whether this selection is active
     */
    render(ctx, selection, isActive = false) {
        const { x, y, width, height } = selection;

        ctx.save();
        ctx.fillStyle = isActive ? 'rgba(59, 130, 246, 0.06)' : 'rgba(59, 130, 246, 0.03)';
        ctx.fillRect(x, y, width, height);

        ctx.strokeStyle = isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = isActive ? 2 : 1.5;
        ctx.setLineDash(isActive ? [6, 4] : [8, 4]);
        ctx.strokeRect(x, y, width, height);
        ctx.restore();
    }

    /**
     * Check if point is inside selection
     * @param {number} px - Point X
     * @param {number} py - Point Y
     * @param {Object} selection - Selection data
     * @returns {boolean} True if inside
     */
    isPointInside(px, py, selection) {
        if (!selection) return false;
        const { x, y, width, height } = selection;
        return CanvasUtils.isPointInRect(px, py, x, y, width, height);
    }

    /**
     * Get selection center
     * @param {Object} selection - Selection data
     * @returns {{x: number, y: number}} Center point
     */
    getCenter(selection) {
        return {
            x: selection.x + selection.width / 2,
            y: selection.y + selection.height / 2
        };
    }

    /**
     * Get selection bounding box
     * @param {Object} selection - Selection data
     * @returns {{x: number, y: number, width: number, height: number}} Bounds
     */
    getBounds(selection) {
        return {
            x: selection.x,
            y: selection.y,
            width: selection.width,
            height: selection.height
        };
    }

    /**
     * Move selection to new center
     * @param {Object} selection - Selection data
     * @param {number} centerX - New center X
     * @param {number} centerY - New center Y
     */
    moveTo(selection, centerX, centerY) {
        selection.x = centerX - selection.width / 2;
        selection.y = centerY - selection.height / 2;
    }

    /**
     * Resize selection based on handle
     * @param {Object} selection - Selection data
     * @param {number} x - Mouse X
     * @param {number} y - Mouse Y
     * @param {number} handleIndex - Handle being dragged (0-7)
     */
    resize(selection, x, y, handleIndex) {
        const minSize = 20;

        switch (handleIndex) {
            case 0: // Top-left
                const newWidth0 = selection.x + selection.width - x;
                const newHeight0 = selection.y + selection.height - y;
                if (newWidth0 >= minSize) {
                    selection.x = x;
                    selection.width = newWidth0;
                }
                if (newHeight0 >= minSize) {
                    selection.y = y;
                    selection.height = newHeight0;
                }
                break;
            case 1: // Top-right
                selection.width = Math.max(minSize, x - selection.x);
                const newHeight1 = selection.y + selection.height - y;
                if (newHeight1 >= minSize) {
                    selection.y = y;
                    selection.height = newHeight1;
                }
                break;
            case 2: // Bottom-left
                const newWidth2 = selection.x + selection.width - x;
                if (newWidth2 >= minSize) {
                    selection.x = x;
                    selection.width = newWidth2;
                }
                selection.height = Math.max(minSize, y - selection.y);
                break;
            case 3: // Bottom-right
                selection.width = Math.max(minSize, x - selection.x);
                selection.height = Math.max(minSize, y - selection.y);
                break;
            case 4: // Top-center
                const newHeight4 = selection.y + selection.height - y;
                if (newHeight4 >= minSize) {
                    selection.y = y;
                    selection.height = newHeight4;
                }
                break;
            case 5: // Bottom-center
                selection.height = Math.max(minSize, y - selection.y);
                break;
            case 6: // Left-center
                const newWidth6 = selection.x + selection.width - x;
                if (newWidth6 >= minSize) {
                    selection.x = x;
                    selection.width = newWidth6;
                }
                break;
            case 7: // Right-center
                selection.width = Math.max(minSize, x - selection.x);
                break;
        }
    }

    /**
     * Create clipping path for selection
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} selection - Selection data
     */
    createClipPath(ctx, selection) {
        const { x, y, width, height } = selection;
        ctx.rect(x, y, width, height);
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
            type: 'rectangle',
            x: selection.x * scale,
            y: selection.y * scale,
            width: selection.width * scale,
            height: selection.height * scale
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

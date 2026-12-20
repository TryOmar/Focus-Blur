/**
 * CanvasUtils - Utility functions for canvas operations
 * Provides helper methods for drawing, transformations, and calculations
 */
class CanvasUtils {
    /**
     * Get mouse position relative to canvas
     * @param {HTMLCanvasElement} canvas - Canvas element
     * @param {MouseEvent} event - Mouse event
     * @returns {{x: number, y: number}} Position coordinates
     */
    static getMousePosition(canvas, event) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        
        return {
            x: (event.clientX - rect.left) * scaleX,
            y: (event.clientY - rect.top) * scaleY
        };
    }

    /**
     * Calculate distance between two points
     * @param {number} x1 - First point X
     * @param {number} y1 - First point Y
     * @param {number} x2 - Second point X
     * @param {number} y2 - Second point Y
     * @returns {number} Distance
     */
    static distance(x1, y1, x2, y2) {
        return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    }

    /**
     * Check if point is inside circle
     * @param {number} px - Point X
     * @param {number} py - Point Y
     * @param {number} cx - Circle center X
     * @param {number} cy - Circle center Y
     * @param {number} radius - Circle radius
     * @returns {boolean} True if inside
     */
    static isPointInCircle(px, py, cx, cy, radius) {
        return this.distance(px, py, cx, cy) <= radius;
    }

    /**
     * Check if point is inside rectangle
     * @param {number} px - Point X
     * @param {number} py - Point Y
     * @param {number} rx - Rectangle X
     * @param {number} ry - Rectangle Y
     * @param {number} rw - Rectangle width
     * @param {number} rh - Rectangle height
     * @returns {boolean} True if inside
     */
    static isPointInRect(px, py, rx, ry, rw, rh) {
        return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
    }

    /**
     * Clamp value between min and max
     * @param {number} value - Value to clamp
     * @param {number} min - Minimum value
     * @param {number} max - Maximum value
     * @returns {number} Clamped value
     */
    static clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    /**
     * Create offscreen canvas with given dimensions
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     * @returns {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D}}
     */
    static createOffscreenCanvas(width, height) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        return { canvas, ctx };
    }

    /**
     * Apply blur to canvas context using StackBlur algorithm (simplified)
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} radius - Blur radius
     */
    static applyBlur(ctx, radius) {
        if (radius <= 0) return;
        ctx.filter = `blur(${radius}px)`;
    }

    /**
     * Clear canvas context
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     */
    static clearCanvas(ctx, width, height) {
        ctx.clearRect(0, 0, width, height);
    }

    /**
     * Draw dashed rectangle
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} width - Rectangle width
     * @param {number} height - Rectangle height
     * @param {string} color - Stroke color
     * @param {number} lineWidth - Line width
     */
    static drawDashedRect(ctx, x, y, width, height, color = '#6366f1', lineWidth = 2) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.setLineDash([8, 4]);
        ctx.strokeRect(x, y, width, height);
        ctx.restore();
    }

    /**
     * Draw dashed circle
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} x - Center X
     * @param {number} y - Center Y
     * @param {number} radius - Circle radius
     * @param {string} color - Stroke color
     * @param {number} lineWidth - Line width
     */
    static drawDashedCircle(ctx, x, y, radius, color = '#6366f1', lineWidth = 2) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Draw resize handles for selection
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} bounds - Bounding box {x, y, width, height}
     * @param {number} handleSize - Size of handles
     */
    static drawResizeHandles(ctx, bounds, handleSize = 8) {
        const { x, y, width, height } = bounds;
        const handles = [
            { x: x, y: y },                           // Top-left
            { x: x + width, y: y },                   // Top-right
            { x: x, y: y + height },                  // Bottom-left
            { x: x + width, y: y + height },          // Bottom-right
            { x: x + width / 2, y: y },               // Top-center
            { x: x + width / 2, y: y + height },      // Bottom-center
            { x: x, y: y + height / 2 },              // Left-center
            { x: x + width, y: y + height / 2 }       // Right-center
        ];

        ctx.save();
        handles.forEach(handle => {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#6366f1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(handle.x, handle.y, handleSize / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
        ctx.restore();

        return handles;
    }

    /**
     * Check which resize handle is at position
     * @param {number} x - Mouse X
     * @param {number} y - Mouse Y
     * @param {Array} handles - Array of handle positions
     * @param {number} tolerance - Click tolerance
     * @returns {number} Handle index or -1
     */
    static getHandleAtPosition(x, y, handles, tolerance = 10) {
        for (let i = 0; i < handles.length; i++) {
            if (this.distance(x, y, handles[i].x, handles[i].y) <= tolerance) {
                return i;
            }
        }
        return -1;
    }

    /**
     * Draw path from points array
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Array} points - Array of {x, y} points
     * @param {boolean} close - Whether to close the path
     * @param {string} strokeColor - Stroke color
     * @param {string} fillColor - Fill color
     */
    static drawPath(ctx, points, close = true, strokeColor = '#6366f1', fillColor = 'rgba(99, 102, 241, 0.2)') {
        if (points.length < 2) return;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        
        for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
        }
        
        if (close) {
            ctx.closePath();
            ctx.fillStyle = fillColor;
            ctx.fill();
        }
        
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 4]);
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Smooth path using Catmull-Rom splines
     * @param {Array} points - Array of {x, y} points
     * @param {number} tension - Curve tension
     * @returns {Array} Smoothed points
     */
    static smoothPath(points, tension = 0.5) {
        if (points.length < 3) return points;

        const smoothed = [];
        const segments = 10;

        for (let i = 0; i < points.length - 1; i++) {
            const p0 = points[i === 0 ? i : i - 1];
            const p1 = points[i];
            const p2 = points[i + 1];
            const p3 = points[i + 2 >= points.length ? i + 1 : i + 2];

            for (let t = 0; t < segments; t++) {
                const s = t / segments;
                const s2 = s * s;
                const s3 = s2 * s;

                const x = 0.5 * ((2 * p1.x) +
                    (-p0.x + p2.x) * s +
                    (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * s2 +
                    (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * s3);

                const y = 0.5 * ((2 * p1.y) +
                    (-p0.y + p2.y) * s +
                    (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * s2 +
                    (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * s3);

                smoothed.push({ x, y });
            }
        }

        smoothed.push(points[points.length - 1]);
        return smoothed;
    }
}

/**
 * TextTool - Text overlay tool
 * Allows users to add text on top of images
 */
class TextTool {
    constructor() {
        this.type = 'text';
        this.texts = []; // All text items
        this.activeTextIndex = -1;
        this.isEditing = false;

        // Text settings
        this.fontSize = 32;
        this.fontFamily = 'Inter, Arial, sans-serif';
        this.fontColor = '#ffffff';
        this.fontWeight = 'bold';
        this.textAlign = 'left';
    }

    /**
     * Set font size
     * @param {number} size - Font size in pixels
     */
    setFontSize(size) {
        this.fontSize = size;
    }

    /**
     * Set font color
     * @param {string} color - Font color (hex)
     */
    setFontColor(color) {
        this.fontColor = color;
    }

    /**
     * Set font family
     * @param {string} family - Font family
     */
    setFontFamily(family) {
        this.fontFamily = family;
    }

    /**
     * Set font weight
     * @param {string} weight - Font weight
     */
    setFontWeight(weight) {
        this.fontWeight = weight;
    }

    /**
     * Add new text at position
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {string} content - Text content
     * @returns {Object} Text item data
     */
    addText(x, y, content = '') {
        const textItem = {
            type: 'text',
            x,
            y,
            content,
            fontSize: this.fontSize,
            fontFamily: this.fontFamily,
            fontColor: this.fontColor,
            fontWeight: this.fontWeight,
            textAlign: this.textAlign
        };

        this.texts.push(textItem);
        this.activeTextIndex = this.texts.length - 1;
        return textItem;
    }

    /**
     * Update text content
     * @param {number} index - Text index
     * @param {string} content - New content
     */
    updateTextContent(index, content) {
        if (index >= 0 && index < this.texts.length) {
            this.texts[index].content = content;
        }
    }

    /**
     * Update active text content
     * @param {string} content - New content
     */
    updateActiveTextContent(content) {
        if (this.activeTextIndex >= 0) {
            this.texts[this.activeTextIndex].content = content;
        }
    }

    /**
     * Move text to new position
     * @param {number} index - Text index
     * @param {number} x - New X position
     * @param {number} y - New Y position
     */
    moveText(index, x, y) {
        if (index >= 0 && index < this.texts.length) {
            this.texts[index].x = x;
            this.texts[index].y = y;
        }
    }

    /**
     * Check if point is on any text
     * @param {number} x - Point X
     * @param {number} y - Point Y
     * @param {CanvasRenderingContext2D} ctx - Canvas context for measurement
     * @returns {number} Index of text at point, or -1
     */
    getTextAtPoint(x, y, ctx) {
        const pad = 8;
        for (let i = this.texts.length - 1; i >= 0; i--) {
            const text = this.texts[i];
            ctx.font = `${text.fontWeight} ${text.fontSize}px ${text.fontFamily}`;
            const metrics = ctx.measureText(text.content || ' ');

            const textWidth = Math.max(metrics.width, 20);
            const textHeight = text.fontSize;

            if (x >= text.x - pad && x <= text.x + textWidth + pad &&
                y >= text.y - textHeight - pad && y <= text.y + pad) {
                return i;
            }
        }
        return -1;
    }

    /**
     * Set active text
     * @param {number} index - Text index
     */
    setActiveText(index) {
        this.activeTextIndex = index;
    }

    /**
     * Get active text
     * @returns {Object|null} Active text item
     */
    getActiveText() {
        if (this.activeTextIndex >= 0 && this.activeTextIndex < this.texts.length) {
            return this.texts[this.activeTextIndex];
        }
        return null;
    }

    /**
     * Delete text by index
     * @param {number} index - Text index
     */
    deleteText(index) {
        if (index >= 0 && index < this.texts.length) {
            this.texts.splice(index, 1);
            if (this.activeTextIndex >= this.texts.length) {
                this.activeTextIndex = this.texts.length - 1;
            }
        }
    }

    /**
     * Delete active text
     */
    deleteActiveText() {
        this.deleteText(this.activeTextIndex);
    }

    /**
     * Render all text items
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderAllTexts(ctx) {
        this.texts.forEach((text, index) => {
            this.render(ctx, text, index === this.activeTextIndex);
        });
    }

    /**
     * Render a single text item
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} text - Text item data
     * @param {boolean} isActive - Whether this text is active
     */
    render(ctx, text, isActive = false) {
        ctx.save();

        ctx.font = `${text.fontWeight} ${text.fontSize}px ${text.fontFamily}`;
        ctx.fillStyle = text.fontColor;
        ctx.textAlign = text.textAlign;
        ctx.textBaseline = 'bottom';

        // Draw text shadow for visibility
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;

        ctx.fillText(text.content, text.x, text.y);

        // Draw selection box if active
        if (isActive) {
            const metrics = ctx.measureText(text.content);
            const textWidth = metrics.width;
            const textHeight = text.fontSize;

            ctx.shadowColor = 'transparent';
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(text.x - 4, text.y - textHeight - 4, textWidth + 8, textHeight + 8);
        }

        ctx.restore();
    }

    /**
     * Get all texts
     * @returns {Array} All text items
     */
    getTexts() {
        return this.texts;
    }

    /**
     * Clear all texts
     */
    clearTexts() {
        this.texts = [];
        this.activeTextIndex = -1;
    }

    /**
     * Scale texts for export
     * @param {number} scale - Scale factor
     * @returns {Array} Scaled text items
     */
    scaleTexts(scale) {
        return this.texts.map(text => ({
            ...text,
            x: text.x * scale,
            y: text.y * scale,
            fontSize: text.fontSize * scale
        }));
    }

    /**
     * Reset tool state
     */
    reset() {
        this.texts = [];
        this.activeTextIndex = -1;
        this.isEditing = false;
    }
}

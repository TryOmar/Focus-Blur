/**
 * BlurProcessor - Handles blur effect application
 * Applies selective blur based on multiple selection masks
 */
class BlurProcessor {
    /**
     * Create BlurProcessor instance
     * @param {HTMLCanvasElement} mainCanvas - Main canvas
     * @param {ImageHandler} imageHandler - Image handler instance
     * @param {SelectionManager} selectionManager - Selection manager instance
     */
    constructor(mainCanvas, imageHandler, selectionManager) {
        this.mainCanvas = mainCanvas;
        this.ctx = mainCanvas.getContext('2d');
        this.imageHandler = imageHandler;
        this.selectionManager = selectionManager;
        this.blurRadius = 10;
        this.isProcessing = false;
        this.requestId = null;
        this.tools = null;
        this.brushTool = null;
        this.textTool = null;
    }

    /**
     * Set tools reference
     * @param {Object} tools - Tools object
     */
    setTools(tools) {
        this.tools = tools;
    }

    /**
     * Set brush tool reference
     * @param {BrushTool} brushTool - Brush tool instance
     */
    setBrushTool(brushTool) {
        this.brushTool = brushTool;
    }

    /**
     * Set text tool reference
     * @param {TextTool} textTool - Text tool instance
     */
    setTextTool(textTool) {
        this.textTool = textTool;
    }

    /**
     * Set blur radius
     * @param {number} radius - Blur radius in pixels
     */
    setBlurRadius(radius) {
        this.blurRadius = radius;
        this.applyBlur();
    }

    /**
     * Get current blur radius
     * @returns {number} Blur radius
     */
    getBlurRadius() {
        return this.blurRadius;
    }

    /**
     * Apply blur effect with current settings
     */
    applyBlur() {
        if (this.requestId) {
            cancelAnimationFrame(this.requestId);
        }

        this.requestId = requestAnimationFrame(() => {
            this.processBlur();
        });
    }

    /**
     * Process blur effect with multiple selections
     */
    processBlur() {
        if (!this.imageHandler.hasImage()) return;
        if (this.isProcessing) return;

        this.isProcessing = true;

        const img = this.imageHandler.getOriginalImage();
        const { width, height } = this.imageHandler.getDimensions();
        const selections = this.selectionManager.getSelections();

        // Clear canvas
        this.ctx.clearRect(0, 0, width, height);

        if (!selections || selections.length === 0) {
            // No selections - just draw original image
            this.ctx.drawImage(img, 0, 0, width, height);
            this.isProcessing = false;
            return;
        }

        // Step 1: Draw blurred version of entire image
        this.ctx.save();
        this.ctx.filter = `blur(${this.blurRadius}px)`;
        this.ctx.drawImage(img, 0, 0, width, height);
        this.ctx.restore();

        // Step 2: Draw sharp version in all selection areas using clipping
        this.ctx.save();

        // Create combined clipping path for all selections
        this.ctx.beginPath();
        selections.forEach(sel => {
            const tool = this.tools ? this.tools[sel.type] : null;
            if (tool) {
                tool.createClipPath(this.ctx, sel);
            }
        });
        this.ctx.clip();

        // Draw sharp image within combined clip
        this.ctx.filter = 'none';
        this.ctx.drawImage(img, 0, 0, width, height);

        this.ctx.restore();

        this.isProcessing = false;
    }

    /**
     * Reset blur effect
     */
    reset() {
        if (!this.imageHandler.hasImage()) return;

        const img = this.imageHandler.getOriginalImage();
        const { width, height } = this.imageHandler.getDimensions();

        this.ctx.clearRect(0, 0, width, height);
        this.ctx.drawImage(img, 0, 0, width, height);
    }

    /**
     * Get processed canvas for preview or export
     * @param {number} scale - Scale factor (default 1 for display size)
     * @returns {HTMLCanvasElement} Processed canvas
     */
    getProcessedCanvas(scale = 1) {
        const img = this.imageHandler.getOriginalImage();
        if (!img) return null;

        const displayWidth = this.imageHandler.getDimensions().width;
        const displayHeight = this.imageHandler.getDimensions().height;

        const targetWidth = Math.round(displayWidth * scale);
        const targetHeight = Math.round(displayHeight * scale);

        const selections = this.selectionManager.getSelections();
        const { canvas, ctx } = CanvasUtils.createOffscreenCanvas(targetWidth, targetHeight);

        if (!selections || selections.length === 0) {
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
            return canvas;
        }

        // Draw blurred version
        ctx.save();
        ctx.filter = `blur(${this.blurRadius * scale}px)`;
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        ctx.restore();

        // Create scaled selections and clip
        ctx.save();
        ctx.beginPath();
        selections.forEach(sel => {
            const tool = this.tools ? this.tools[sel.type] : null;
            if (tool) {
                const scaledSelection = tool.scaleSelection(sel, scale);
                tool.createClipPath(ctx, scaledSelection);
            }
        });
        ctx.clip();
        ctx.filter = 'none';
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        ctx.restore();

        return canvas;
    }

    /**
     * Export result at full resolution
     * @returns {HTMLCanvasElement} Full resolution canvas
     */
    exportFullResolution() {
        const img = this.imageHandler.getOriginalImage();
        if (!img) return null;

        const fullWidth = img.naturalWidth;
        const fullHeight = img.naturalHeight;
        const scale = fullWidth / this.imageHandler.getDimensions().width;

        const selections = this.selectionManager.getSelections();
        const { canvas, ctx } = CanvasUtils.createOffscreenCanvas(fullWidth, fullHeight);

        // Draw base image (with blur if selections exist)
        if (!selections || selections.length === 0) {
            ctx.drawImage(img, 0, 0, fullWidth, fullHeight);
        } else {
            // Draw blurred version
            ctx.save();
            ctx.filter = `blur(${this.blurRadius * scale}px)`;
            ctx.drawImage(img, 0, 0, fullWidth, fullHeight);
            ctx.restore();

            // Create scaled selections for full resolution
            ctx.save();
            ctx.beginPath();
            selections.forEach(sel => {
                const tool = this.tools ? this.tools[sel.type] : null;
                if (tool) {
                    const scaledSelection = tool.scaleSelection(sel, scale);
                    tool.createClipPath(ctx, scaledSelection);
                }
            });
            ctx.clip();
            ctx.filter = 'none';
            ctx.drawImage(img, 0, 0, fullWidth, fullHeight);
            ctx.restore();
        }

        // Draw brush strokes
        if (this.brushTool) {
            const scaledStrokes = this.brushTool.scaleStrokes(scale);
            scaledStrokes.forEach(stroke => {
                this.brushTool.render(ctx, stroke);
            });
        }

        // Draw text overlays
        if (this.textTool) {
            const scaledTexts = this.textTool.scaleTexts(scale);
            scaledTexts.forEach(text => {
                this.textTool.render(ctx, text, false);
            });
        }

        return canvas;
    }

    /**
     * Download processed image
     * @param {string} filename - Filename for download
     * @param {string} format - Image format
     */
    downloadProcessedImage(filename = 'focus-blur', format = 'png') {
        const canvas = this.exportFullResolution();
        if (!canvas) return;

        const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        const quality = format === 'jpeg' ? 0.95 : undefined;
        const dataURL = canvas.toDataURL(mimeType, quality);

        const link = document.createElement('a');
        link.download = `${filename}.${format}`;
        link.href = dataURL;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    /**
     * Copy processed image to clipboard
     * @returns {Promise<boolean>} True if successful
     */
    async copyToClipboard() {
        const canvas = this.exportFullResolution();
        if (!canvas) return false;

        try {
            const blob = await new Promise(resolve => {
                canvas.toBlob(resolve, 'image/png');
            });

            await navigator.clipboard.write([
                new ClipboardItem({ 'image/png': blob })
            ]);

            return true;
        } catch (error) {
            console.error('Failed to copy to clipboard:', error);
            return false;
        }
    }
}

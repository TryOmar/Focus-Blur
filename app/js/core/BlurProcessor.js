/**
 * BlurProcessor - Handles selective blur effect application
 * Supports keeping selections sharp (portrait mode) OR blurring inside selections (privacy/censor mode).
 */
class BlurProcessor {
    constructor(mainCanvas, imageHandler, selectionManager) {
        this.mainCanvas = mainCanvas;
        this.ctx = mainCanvas.getContext('2d');
        this.imageHandler = imageHandler;
        this.selectionManager = selectionManager;
        this.blurRadius = 14;
        this.invertMode = false; // false = blur background (keep selection sharp), true = blur inside selection
        this.isProcessing = false;
        this.requestId = null;
        this.tools = null;
        this.brushTool = null;
        this.textTool = null;
    }

    setTools(tools) {
        this.tools = tools;
    }

    setBrushTool(brushTool) {
        this.brushTool = brushTool;
    }

    setTextTool(textTool) {
        this.textTool = textTool;
    }

    setBlurRadius(radius) {
        this.blurRadius = radius;
        this.applyBlur();
    }

    getBlurRadius() {
        return this.blurRadius;
    }

    setInvertMode(invert) {
        this.invertMode = Boolean(invert);
        this.applyBlur();
    }

    isInverted() {
        return this.invertMode;
    }

    applyBlur() {
        if (this.requestId) {
            cancelAnimationFrame(this.requestId);
        }
        this.requestId = requestAnimationFrame(() => {
            this.requestId = null;
            this.processBlur();
        });
    }

    /**
     * Renders the image with selective blur onto any target 2D context.
     */
    renderComposite(ctx, img, targetWidth, targetHeight, scale = 1) {
        const selections = this.selectionManager.getSelections();
        ctx.clearRect(0, 0, targetWidth, targetHeight);

        if (!selections || selections.length === 0 || this.blurRadius <= 0) {
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
            return;
        }

        const buildClipPath = () => {
            ctx.beginPath();
            selections.forEach((sel) => {
                const tool = this.tools ? this.tools[sel.type] : null;
                if (tool) {
                    const targetSel = scale === 1 ? sel : tool.scaleSelection(sel, scale);
                    tool.createClipPath(ctx, targetSel);
                }
            });
        };

        if (this.invertMode) {
            // Privacy/Censor mode: sharp background, blurred inside selected regions
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

            ctx.save();
            buildClipPath();
            ctx.clip();
            ctx.filter = `blur(${this.blurRadius * scale}px)`;
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
            ctx.restore();
        } else {
            // Portrait Focus mode: blurred background, sharp inside selected regions
            ctx.save();
            ctx.filter = `blur(${this.blurRadius * scale}px)`;
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
            ctx.restore();

            ctx.save();
            buildClipPath();
            ctx.clip();
            ctx.filter = 'none';
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
            ctx.restore();
        }
    }

    processBlur() {
        if (!this.imageHandler.hasImage() || this.isProcessing) return;
        this.isProcessing = true;

        const img = this.imageHandler.getOriginalImage();
        const { width, height } = this.imageHandler.getDimensions();
        this.renderComposite(this.ctx, img, width, height, 1);

        this.isProcessing = false;
    }

    reset() {
        if (!this.imageHandler.hasImage()) return;
        const img = this.imageHandler.getOriginalImage();
        const { width, height } = this.imageHandler.getDimensions();
        this.ctx.clearRect(0, 0, width, height);
        this.ctx.drawImage(img, 0, 0, width, height);
    }

    getProcessedCanvas(scale = 1) {
        const img = this.imageHandler.getOriginalImage();
        if (!img) return null;

        const displayWidth = this.imageHandler.getDimensions().width;
        const displayHeight = this.imageHandler.getDimensions().height;
        const targetWidth = Math.round(displayWidth * scale);
        const targetHeight = Math.round(displayHeight * scale);
        const { canvas, ctx } = CanvasUtils.createOffscreenCanvas(targetWidth, targetHeight);

        this.renderComposite(ctx, img, targetWidth, targetHeight, scale);
        return canvas;
    }

    exportFullResolution() {
        const img = this.imageHandler.getOriginalImage();
        if (!img) return null;

        const fullWidth = img.naturalWidth;
        const fullHeight = img.naturalHeight;
        const scale = fullWidth / this.imageHandler.getDimensions().width;
        const { canvas, ctx } = CanvasUtils.createOffscreenCanvas(fullWidth, fullHeight);

        this.renderComposite(ctx, img, fullWidth, fullHeight, scale);

        if (this.brushTool) {
            const scaledStrokes = this.brushTool.scaleStrokes(scale);
            scaledStrokes.forEach((stroke) => {
                this.brushTool.render(ctx, stroke);
            });
        }

        if (this.textTool) {
            const scaledTexts = this.textTool.scaleTexts(scale);
            scaledTexts.forEach((text) => {
                this.textTool.render(ctx, text, false);
            });
        }

        return canvas;
    }

    downloadProcessedImage(filename = 'focus-blur', format = 'png') {
        const canvas = this.exportFullResolution();
        if (!canvas) return;

        const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        const quality = format === 'jpeg' ? 0.94 : undefined;
        const dataURL = canvas.toDataURL(mimeType, quality);

        const link = document.createElement('a');
        link.download = `${filename}.${format}`;
        link.href = dataURL;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    async copyToClipboard() {
        const canvas = this.exportFullResolution();
        if (!canvas) return false;

        try {
            const blob = await new Promise((resolve, reject) => {
                canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob failed'))), 'image/png');
            });
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            return true;
        } catch (error) {
            console.error('Failed to copy to clipboard:', error);
            return false;
        }
    }
}

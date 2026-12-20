/**
 * ImageHandler - Manages image loading, display and manipulation
 * Handles image upload, drag & drop, paste, sample loading, and maintains original image data
 */
class ImageHandler {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.originalImage = null;
        this.displayedImage = null;
        this.imageWidth = 0;
        this.imageHeight = 0;
        this.scale = 1;
        this.onLoadCallback = null;
    }

    loadFromFile(file) {
        return new Promise((resolve, reject) => {
            if (!this.isValidImageType(file.type)) {
                reject(new Error('Unsupported format. Please use JPG, PNG, or WebP.'));
                return;
            }

            const reader = new FileReader();
            reader.onload = (event) => {
                this.loadFromDataURL(event.target.result)
                    .then(resolve)
                    .catch(reject);
            };
            reader.onerror = () => reject(new Error('Failed to read the file.'));
            reader.readAsDataURL(file);
        });
    }

    loadFromURL(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                this.originalImage = img;
                this.setupCanvas(img);
                this.drawImage(img);
                if (this.onLoadCallback) this.onLoadCallback(img);
                resolve(img);
            };
            img.onerror = () => reject(new Error('Failed to load the sample image.'));
            img.src = url;
        });
    }

    loadFromDataURL(dataURL) {
        return this.loadFromURL(dataURL);
    }

    onLoad(callback) {
        this.onLoadCallback = callback;
    }

    isValidImageType(type) {
        if (!type) return false;
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        return validTypes.includes(type.toLowerCase());
    }

    setupCanvas(img) {
        const container = this.canvas.parentElement.parentElement;
        const maxWidth = Math.max(200, container.clientWidth - 40);
        const maxHeight = Math.max(200, container.clientHeight - 60);

        const scaleX = maxWidth / img.naturalWidth;
        const scaleY = maxHeight / img.naturalHeight;
        this.scale = Math.min(1, Math.min(scaleX, scaleY));

        this.applyScale();
    }

    setZoomLevel(zoomLevel) {
        if (!this.originalImage) return;
        this.scale = zoomLevel;
        this.applyScale();
        this.drawImage(this.originalImage);
    }

    applyScale() {
        if (!this.originalImage) return;
        this.imageWidth = Math.max(1, Math.floor(this.originalImage.naturalWidth * this.scale));
        this.imageHeight = Math.max(1, Math.floor(this.originalImage.naturalHeight * this.scale));
        this.canvas.width = this.imageWidth;
        this.canvas.height = this.imageHeight;
        this.canvas.style.width = `${this.imageWidth}px`;
        this.canvas.style.height = `${this.imageHeight}px`;
    }

    drawImage(img) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.drawImage(img, 0, 0, this.imageWidth, this.imageHeight);
        this.displayedImage = this.ctx.getImageData(0, 0, this.imageWidth, this.imageHeight);
    }

    getOriginalImage() {
        return this.originalImage;
    }

    getDimensions() {
        return { width: this.imageWidth, height: this.imageHeight };
    }

    getScale() {
        return this.scale;
    }

    getFullResolutionImageData() {
        const offscreen = CanvasUtils.createOffscreenCanvas(
            this.originalImage.naturalWidth,
            this.originalImage.naturalHeight
        );
        offscreen.ctx.drawImage(this.originalImage, 0, 0);
        return offscreen.ctx.getImageData(
            0, 0,
            this.originalImage.naturalWidth,
            this.originalImage.naturalHeight
        );
    }

    hasImage() {
        return this.originalImage !== null;
    }

    getImageInfo() {
        if (!this.originalImage) return 'No image loaded';
        const originalW = this.originalImage.naturalWidth;
        const originalH = this.originalImage.naturalHeight;
        const scalePercent = Math.round(this.scale * 100);
        return `${originalW} × ${originalH}px · ${scalePercent}%`;
    }

    reset() {
        this.originalImage = null;
        this.displayedImage = null;
        this.imageWidth = 0;
        this.imageHeight = 0;
        this.scale = 1;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    exportToDataURL(format = 'png', quality = 0.95) {
        const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        return this.canvas.toDataURL(mimeType, quality);
    }

    downloadImage(filename = 'focus-blur-image', format = 'png') {
        const dataURL = this.exportToDataURL(format);
        const link = document.createElement('a');
        link.download = `${filename}.${format}`;
        link.href = dataURL;
        link.click();
    }
}

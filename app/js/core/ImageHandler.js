/**
 * ImageHandler - Manages image loading, display and manipulation
 * Handles image upload, display, and maintains original image data
 */
class ImageHandler {
    /**
     * Create ImageHandler instance
     * @param {HTMLCanvasElement} canvas - Main canvas element
     */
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

    /**
     * Load image from file
     * @param {File} file - Image file
     * @returns {Promise<HTMLImageElement>} Loaded image
     */
    loadFromFile(file) {
        return new Promise((resolve, reject) => {
            if (!this.isValidImageType(file.type)) {
                reject(new Error('Invalid file type. Please upload JPG or PNG images.'));
                return;
            }

            const reader = new FileReader();

            reader.onload = (event) => {
                this.loadFromDataURL(event.target.result)
                    .then(resolve)
                    .catch(reject);
            };

            reader.onerror = () => {
                reject(new Error('Failed to read the file.'));
            };

            reader.readAsDataURL(file);
        });
    }

    /**
     * Load image from data URL
     * @param {string} dataURL - Image data URL
     * @returns {Promise<HTMLImageElement>} Loaded image
     */
    loadFromDataURL(dataURL) {
        return new Promise((resolve, reject) => {
            const img = new Image();

            img.onload = () => {
                this.originalImage = img;
                this.setupCanvas(img);
                this.drawImage(img);

                if (this.onLoadCallback) {
                    this.onLoadCallback(img);
                }

                resolve(img);
            };

            img.onerror = () => {
                reject(new Error('Failed to load the image.'));
            };

            img.src = dataURL;
        });
    }

    /**
     * Set callback for image load
     * @param {Function} callback - Callback function
     */
    onLoad(callback) {
        this.onLoadCallback = callback;
    }

    /**
     * Check if file type is valid
     * @param {string} type - MIME type
     * @returns {boolean} True if valid
     */
    isValidImageType(type) {
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
        return validTypes.includes(type.toLowerCase());
    }

    /**
     * Setup canvas dimensions based on image and container
     * @param {HTMLImageElement} img - Loaded image
     */
    setupCanvas(img) {
        const container = this.canvas.parentElement.parentElement;
        const maxWidth = container.clientWidth - 40;
        const maxHeight = container.clientHeight - 60;

        let width = img.naturalWidth;
        let height = img.naturalHeight;

        // Calculate scale to fit in container while maximizing space
        const scaleX = maxWidth / width;
        const scaleY = maxHeight / height;
        this.scale = Math.min(1, Math.min(scaleX, scaleY));

        this.applyScale();
    }

    /**
     * Set zoom level
     * @param {number} zoomLevel - Zoom level (1 = 100%)
     */
    setZoomLevel(zoomLevel) {
        if (!this.originalImage) return;

        this.scale = zoomLevel;
        this.applyScale();
        this.drawImage(this.originalImage);
    }

    /**
     * Apply current scale to canvas
     */
    applyScale() {
        if (!this.originalImage) return;

        this.imageWidth = Math.floor(this.originalImage.naturalWidth * this.scale);
        this.imageHeight = Math.floor(this.originalImage.naturalHeight * this.scale);

        this.canvas.width = this.imageWidth;
        this.canvas.height = this.imageHeight;
        this.canvas.style.width = `${this.imageWidth}px`;
        this.canvas.style.height = `${this.imageHeight}px`;
    }

    /**
     * Draw image on canvas
     * @param {HTMLImageElement} img - Image to draw
     */
    drawImage(img) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.drawImage(img, 0, 0, this.imageWidth, this.imageHeight);
        this.displayedImage = this.ctx.getImageData(0, 0, this.imageWidth, this.imageHeight);
    }

    /**
     * Get original image
     * @returns {HTMLImageElement} Original image
     */
    getOriginalImage() {
        return this.originalImage;
    }

    /**
     * Get canvas dimensions
     * @returns {{width: number, height: number}} Dimensions
     */
    getDimensions() {
        return {
            width: this.imageWidth,
            height: this.imageHeight
        };
    }

    /**
     * Get current scale
     * @returns {number} Scale factor
     */
    getScale() {
        return this.scale;
    }

    /**
     * Get image data at full resolution
     * @returns {ImageData} Full resolution image data
     */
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

    /**
     * Check if image is loaded
     * @returns {boolean} True if loaded
     */
    hasImage() {
        return this.originalImage !== null;
    }

    /**
     * Get image info string
     * @returns {string} Image info
     */
    getImageInfo() {
        if (!this.originalImage) return 'No image loaded';

        const originalW = this.originalImage.naturalWidth;
        const originalH = this.originalImage.naturalHeight;
        const scalePercent = Math.round(this.scale * 100);

        return `${originalW} × ${originalH}px (${scalePercent}% zoom)`;
    }

    /**
     * Reset handler state
     */
    reset() {
        this.originalImage = null;
        this.displayedImage = null;
        this.imageWidth = 0;
        this.imageHeight = 0;
        this.scale = 1;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * Export canvas to data URL
     * @param {string} format - Image format (png or jpeg)
     * @param {number} quality - JPEG quality (0-1)
     * @returns {string} Data URL
     */
    exportToDataURL(format = 'png', quality = 0.95) {
        const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        return this.canvas.toDataURL(mimeType, quality);
    }

    /**
     * Trigger download of current canvas state
     * @param {string} filename - Download filename
     * @param {string} format - Image format
     */
    downloadImage(filename = 'focus-blur-image', format = 'png') {
        const dataURL = this.exportToDataURL(format);
        const link = document.createElement('a');
        link.download = `${filename}.${format}`;
        link.href = dataURL;
        link.click();
    }
}

/**
 * Focus Blur Application
 * Main application controller that coordinates all components
 */
class FocusBlurApp {
    constructor() {
        this.initializeElements();
        this.initializeComponents();
        this.initializeTools();
        this.bindEvents();
        this.updateUI();
    }

    /**
     * Initialize DOM element references
     */
    initializeElements() {
        // Header elements
        this.uploadBtn = document.getElementById('uploadBtn');
        this.imageInput = document.getElementById('imageInput');
        this.previewBtn = document.getElementById('previewBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.downloadBtn = document.getElementById('downloadBtn');

        // Canvas elements
        this.mainCanvas = document.getElementById('mainCanvas');
        this.selectionCanvas = document.getElementById('selectionCanvas');
        this.canvasWrapper = document.getElementById('canvasWrapper');
        this.canvasContainer = document.getElementById('canvasContainer');
        this.placeholder = document.getElementById('placeholder');

        // Zoom controls
        this.zoomControls = document.getElementById('zoomControls');
        this.zoomInBtn = document.getElementById('zoomInBtn');
        this.zoomOutBtn = document.getElementById('zoomOutBtn');
        this.zoomFitBtn = document.getElementById('zoomFitBtn');
        this.zoomLevelDisplay = document.getElementById('zoomLevel');

        // Tool buttons
        this.circleTool = document.getElementById('circleTool');
        this.rectangleTool = document.getElementById('rectangleTool');
        this.freeDrawTool = document.getElementById('freeDrawTool');
        this.toolButtons = [this.circleTool, this.rectangleTool, this.freeDrawTool];

        // Controls
        this.blurSlider = document.getElementById('blurSlider');
        this.blurValue = document.getElementById('blurValue');
        this.clearSelectionBtn = document.getElementById('clearSelection');
        this.resetImageBtn = document.getElementById('resetImage');

        // Status elements
        this.imageInfo = document.getElementById('imageInfo');
        this.toolStatus = document.getElementById('toolStatus');
    }

    /**
     * Initialize core components
     */
    initializeComponents() {
        this.imageHandler = new ImageHandler(this.mainCanvas);
        this.selectionManager = new SelectionManager(this.selectionCanvas, this.mainCanvas);
        this.blurProcessor = new BlurProcessor(
            this.mainCanvas,
            this.imageHandler,
            this.selectionManager
        );

        // Current zoom level
        this.zoomLevel = 1;
        this.minZoom = 0.25;
        this.maxZoom = 3;

        // Set up callbacks
        this.imageHandler.onLoad((img) => this.onImageLoaded(img));
        this.selectionManager.onChange((selections) => this.onSelectionChanged(selections));
    }

    /**
     * Initialize selection tools
     */
    initializeTools() {
        this.tools = {
            circle: new CircleTool(),
            rectangle: new RectangleTool(),
            freedraw: new FreeDrawTool()
        };

        // Share tools with selection manager and blur processor
        this.selectionManager.setTools(this.tools);
        this.blurProcessor.setTools(this.tools);

        this.currentToolName = null;
    }

    /**
     * Bind all event listeners
     */
    bindEvents() {
        // Image upload events
        this.uploadBtn.addEventListener('click', () => this.imageInput.click());
        this.imageInput.addEventListener('change', (e) => this.handleFileSelect(e));

        // Drag and drop events
        this.canvasContainer.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.canvasContainer.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.canvasContainer.addEventListener('drop', (e) => this.handleDrop(e));

        // Tool selection events
        this.toolButtons.forEach(btn => {
            btn.addEventListener('click', () => this.selectTool(btn.dataset.tool));
        });

        // Canvas mouse events
        this.selectionCanvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.selectionCanvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.selectionCanvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.selectionCanvas.addEventListener('mouseleave', (e) => this.handleMouseUp(e));

        // Touch events for mobile support
        this.selectionCanvas.addEventListener('touchstart', (e) => this.handleTouchStart(e));
        this.selectionCanvas.addEventListener('touchmove', (e) => this.handleTouchMove(e));
        this.selectionCanvas.addEventListener('touchend', (e) => this.handleTouchEnd(e));

        // Control events
        this.blurSlider.addEventListener('input', (e) => this.handleBlurChange(e));
        this.clearSelectionBtn.addEventListener('click', () => this.clearSelection());
        this.resetImageBtn.addEventListener('click', () => this.resetImage());
        this.downloadBtn.addEventListener('click', () => this.downloadImage());
        this.previewBtn.addEventListener('click', () => this.previewImage());
        this.copyBtn.addEventListener('click', () => this.copyToClipboard());

        // Zoom controls
        this.zoomInBtn.addEventListener('click', () => this.zoomIn());
        this.zoomOutBtn.addEventListener('click', () => this.zoomOut());
        this.zoomFitBtn.addEventListener('click', () => this.zoomFit());

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));

        // Paste event for Ctrl+V image paste
        document.addEventListener('paste', (e) => this.handlePaste(e));

        // Mouse wheel zoom
        this.canvasContainer.addEventListener('wheel', (e) => this.handleWheel(e));

        // Window resize
        window.addEventListener('resize', () => this.handleResize());
    }

    /**
     * Handle file selection from input
     * @param {Event} event - Change event
     */
    handleFileSelect(event) {
        const file = event.target.files[0];
        if (file) {
            this.loadImage(file);
        }
        event.target.value = '';
    }

    /**
     * Handle drag over event
     * @param {DragEvent} event - Drag event
     */
    handleDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
        this.placeholder.classList.add('drag-over');
    }

    /**
     * Handle drag leave event
     * @param {DragEvent} event - Drag event
     */
    handleDragLeave(event) {
        event.preventDefault();
        event.stopPropagation();
        this.placeholder.classList.remove('drag-over');
    }

    /**
     * Handle drop event
     * @param {DragEvent} event - Drop event
     */
    handleDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        this.placeholder.classList.remove('drag-over');

        const files = event.dataTransfer.files;
        if (files.length > 0) {
            this.loadImage(files[0]);
        }
    }

    /**
     * Load and display image
     * @param {File} file - Image file
     */
    async loadImage(file) {
        try {
            this.showLoading(true);
            await this.imageHandler.loadFromFile(file);
        } catch (error) {
            this.showToast(error.message, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Load image from data URL (for paste functionality)
     * @param {string} dataURL - Image data URL
     */
    async loadImageFromDataURL(dataURL) {
        try {
            this.showLoading(true);
            await this.imageHandler.loadFromDataURL(dataURL);
        } catch (error) {
            this.showToast(error.message, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Handle paste event for Ctrl+V image paste
     * @param {ClipboardEvent} event - Paste event
     */
    handlePaste(event) {
        const items = event.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];

            // Check if item is an image
            if (item.type.startsWith('image/')) {
                event.preventDefault();

                const file = item.getAsFile();
                if (file) {
                    // Check if it's a valid image type
                    if (this.imageHandler.isValidImageType(file.type)) {
                        this.loadImage(file);
                        this.showToast('Image pasted from clipboard!', 'success');
                    } else {
                        this.showToast('Please paste a JPG or PNG image', 'warning');
                    }
                }
                return;
            }
        }
    }

    /**
     * Called when image is loaded
     * @param {HTMLImageElement} img - Loaded image
     */
    onImageLoaded(img) {
        // Sync canvas dimensions
        this.selectionManager.syncCanvasDimensions();
        this.selectionManager.initHistory();

        // Hide placeholder
        this.placeholder.classList.add('hidden');
        this.canvasWrapper.classList.add('has-image');

        // Show zoom controls
        this.zoomControls.style.display = 'flex';
        this.zoomLevel = this.imageHandler.getScale();
        this.updateZoomDisplay();

        // Update UI state
        this.previewBtn.disabled = true;
        this.copyBtn.disabled = true;
        this.downloadBtn.disabled = true;
        this.clearSelectionBtn.disabled = true;
        this.resetImageBtn.disabled = false;

        // Update status
        this.imageInfo.textContent = this.imageHandler.getImageInfo();
        this.toolStatus.textContent = 'Select a tool to begin';

        // Auto-select rectangle tool by default
        this.selectTool('rectangle');

        this.showToast('Image loaded successfully!', 'success');
    }

    /**
     * Select a tool
     * @param {string} toolName - Name of tool to select
     */
    selectTool(toolName) {
        if (!this.imageHandler.hasImage()) {
            this.showToast('Please upload an image first', 'warning');
            return;
        }

        this.currentToolName = toolName;
        const tool = this.tools[toolName];
        this.selectionManager.setTool(tool);

        // Update button states
        this.toolButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === toolName);
        });

        // Update canvas wrapper data attribute for cursor
        this.canvasWrapper.dataset.tool = toolName;

        // Update status
        const toolLabels = {
            circle: 'Circle Selection',
            rectangle: 'Rectangle Selection',
            freedraw: 'Free Draw Selection'
        };
        this.toolStatus.textContent = `${toolLabels[toolName]} - Click and drag to add selection`;
    }

    /**
     * Handle mouse down on canvas
     * @param {MouseEvent} event - Mouse event
     */
    handleMouseDown(event) {
        if (!this.imageHandler.hasImage() || !this.currentToolName) return;

        const pos = CanvasUtils.getMousePosition(this.selectionCanvas, event);
        this.selectionManager.startSelection(pos.x, pos.y);
    }

    /**
     * Handle mouse move on canvas
     * @param {MouseEvent} event - Mouse event
     */
    handleMouseMove(event) {
        if (!this.imageHandler.hasImage()) return;

        const pos = CanvasUtils.getMousePosition(this.selectionCanvas, event);

        // Update cursor based on position
        if (this.selectionManager.hasSelection()) {
            const cursor = this.selectionManager.getCursorForPosition(pos.x, pos.y);
            this.selectionCanvas.style.cursor = cursor;
        }

        this.selectionManager.updateSelection(pos.x, pos.y);
    }

    /**
     * Handle mouse up on canvas
     * @param {MouseEvent} event - Mouse event
     */
    handleMouseUp(event) {
        if (!this.imageHandler.hasImage()) return;

        const pos = CanvasUtils.getMousePosition(this.selectionCanvas, event);
        this.selectionManager.endSelection(pos.x, pos.y);
    }

    /**
     * Handle touch start
     * @param {TouchEvent} event - Touch event
     */
    handleTouchStart(event) {
        event.preventDefault();
        const touch = event.touches[0];
        const mouseEvent = new MouseEvent('mousedown', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        this.handleMouseDown(mouseEvent);
    }

    /**
     * Handle touch move
     * @param {TouchEvent} event - Touch event
     */
    handleTouchMove(event) {
        event.preventDefault();
        const touch = event.touches[0];
        const mouseEvent = new MouseEvent('mousemove', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        this.handleMouseMove(mouseEvent);
    }

    /**
     * Handle touch end
     * @param {TouchEvent} event - Touch event
     */
    handleTouchEnd(event) {
        event.preventDefault();
        const mouseEvent = new MouseEvent('mouseup', {
            clientX: 0,
            clientY: 0
        });
        this.handleMouseUp(mouseEvent);
    }

    /**
     * Handle blur slider change
     * @param {Event} event - Input event
     */
    handleBlurChange(event) {
        const value = parseInt(event.target.value);
        this.blurValue.textContent = `${value}px`;
        this.blurProcessor.setBlurRadius(value);
    }

    /**
     * Handle keyboard shortcuts
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleKeyDown(event) {
        // Ctrl+Z - Undo
        if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
            event.preventDefault();
            if (this.selectionManager.undo()) {
                this.blurProcessor.applyBlur();
                this.showToast('Undo', 'info');
            }
            return;
        }

        // Ctrl+Shift+Z or Ctrl+Y - Redo
        if ((event.ctrlKey || event.metaKey) && (event.key === 'z' && event.shiftKey || event.key === 'y')) {
            event.preventDefault();
            if (this.selectionManager.redo()) {
                this.blurProcessor.applyBlur();
                this.showToast('Redo', 'info');
            }
            return;
        }

        // Ctrl+C - Copy to clipboard
        if ((event.ctrlKey || event.metaKey) && event.key === 'c' && this.selectionManager.hasSelection()) {
            event.preventDefault();
            this.copyToClipboard();
            return;
        }

        // Escape - clear active selection
        if (event.key === 'Escape') {
            this.selectionManager.deleteActiveSelection();
            this.blurProcessor.applyBlur();
        }

        // Delete/Backspace - delete active selection
        if (event.key === 'Delete' || event.key === 'Backspace') {
            if (this.selectionManager.hasSelection()) {
                event.preventDefault();
                this.selectionManager.deleteActiveSelection();
                this.blurProcessor.applyBlur();
            }
        }

        // C - Circle tool
        if (event.key === 'c' && !event.ctrlKey && !event.metaKey) {
            this.selectTool('circle');
        }

        // R - Rectangle tool
        if (event.key === 'r' && !event.ctrlKey && !event.metaKey) {
            this.selectTool('rectangle');
        }

        // F - Free draw tool
        if (event.key === 'f' && !event.ctrlKey && !event.metaKey) {
            this.selectTool('freedraw');
        }

        // Ctrl+S - Download
        if ((event.ctrlKey || event.metaKey) && event.key === 's') {
            event.preventDefault();
            if (!this.downloadBtn.disabled) {
                this.downloadImage();
            }
        }

        // + / = - Zoom in
        if (event.key === '+' || event.key === '=') {
            this.zoomIn();
        }

        // - - Zoom out
        if (event.key === '-' || event.key === '_') {
            this.zoomOut();
        }

        // 0 - Fit to screen
        if (event.key === '0' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            this.zoomFit();
        }
    }

    /**
     * Handle mouse wheel for zoom
     * @param {WheelEvent} event - Wheel event
     */
    handleWheel(event) {
        if (!this.imageHandler.hasImage()) return;
        if (!event.ctrlKey && !event.metaKey) return;

        event.preventDefault();

        if (event.deltaY < 0) {
            this.zoomIn();
        } else {
            this.zoomOut();
        }
    }

    /**
     * Zoom in
     */
    zoomIn() {
        this.setZoom(this.zoomLevel * 1.25);
    }

    /**
     * Zoom out
     */
    zoomOut() {
        this.setZoom(this.zoomLevel / 1.25);
    }

    /**
     * Fit image to screen
     */
    zoomFit() {
        const container = this.canvasContainer;
        const img = this.imageHandler.getOriginalImage();
        if (!img) return;

        const maxWidth = container.clientWidth - 40;
        const maxHeight = container.clientHeight - 40;

        const scaleX = maxWidth / img.naturalWidth;
        const scaleY = maxHeight / img.naturalHeight;
        const fitScale = Math.min(1, Math.min(scaleX, scaleY));

        this.setZoom(fitScale);
    }

    /**
     * Set zoom level
     * @param {number} level - Zoom level
     */
    setZoom(level) {
        const newZoom = Math.max(this.minZoom, Math.min(this.maxZoom, level));
        if (newZoom === this.zoomLevel) return;

        this.zoomLevel = newZoom;
        this.imageHandler.setZoomLevel(newZoom);
        this.selectionManager.syncCanvasDimensions();
        this.blurProcessor.applyBlur();
        this.selectionManager.renderAllSelections();
        this.updateZoomDisplay();
        this.imageInfo.textContent = this.imageHandler.getImageInfo();
    }

    /**
     * Update zoom level display
     */
    updateZoomDisplay() {
        const percent = Math.round(this.zoomLevel * 100);
        this.zoomLevelDisplay.textContent = `${percent}%`;
    }

    /**
     * Handle window resize
     */
    handleResize() {
        if (this.imageHandler.hasImage()) {
            // Recalculate canvas dimensions if needed
        }
    }

    /**
     * Called when selection changes
     * @param {Array} selections - All selections
     */
    onSelectionChanged(selections) {
        const hasSelection = selections && selections.length > 0;

        this.clearSelectionBtn.disabled = !hasSelection;
        this.previewBtn.disabled = !hasSelection;
        this.copyBtn.disabled = !hasSelection;
        this.downloadBtn.disabled = !hasSelection;

        if (hasSelection) {
            this.blurProcessor.applyBlur();
            const count = selections.length;
            this.toolStatus.textContent = `${count} selection${count > 1 ? 's' : ''} - Click and drag to add more`;
        } else {
            this.blurProcessor.reset();
            if (this.currentToolName) {
                this.toolStatus.textContent = 'Click and drag to create a selection';
            }
        }
    }

    /**
     * Clear all selections
     */
    clearSelection() {
        this.selectionManager.clearSelection();
        this.blurProcessor.reset();
        this.showToast('All selections cleared', 'info');
    }

    /**
     * Reset image to original state
     */
    resetImage() {
        this.selectionManager.clearSelection();
        this.selectionManager.reset();
        this.imageHandler.drawImage(this.imageHandler.getOriginalImage());
        this.blurProcessor.reset();

        // Keep current tool selected
        this.previewBtn.disabled = true;
        this.copyBtn.disabled = true;
        this.downloadBtn.disabled = true;
        this.clearSelectionBtn.disabled = true;
        this.toolStatus.textContent = 'Click and drag to create a selection';

        this.showToast('Image reset to original', 'info');
    }

    /**
     * Preview processed image in modal
     */
    previewImage() {
        if (!this.selectionManager.hasSelection()) {
            this.showToast('Please make a selection first', 'warning');
            return;
        }

        // Create preview modal
        const modal = document.createElement('div');
        modal.className = 'modal-overlay visible';
        modal.innerHTML = `
            <div class="modal" style="max-width: 90vw; max-height: 90vh; overflow: auto;">
                <div class="modal-header">
                    <h3 class="modal-title">Preview</h3>
                    <button class="modal-close" id="closePreview">✕</button>
                </div>
                <div style="text-align: center;">
                    <img id="previewImg" style="max-width: 100%; max-height: 70vh; border-radius: 8px;" />
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Generate preview
        const canvas = this.blurProcessor.getProcessedCanvas();
        if (canvas) {
            document.getElementById('previewImg').src = canvas.toDataURL('image/png');
        }

        // Close handlers
        document.getElementById('closePreview').onclick = () => modal.remove();
        modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

        this.showToast('Preview generated', 'success');
    }

    /**
     * Copy processed image to clipboard
     */
    async copyToClipboard() {
        if (!this.selectionManager.hasSelection()) {
            this.showToast('Please make a selection first', 'warning');
            return;
        }

        try {
            const success = await this.blurProcessor.copyToClipboard();
            if (success) {
                this.showToast('Image copied to clipboard!', 'success');
            } else {
                this.showToast('Failed to copy to clipboard', 'error');
            }
        } catch (error) {
            this.showToast('Clipboard access denied', 'error');
        }
    }

    /**
     * Download processed image
     */
    downloadImage() {
        if (!this.selectionManager.hasSelection()) {
            this.showToast('Please make a selection first', 'warning');
            return;
        }

        try {
            this.blurProcessor.downloadProcessedImage('focus-blur-image', 'png');
            this.showToast('Image downloaded successfully!', 'success');
        } catch (error) {
            this.showToast('Failed to download image', 'error');
        }
    }

    /**
     * Update UI state
     */
    updateUI() {
        this.previewBtn.disabled = true;
        this.copyBtn.disabled = true;
        this.downloadBtn.disabled = true;
        this.clearSelectionBtn.disabled = true;
        this.resetImageBtn.disabled = true;
        this.blurValue.textContent = `${this.blurSlider.value}px`;
    }

    /**
     * Show loading state
     * @param {boolean} show - Whether to show loading
     */
    showLoading(show) {
        this.canvasWrapper.classList.toggle('loading', show);
    }

    /**
     * Show toast notification
     * @param {string} message - Toast message
     * @param {string} type - Toast type (success, error, warning, info)
     */
    showToast(message, type = 'info') {
        // Remove existing toast
        const existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }

        // Create toast element
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-message">${message}</span>
        `;

        document.body.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            toast.classList.add('visible');
        });

        // Remove after delay
        setTimeout(() => {
            toast.classList.remove('visible');
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }
}

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.focusBlurApp = new FocusBlurApp();
});

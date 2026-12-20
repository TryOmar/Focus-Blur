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
        this.previewToggle = document.getElementById('previewToggle');
        this.copyBtn = document.getElementById('copyBtn');
        this.downloadBtn = document.getElementById('downloadBtn');

        // Canvas elements
        this.mainCanvas = document.getElementById('mainCanvas');
        this.selectionCanvas = document.getElementById('selectionCanvas');
        this.drawingCanvas = document.getElementById('drawingCanvas');
        this.canvasWrapper = document.getElementById('canvasWrapper');
        this.canvasContainer = document.getElementById('canvasContainer');
        this.placeholder = document.getElementById('placeholder');

        // Zoom controls
        this.zoomControls = document.getElementById('zoomControls');
        this.zoomInBtn = document.getElementById('zoomInBtn');
        this.zoomOutBtn = document.getElementById('zoomOutBtn');
        this.zoomFitBtn = document.getElementById('zoomFitBtn');
        this.zoomLevelDisplay = document.getElementById('zoomLevel');

        // Selection tool buttons
        this.circleTool = document.getElementById('circleTool');
        this.rectangleTool = document.getElementById('rectangleTool');
        this.freeDrawTool = document.getElementById('freeDrawTool');

        // Cursor/Move tool
        this.cursorToolBtn = document.getElementById('cursorTool');

        // Drawing tool buttons
        this.brushToolBtn = document.getElementById('brushTool');
        this.textToolBtn = document.getElementById('textTool');

        // All tool buttons
        this.selectionToolButtons = [this.circleTool, this.rectangleTool, this.freeDrawTool];
        this.drawingToolButtons = [this.brushToolBtn, this.textToolBtn];
        this.allToolButtons = [this.cursorToolBtn, ...this.selectionToolButtons, ...this.drawingToolButtons];

        // Brush settings
        this.brushSettings = document.getElementById('brushSettings');
        this.brushSizeSlider = document.getElementById('brushSize');
        this.brushSizeValue = document.getElementById('brushSizeValue');
        this.brushColorPicker = document.getElementById('brushColor');

        // Text settings
        this.textSettings = document.getElementById('textSettings');
        this.textSizeSlider = document.getElementById('textSize');
        this.textSizeValue = document.getElementById('textSizeValue');
        this.textColorPicker = document.getElementById('textColor');

        // Controls
        this.blurSlider = document.getElementById('blurSlider');
        this.blurValue = document.getElementById('blurValue');
        this.modeOutsideBtn = document.getElementById('modeOutsideBtn');
        this.modeInsideBtn = document.getElementById('modeInsideBtn');
        this.undoBtn = document.getElementById('undoBtn');
        this.redoBtn = document.getElementById('redoBtn');
        this.clearSelectionBtn = document.getElementById('clearSelection');
        this.resetImageBtn = document.getElementById('resetImage');
        this.trySampleBtn = document.getElementById('trySampleBtn');
        this.exportFormat = document.getElementById('exportFormat');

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
        // Selection tools
        this.tools = {
            circle: new CircleTool(),
            rectangle: new RectangleTool(),
            freedraw: new FreeDrawTool()
        };

        // Drawing tools
        this.brushTool = new BrushTool();
        this.textTool = new TextTool();

        // Share tools with selection manager and blur processor
        this.selectionManager.setTools(this.tools);
        this.blurProcessor.setTools(this.tools);
        this.blurProcessor.setBrushTool(this.brushTool);
        this.blurProcessor.setTextTool(this.textTool);

        this.currentToolName = null;
        this.currentToolType = null; // 'selection', 'brush', 'text', or 'cursor'

        // Drag state for unified Move (cursor) & Text drag
        this.isDraggingText = false;
        this.textDragOffset = { x: 0, y: 0 };
        this.textDragStartPos = null;
        this.activeBrushIndex = -1;
        this.isDraggingBrush = false;
        this.brushLastPos = null;
        this.isDraggingSelectionViaCursor = false;
        this.cursorActionHistorySaved = false;

        // Unified history for undo/redo
        this.undoStack = [];
        this.redoStack = [];
        this.maxHistorySize = 50;
    }

    /**
     * Save current state to undo stack
     * @param {string} actionType - Type of action ('selection', 'brush', 'text')
     */
    saveToHistory(actionType) {
        const state = {
            type: actionType,
            selections: JSON.parse(JSON.stringify(this.selectionManager.getSelections())),
            brushStrokes: JSON.parse(JSON.stringify(this.brushTool.getStrokes())),
            texts: JSON.parse(JSON.stringify(this.textTool.getTexts()))
        };

        this.undoStack.push(state);
        this.redoStack = []; // Clear redo stack on new action

        if (this.undoStack.length > this.maxHistorySize) {
            this.undoStack.shift();
        }
        this.updateHistoryButtons();
    }

    /**
     * Perform undo action
     */
    performUndo() {
        if (this.undoStack.length === 0) {
            this.showToast('Nothing to undo', 'info');
            return;
        }

        // Save current state to redo stack
        const currentState = {
            type: 'current',
            selections: JSON.parse(JSON.stringify(this.selectionManager.getSelections())),
            brushStrokes: JSON.parse(JSON.stringify(this.brushTool.getStrokes())),
            texts: JSON.parse(JSON.stringify(this.textTool.getTexts()))
        };
        this.redoStack.push(currentState);

        // Restore previous state
        const prevState = this.undoStack.pop();
        this.restoreState(prevState);
        this.showToast('Undo', 'info');
    }

    /**
     * Perform redo action
     */
    performRedo() {
        if (this.redoStack.length === 0) {
            this.showToast('Nothing to redo', 'info');
            return;
        }

        // Save current state to undo stack
        const currentState = {
            type: 'current',
            selections: JSON.parse(JSON.stringify(this.selectionManager.getSelections())),
            brushStrokes: JSON.parse(JSON.stringify(this.brushTool.getStrokes())),
            texts: JSON.parse(JSON.stringify(this.textTool.getTexts()))
        };
        this.undoStack.push(currentState);

        // Restore next state
        const nextState = this.redoStack.pop();
        this.restoreState(nextState);
        this.showToast('Redo', 'info');
    }

    /**
     * Restore state from history
     * @param {Object} state - State to restore
     */
    restoreState(state) {
        // Restore selections
        this.selectionManager.setSelections(state.selections);

        // Restore brush strokes
        this.brushTool.strokes = state.brushStrokes;

        // Restore texts
        this.textTool.texts = state.texts;

        // Re-render everything
        this.blurProcessor.applyBlur();
        this.renderDrawings();
        this.selectionManager.renderAllSelections();
        this.updateContentState();
    }

    /**
     * Bind all event listeners
     */
    bindEvents() {
        // Image upload events
        this.uploadBtn.addEventListener('click', () => this.imageInput.click());
        this.imageInput.addEventListener('change', (e) => this.handleFileSelect(e));

        // Placeholder click to upload (ignore clicks on sample button)
        this.placeholder.addEventListener('click', (e) => {
            if (e.target.closest('#trySampleBtn')) return;
            this.imageInput.click();
        });

        if (this.trySampleBtn) {
            this.trySampleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.loadSampleImage();
            });
        }

        // Drag and drop events
        this.canvasContainer.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.canvasContainer.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.canvasContainer.addEventListener('drop', (e) => this.handleDrop(e));

        // Selection tool events
        this.selectionToolButtons.forEach(btn => {
            btn.addEventListener('click', () => this.selectTool(btn.dataset.tool, 'selection'));
        });

        // Cursor/Move tool event
        this.cursorToolBtn.addEventListener('click', () => this.selectTool('cursor', 'cursor'));

        // Drawing tool events
        this.drawingToolButtons.forEach(btn => {
            btn.addEventListener('click', () => this.selectTool(btn.dataset.tool, btn.dataset.tool));
        });

        // Selection canvas mouse events
        this.selectionCanvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.selectionCanvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.selectionCanvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.selectionCanvas.addEventListener('mouseleave', (e) => this.handleMouseUp(e));

        // Drawing canvas mouse events
        this.drawingCanvas.addEventListener('mousedown', (e) => this.handleDrawingMouseDown(e));
        this.drawingCanvas.addEventListener('mousemove', (e) => this.handleDrawingMouseMove(e));
        this.drawingCanvas.addEventListener('mouseup', (e) => this.handleDrawingMouseUp(e));
        this.drawingCanvas.addEventListener('mouseleave', (e) => this.handleDrawingMouseUp(e));
        this.drawingCanvas.addEventListener('dblclick', (e) => this.handleDrawingDoubleClick(e));

        // Touch events for mobile support (selection canvas + drawing/move canvas)
        this.selectionCanvas.addEventListener('touchstart', (e) => this.handleTouchStart(e));
        this.selectionCanvas.addEventListener('touchmove', (e) => this.handleTouchMove(e));
        this.selectionCanvas.addEventListener('touchend', (e) => this.handleTouchEnd(e));

        this.drawingCanvas.addEventListener('touchstart', (e) => this.handleDrawingTouchStart(e));
        this.drawingCanvas.addEventListener('touchmove', (e) => this.handleDrawingTouchMove(e));
        this.drawingCanvas.addEventListener('touchend', (e) => this.handleDrawingTouchEnd(e));

        // Control events
        this.blurSlider.addEventListener('input', (e) => this.handleBlurChange(e));
        if (this.modeOutsideBtn) {
            this.modeOutsideBtn.addEventListener('click', () => this.setBlurMode(false));
        }
        if (this.modeInsideBtn) {
            this.modeInsideBtn.addEventListener('click', () => this.setBlurMode(true));
        }
        if (this.undoBtn) {
            this.undoBtn.addEventListener('click', () => this.performUndo());
        }
        if (this.redoBtn) {
            this.redoBtn.addEventListener('click', () => this.performRedo());
        }
        this.clearSelectionBtn.addEventListener('click', () => this.clearSelection());
        this.resetImageBtn.addEventListener('click', () => this.resetImage());
        this.downloadBtn.addEventListener('click', () => this.downloadImage());
        this.previewToggle.addEventListener('change', () => this.togglePreview());
        this.copyBtn.addEventListener('click', () => this.copyToClipboard());

        // Brush settings events
        this.brushSizeSlider.addEventListener('input', (e) => this.handleBrushSizeChange(e));
        this.brushColorPicker.addEventListener('input', (e) => this.handleBrushColorChange(e));

        // Text settings events
        this.textSizeSlider.addEventListener('input', (e) => this.handleTextSizeChange(e));
        this.textColorPicker.addEventListener('input', (e) => this.handleTextColorChange(e));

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

    async loadSampleImage() {
        try {
            this.showLoading(true);
            await this.imageHandler.loadFromURL('assets/sample.webp');
            // Seed a flattering circle focus selection right around the subject so users see the effect immediately
            const { width, height } = this.imageHandler.getDimensions();
            if (width && height) {
                this.selectTool('circle', 'selection');
                const centerX = Math.round(width * 0.40);
                const centerY = Math.round(height * 0.40);
                const radius = Math.round(Math.min(width, height) * 0.34);
                this.selectionManager.selections = [{ type: 'circle', centerX, centerY, radius }];
                this.selectionManager.activeSelectionIndex = 0;
                this.selectionManager.saveToHistory();
                this.selectionManager.renderAllSelections();
                this.blurProcessor.setBlurRadius(parseInt(this.blurSlider.value, 10) || 14);
                this.onSelectionChanged(this.selectionManager.getSelections());
                this.toolStatus.textContent = 'Sample loaded. Drag the circle, adjust blur, or upload your photo.';
            }
        } catch (error) {
            this.showToast(error.message, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    setBlurMode(invert) {
        this.blurProcessor.setInvertMode(invert);
        if (this.modeOutsideBtn) {
            this.modeOutsideBtn.classList.toggle('active', !invert);
            this.modeOutsideBtn.setAttribute('aria-pressed', String(!invert));
        }
        if (this.modeInsideBtn) {
            this.modeInsideBtn.classList.toggle('active', invert);
            this.modeInsideBtn.setAttribute('aria-pressed', String(invert));
        }
        this.showToast(invert ? 'Blur inside selection' : 'Blur background', 'info');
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
                        this.showToast('Please paste a JPG, PNG, or WebP image', 'warning');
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

        // Reset zoom to 1 and clear transforms
        this.zoomLevel = 1;
        this.canvasWrapper.style.transform = '';

        // Show zoom controls
        this.zoomControls.style.display = 'flex';
        this.updateZoomDisplay();

        // Clear history stacks for new image
        this.undoStack = [];
        this.redoStack = [];
        this.updateHistoryButtons();

        // Hide any stale preview overlay
        this.hidePreview();

        // Update UI state
        this.previewToggle.disabled = true;
        this.previewToggle.checked = false;
        this.copyBtn.disabled = true;
        this.downloadBtn.disabled = true;
        this.clearSelectionBtn.disabled = true;
        this.resetImageBtn.disabled = false;

        // Update status
        this.imageInfo.textContent = this.imageHandler.getImageInfo();
        this.toolStatus.textContent = 'Select a tool to begin';

        // Sync drawing canvas dimensions
        this.syncDrawingCanvas();

        // Auto-select rectangle tool by default
        this.selectTool('rectangle', 'selection');

        this.showToast('Image loaded successfully!', 'success');
    }

    /**
     * Sync drawing canvas dimensions with main canvas
     */
    syncDrawingCanvas() {
        this.drawingCanvas.width = this.mainCanvas.width;
        this.drawingCanvas.height = this.mainCanvas.height;
        this.drawingCanvas.style.width = this.mainCanvas.style.width;
        this.drawingCanvas.style.height = this.mainCanvas.style.height;
        this.renderDrawings();
    }

    /**
     * Render all drawings (brush strokes and text)
     */
    renderDrawings() {
        const ctx = this.drawingCanvas.getContext('2d');
        ctx.clearRect(0, 0, this.drawingCanvas.width, this.drawingCanvas.height);

        // Render brush strokes
        this.brushTool.renderAllStrokes(ctx);

        // Render text items
        this.textTool.renderAllTexts(ctx);
    }

    /**
     * Select a tool
     * @param {string} toolName - Name of tool to select
     * @param {string} toolType - Type of tool: 'selection', 'brush', or 'text'
     */
    selectTool(toolName, toolType = 'selection') {
        if (!this.imageHandler.hasImage()) {
            this.showToast('Please upload an image first', 'warning');
            return;
        }

        this.currentToolName = toolName;
        this.currentToolType = toolType;

        // Hide all settings panels
        this.brushSettings.style.display = 'none';
        this.textSettings.style.display = 'none';

        // Handle different tool types
        if (toolType === 'selection') {
            const tool = this.tools[toolName];
            this.selectionManager.setTool(tool);
        } else if (toolType === 'brush') {
            this.brushSettings.style.display = 'flex';
        } else if (toolType === 'text') {
            this.textSettings.style.display = 'flex';
        } else if (toolType === 'cursor') {
            // Cursor tool - deselect current selection tool
            this.selectionManager.setTool(null);
        }

        // Update button states
        this.allToolButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === toolName);
        });

        // Update canvas wrapper data attribute for cursor
        this.canvasWrapper.dataset.tool = toolName;

        // Update status
        const toolLabels = {
            cursor: 'Move Tool',
            circle: 'Circle Selection',
            rectangle: 'Rectangle Selection',
            freedraw: 'Free Draw Selection',
            brush: 'Brush Tool',
            text: 'Text Tool'
        };

        const toolInstructions = {
            cursor: 'Click and drag to move selections, text, or drawings',
            circle: 'Click and drag to add selection',
            rectangle: 'Click and drag to add selection',
            freedraw: 'Click and drag to draw selection',
            brush: 'Click and drag to draw',
            text: 'Click to add text, type to edit'
        };

        this.toolStatus.textContent = `${toolLabels[toolName]} - ${toolInstructions[toolName]}`;
    }

    /**
     * Handle mouse down on canvas
     * @param {MouseEvent} event - Mouse event
     */
    handleMouseDown(event) {
        if (!this.imageHandler.hasImage() || !this.currentToolName) return;
        if (this.currentToolType !== 'selection' && this.currentToolType !== 'cursor') return;

        const pos = CanvasUtils.getMousePosition(this.selectionCanvas, event);

        // For cursor tool, only allow dragging existing selections (not creating new ones)
        if (this.currentToolType === 'cursor') {
            // Check if clicking on existing selection for dragging
            this.selectionManager.startSelection(pos.x, pos.y);
            return;
        }

        // Save history before starting a new selection (for undo)
        this.saveToHistory('selection');

        this.selectionManager.startSelection(pos.x, pos.y);
    }

    /**
     * Handle mouse move on canvas
     * @param {MouseEvent} event - Mouse event
     */
    handleMouseMove(event) {
        if (!this.imageHandler.hasImage()) return;
        if (this.currentToolType !== 'selection' && this.currentToolType !== 'cursor') return;

        const pos = CanvasUtils.getMousePosition(this.selectionCanvas, event);

        // Update cursor based on position (for move hints)
        if (this.selectionManager.hasSelection() || this.currentToolType === 'cursor') {
            const cursor = this.selectionManager.getCursorForPosition(pos.x, pos.y);
            this.selectionCanvas.style.cursor = cursor === 'default' && this.currentToolType === 'selection' ? 'crosshair' : cursor;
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
        const touch = event.changedTouches && event.changedTouches[0];
        const mouseEvent = new MouseEvent('mouseup', {
            clientX: touch ? touch.clientX : 0,
            clientY: touch ? touch.clientY : 0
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
        // Ignore shortcuts while typing in text inputs
        const target = event.target;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
            return;
        }

        const key = event.key.toLowerCase();

        // Ctrl+Z - Undo
        if ((event.ctrlKey || event.metaKey) && key === 'z' && !event.shiftKey) {
            event.preventDefault();
            this.performUndo();
            return;
        }

        // Ctrl+Shift+Z or Ctrl+Y - Redo
        if ((event.ctrlKey || event.metaKey) && ((key === 'z' && event.shiftKey) || key === 'y')) {
            event.preventDefault();
            this.performRedo();
            return;
        }

        // Ctrl+C - Copy to clipboard when any edit exists
        const hasContent = this.selectionManager.hasSelection() ||
            this.brushTool.getStrokes().length > 0 ||
            this.textTool.getTexts().length > 0;
        if ((event.ctrlKey || event.metaKey) && key === 'c' && hasContent) {
            event.preventDefault();
            this.copyToClipboard();
            return;
        }

        // Escape - delete active selection
        if (event.key === 'Escape') {
            this.selectionManager.deleteActiveSelection();
            this.blurProcessor.applyBlur();
            return;
        }

        // Delete/Backspace - delete active text, brush stroke, or selection
        if (event.key === 'Delete' || event.key === 'Backspace') {
            if (this.textTool.activeTextIndex >= 0) {
                event.preventDefault();
                this.saveToHistory('text');
                this.textTool.deleteActiveText();
                this.renderDrawings();
                this.updateContentState();
                return;
            }
            if (this.activeBrushIndex >= 0) {
                event.preventDefault();
                this.saveToHistory('brush');
                this.brushTool.deleteStroke(this.activeBrushIndex);
                this.activeBrushIndex = -1;
                this.renderDrawings();
                this.updateContentState();
                return;
            }
            if (this.selectionManager.hasSelection()) {
                event.preventDefault();
                this.saveToHistory('selection');
                this.selectionManager.deleteActiveSelection();
                this.blurProcessor.applyBlur();
            }
            return;
        }

        // Tool shortcuts (case-insensitive, ignored with Ctrl/Meta/Alt)
        if (!event.ctrlKey && !event.metaKey && !event.altKey) {
            if (key === 'c') this.selectTool('circle', 'selection');
            else if (key === 'r') this.selectTool('rectangle', 'selection');
            else if (key === 'f') this.selectTool('freedraw', 'selection');
            else if (key === 'v') this.selectTool('cursor', 'cursor');
            else if (key === 'b') this.selectTool('brush', 'brush');
            else if (key === 't') this.selectTool('text', 'text');
            else if (key === 'i') this.setBlurMode(!this.blurProcessor.isInverted());
            else if (key === 'p' && !this.previewToggle.disabled) {
                this.previewToggle.checked = !this.previewToggle.checked;
                this.togglePreview();
            }
        }

        // Ctrl+S - Download
        if ((event.ctrlKey || event.metaKey) && key === 's') {
            event.preventDefault();
            if (!this.downloadBtn.disabled) {
                this.downloadImage();
            }
            return;
        }

        // + / = - Zoom in
        if (event.key === '+' || event.key === '=') {
            this.zoomIn();
        }

        // - - Zoom out
        if (event.key === '-' || event.key === '_') {
            this.zoomOut();
        }

        // Ctrl+0 - Fit to screen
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
        if (!this.mainCanvas.width) return;

        const maxWidth = container.clientWidth - 40;
        const maxHeight = container.clientHeight - 60;

        const scaleX = maxWidth / this.mainCanvas.width;
        const scaleY = maxHeight / this.mainCanvas.height;
        const fitScale = Math.min(scaleX, scaleY);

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

        // Use CSS transform on the wrapper for visual zoom (includes border)
        this.canvasWrapper.style.transform = `scale(${newZoom})`;
        this.canvasWrapper.style.transformOrigin = 'top left';

        // Calculate if zoomed content exceeds container
        const scaledWidth = this.mainCanvas.width * newZoom;
        const scaledHeight = this.mainCanvas.height * newZoom;
        const containerWidth = this.canvasContainer.clientWidth - 40;
        const containerHeight = this.canvasContainer.clientHeight - 40;

        // Toggle scrolling mode for proper layout
        const needsScroll = scaledWidth > containerWidth || scaledHeight > containerHeight;
        this.canvasContainer.classList.toggle('scrolling', needsScroll);

        this.updateZoomDisplay();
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

        // Check for any content
        const hasContent = hasSelection ||
            this.brushTool.getStrokes().length > 0 ||
            this.textTool.getTexts().length > 0;

        this.clearSelectionBtn.disabled = !hasSelection;
        this.previewToggle.disabled = !hasContent;
        this.copyBtn.disabled = !hasContent;
        this.downloadBtn.disabled = !hasContent;

        if (hasSelection) {
            this.blurProcessor.applyBlur();
            const count = selections.length;
            this.toolStatus.textContent = `${count} selection${count > 1 ? 's' : ''} - Click and drag to add more`;
        } else {
            this.blurProcessor.reset();
            if (this.currentToolName && this.currentToolType === 'selection') {
                this.toolStatus.textContent = 'Click and drag to create a selection';
            }
        }
    }

    /**
     * Save selection state to history (called before selection operations)
     */
    saveSelectionToHistory() {
        this.saveToHistory('selection');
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
        if (!this.imageHandler.hasImage()) return;
        this.closeInlineTextEditor();
        this.hidePreview();
        this.selectionManager.clearSelection();
        this.selectionManager.reset();
        this.brushTool.strokes = [];
        this.textTool.texts = [];
        this.undoStack = [];
        this.redoStack = [];
        this.renderDrawings();
        this.imageHandler.drawImage(this.imageHandler.getOriginalImage());
        this.blurProcessor.reset();

        this.previewToggle.disabled = true;
        this.previewToggle.checked = false;
        this.copyBtn.disabled = true;
        this.downloadBtn.disabled = true;
        this.clearSelectionBtn.disabled = true;
        this.updateHistoryButtons();
        this.toolStatus.textContent = 'Image reset. Click and drag to create a selection.';

        this.showToast('Image reset to original', 'info');
    }

    /**
     * Toggle preview processed image in-place
     */
    togglePreview() {
        const isChecked = this.previewToggle.checked;

        if (isChecked) {
            this.showPreview();
        } else {
            this.hidePreview();
        }
    }

    /**
     * Show preview overlay
     */
    showPreview() {
        const hasContent = this.selectionManager.hasSelection() ||
            this.brushTool.getStrokes().length > 0 ||
            this.textTool.getTexts().length > 0;

        if (!hasContent) {
            this.showToast('Please add some content first', 'warning');
            this.previewToggle.checked = false;
            return;
        }

        // Generate preview with full resolution (includes blur, brush, text)
        const canvas = this.blurProcessor.exportFullResolution();
        if (!canvas) {
            this.previewToggle.checked = false;
            return;
        }

        // Create preview overlay image
        const previewImg = document.createElement('img');
        previewImg.id = 'previewOverlay';
        previewImg.src = canvas.toDataURL('image/png');
        previewImg.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            object-fit: contain;
            z-index: 50;
            border-radius: inherit;
        `;

        this.canvasWrapper.appendChild(previewImg);
        this.isPreviewActive = true;

        this.showToast('Preview ON', 'info');
    }

    /**
     * Hide preview and return to editor
     */
    hidePreview() {
        const previewOverlay = document.getElementById('previewOverlay');
        if (previewOverlay) {
            previewOverlay.remove();
        }
        this.isPreviewActive = false;
        this.previewToggle.checked = false;
    }

    /**
     * Copy processed image to clipboard
     */
    async copyToClipboard() {
        const hasContent = this.selectionManager.hasSelection() ||
            this.brushTool.getStrokes().length > 0 ||
            this.textTool.getTexts().length > 0;

        if (!hasContent) {
            this.showToast('Please add some content first', 'warning');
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
    /**
     * Download processed image
     */
    downloadImage() {
        const hasContent = this.selectionManager.hasSelection() ||
            this.brushTool.getStrokes().length > 0 ||
            this.textTool.getTexts().length > 0;

        if (!hasContent) {
            this.showToast('Please add some content first', 'warning');
            return;
        }

        try {
            const format = this.exportFormat ? this.exportFormat.value : 'png';
            this.blurProcessor.downloadProcessedImage('focus-blur-image', format);
            this.showToast(`Downloaded as ${format.toUpperCase()}`, 'success');
        } catch (error) {
            this.showToast('Failed to download image', 'error');
        }
    }

    // =====================================================
    // DRAWING CANVAS EVENT HANDLERS
    // =====================================================

    /**
     * Handle mouse down on drawing canvas
     * @param {MouseEvent} event - Mouse event
     */
    handleDrawingMouseDown(event) {
        if (!this.imageHandler.hasImage()) return;

        const pos = CanvasUtils.getMousePosition(this.drawingCanvas, event);
        const ctx = this.drawingCanvas.getContext('2d');

        // Unified Move tool: drag/resize active handle, text, brush stroke, OR any blur selection
        if (this.currentToolType === 'cursor') {
            this.closeInlineTextEditor();
            this.cursorActionHistorySaved = false;

            // 1. Check resize handle of active blur selection first
            if (this.selectionManager.getHandleCursor(pos.x, pos.y)) {
                this.saveToHistory('selection');
                this.cursorActionHistorySaved = true;
                this.selectionManager.startSelection(pos.x, pos.y, false);
                this.isDraggingSelectionViaCursor = true;
                return;
            }

            // 2. Check text items (top layer)
            const textIndex = this.textTool.getTextAtPoint(pos.x, pos.y, ctx);
            if (textIndex >= 0) {
                this.textTool.setActiveText(textIndex);
                this.activeBrushIndex = -1;
                this.selectionManager.activeSelectionIndex = -1;
                this.selectionManager.renderAllSelections();

                const activeText = this.textTool.getActiveText();
                this.isDraggingText = true;
                this.textDragOffset = { x: pos.x - activeText.x, y: pos.y - activeText.y };
                this.textDragStartPos = { x: activeText.x, y: activeText.y };
                this.renderDrawings();
                this.toolStatus.textContent = 'Dragging text · Double-click to edit · Delete to remove';
                return;
            }

            // 3. Check brush strokes
            const strokeIndex = this.brushTool.getStrokeAtPoint(pos.x, pos.y);
            if (strokeIndex >= 0) {
                this.saveToHistory('brush');
                this.cursorActionHistorySaved = true;
                this.activeBrushIndex = strokeIndex;
                this.textTool.setActiveText(-1);
                this.selectionManager.activeSelectionIndex = -1;
                this.selectionManager.renderAllSelections();

                this.isDraggingBrush = true;
                this.brushLastPos = pos;
                this.renderDrawings();
                this.toolStatus.textContent = 'Dragging brush stroke · Delete to remove';
                return;
            }

            // 4. Check blur selections (circle, rectangle, freehand)
            this.textTool.setActiveText(-1);
            this.activeBrushIndex = -1;
            this.renderDrawings();

            const hitSel = this.selectionManager.hitTestSelection(pos.x, pos.y);
            if (hitSel >= 0) {
                this.saveToHistory('selection');
                this.cursorActionHistorySaved = true;
                this.selectionManager.startSelection(pos.x, pos.y, false);
                this.isDraggingSelectionViaCursor = true;
                this.toolStatus.textContent = 'Dragging selection · Drag handles to resize · Delete to remove';
                return;
            }

            // Clicked empty canvas -> clear active highlights
            this.selectionManager.activeSelectionIndex = -1;
            this.selectionManager.handles = [];
            this.selectionManager.renderAllSelections();
            return;
        }

        if (this.currentToolType === 'brush') {
            this.saveToHistory('brush');
            this.brushTool.startDraw(pos.x, pos.y);
        } else if (this.currentToolType === 'text') {
            this.closeInlineTextEditor();

            // Clicking an existing text selects it for immediate dragging (double-click to edit!)
            const textIndex = this.textTool.getTextAtPoint(pos.x, pos.y, ctx);
            if (textIndex >= 0) {
                this.textTool.setActiveText(textIndex);
                const activeText = this.textTool.getActiveText();
                this.isDraggingText = true;
                this.textDragOffset = { x: pos.x - activeText.x, y: pos.y - activeText.y };
                this.textDragStartPos = { x: activeText.x, y: activeText.y };
                this.renderDrawings();
                this.toolStatus.textContent = 'Drag to move text · Double-click to edit';
            } else {
                this.saveToHistory('text');
                const newText = this.textTool.addText(pos.x, pos.y);
                this.openInlineTextEditor(newText);
            }
            this.renderDrawings();
        }
    }

    /**
     * Open inline text editor at text position
     * @param {Object} textItem - Text item to edit
     */
    openInlineTextEditor(textItem) {
        if (!textItem) return;

        // Remove existing editor if any
        this.closeInlineTextEditor();

        // Create input element
        const input = document.createElement('input');
        input.type = 'text';
        input.value = textItem.content;
        input.className = 'inline-text-editor';
        input.style.cssText = `
            position: absolute;
            left: ${textItem.x * this.zoomLevel}px;
            top: ${(textItem.y - textItem.fontSize) * this.zoomLevel}px;
            font-size: ${textItem.fontSize * this.zoomLevel}px;
            font-family: ${textItem.fontFamily || 'Arial, sans-serif'};
            color: ${textItem.fontColor};
            background: rgba(0, 0, 0, 0.7);
            border: 2px solid var(--color-primary);
            border-radius: 4px;
            padding: 4px 8px;
            outline: none;
            min-width: 100px;
            z-index: 100;
        `;

        // Handle input changes
        input.addEventListener('input', (e) => {
            textItem.content = e.target.value;
            this.renderDrawings();
        });

        // Handle blur (close editor)
        input.addEventListener('blur', () => {
            this.closeInlineTextEditor();
            this.updateContentState();
        });

        // Handle Enter key
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                input.blur();
            } else if (e.key === 'Escape') {
                input.blur();
            }
        });

        this.canvasWrapper.appendChild(input);
        this.activeTextEditor = input;

        // Focus and select all text
        setTimeout(() => {
            input.focus();
            input.select();
        }, 10);
    }

    /**
     * Close inline text editor
     */
    closeInlineTextEditor() {
        if (this.activeTextEditor) {
            // Remove empty text items
            const activeText = this.textTool.getActiveText();
            if (activeText && activeText.content.trim() === '') {
                this.textTool.deleteActiveText();
            }
            this.activeTextEditor.remove();
            this.activeTextEditor = null;
            this.renderDrawings();
        }
    }

    /**
     * Handle mouse move on drawing canvas
     * @param {MouseEvent} event - Mouse event
     */
    handleDrawingMouseMove(event) {
        if (!this.imageHandler.hasImage()) return;

        const pos = CanvasUtils.getMousePosition(this.drawingCanvas, event);

        if (this.currentToolType === 'cursor') {
            if (this.isDraggingSelectionViaCursor) {
                this.selectionManager.updateSelection(pos.x, pos.y);
                return;
            }
            if (this.isDraggingText) {
                const activeText = this.textTool.getActiveText();
                if (activeText) {
                    activeText.x = pos.x - this.textDragOffset.x;
                    activeText.y = pos.y - this.textDragOffset.y;
                    this.renderDrawings();
                }
                return;
            }
            if (this.isDraggingBrush && this.activeBrushIndex >= 0 && this.brushLastPos) {
                this.brushTool.moveStrokeBy(this.activeBrushIndex, pos.x - this.brushLastPos.x, pos.y - this.brushLastPos.y);
                this.brushLastPos = pos;
                this.renderDrawings();
                return;
            }

            // Update cursor hover affordance
            const ctx = this.drawingCanvas.getContext('2d');
            const handleCursor = this.selectionManager.getHandleCursor(pos.x, pos.y);
            if (handleCursor) {
                this.drawingCanvas.style.cursor = handleCursor;
            } else if (
                this.textTool.getTextAtPoint(pos.x, pos.y, ctx) >= 0 ||
                this.brushTool.getStrokeAtPoint(pos.x, pos.y) >= 0 ||
                this.selectionManager.hitTestSelection(pos.x, pos.y) >= 0
            ) {
                this.drawingCanvas.style.cursor = 'move';
            } else {
                this.drawingCanvas.style.cursor = 'default';
            }
            return;
        }

        if (this.currentToolType === 'brush' && this.brushTool.isDrawing) {
            this.brushTool.updateDraw(pos.x, pos.y);
            this.renderDrawings();
            const ctx = this.drawingCanvas.getContext('2d');
            this.brushTool.renderPreview(ctx);
        } else if (this.currentToolType === 'text') {
            if (this.isDraggingText) {
                const activeText = this.textTool.getActiveText();
                if (activeText) {
                    activeText.x = pos.x - this.textDragOffset.x;
                    activeText.y = pos.y - this.textDragOffset.y;
                    this.renderDrawings();
                }
            } else {
                const ctx = this.drawingCanvas.getContext('2d');
                this.drawingCanvas.style.cursor = this.textTool.getTextAtPoint(pos.x, pos.y, ctx) >= 0 ? 'move' : 'text';
            }
        }
    }

    handleDrawingMouseUp(event) {
        if (this.currentToolType === 'cursor') {
            if (this.isDraggingSelectionViaCursor) {
                const pos = CanvasUtils.getMousePosition(this.drawingCanvas, event);
                this.selectionManager.endSelection(pos.x, pos.y);
                this.isDraggingSelectionViaCursor = false;
                this.blurProcessor.applyBlur();
                this.updateContentState();
            }
            if (this.isDraggingText) {
                const activeText = this.textTool.getActiveText();
                if (activeText && this.textDragStartPos &&
                    (activeText.x !== this.textDragStartPos.x || activeText.y !== this.textDragStartPos.y)) {
                    // Save previous position before the move for clean undo
                    const newX = activeText.x;
                    const newY = activeText.y;
                    activeText.x = this.textDragStartPos.x;
                    activeText.y = this.textDragStartPos.y;
                    this.saveToHistory('text');
                    activeText.x = newX;
                    activeText.y = newY;
                }
                this.isDraggingText = false;
                this.textDragStartPos = null;
                this.renderDrawings();
            }
            if (this.isDraggingBrush) {
                this.isDraggingBrush = false;
                this.brushLastPos = null;
                this.renderDrawings();
            }
            return;
        }

        if (this.currentToolType === 'brush' && this.brushTool.isDrawing) {
            this.brushTool.isDrawing = false;
            const points = this.brushTool.points;

            if (points.length >= 2) {
                const stroke = {
                    type: 'brush',
                    points: [...points],
                    size: this.brushTool.brushSize,
                    color: this.brushTool.brushColor,
                    opacity: this.brushTool.brushOpacity
                };
                this.brushTool.strokes.push(stroke);
            }

            this.brushTool.points = [];
            this.renderDrawings();
            this.updateContentState();
        } else if (this.currentToolType === 'text') {
            if (this.isDraggingText && this.textDragStartPos) {
                const activeText = this.textTool.getActiveText();
                if (activeText &&
                    (activeText.x !== this.textDragStartPos.x || activeText.y !== this.textDragStartPos.y)) {
                    const newX = activeText.x;
                    const newY = activeText.y;
                    activeText.x = this.textDragStartPos.x;
                    activeText.y = this.textDragStartPos.y;
                    this.saveToHistory('text');
                    activeText.x = newX;
                    activeText.y = newY;
                }
            }
            this.isDraggingText = false;
            this.textDragStartPos = null;
        }
    }

    handleDrawingTouchStart(event) {
        if (!this.imageHandler.hasImage()) return;
        event.preventDefault();
        const t = event.touches[0];
        this.handleDrawingMouseDown(new MouseEvent('mousedown', { clientX: t.clientX, clientY: t.clientY }));
    }

    handleDrawingTouchMove(event) {
        if (!this.imageHandler.hasImage()) return;
        event.preventDefault();
        const t = event.touches[0];
        this.handleDrawingMouseMove(new MouseEvent('mousemove', { clientX: t.clientX, clientY: t.clientY }));
    }

    handleDrawingTouchEnd(event) {
        if (!this.imageHandler.hasImage()) return;
        event.preventDefault();
        const t = event.changedTouches && event.changedTouches[0];
        this.handleDrawingMouseUp(new MouseEvent('mouseup', {
            clientX: t ? t.clientX : 0,
            clientY: t ? t.clientY : 0
        }));
    }

    handleDrawingDoubleClick(event) {
        if (this.currentToolType !== 'text' && this.currentToolType !== 'cursor') return;

        const pos = CanvasUtils.getMousePosition(this.drawingCanvas, event);
        const ctx = this.drawingCanvas.getContext('2d');
        const textIndex = this.textTool.getTextAtPoint(pos.x, pos.y, ctx);

        if (textIndex >= 0) {
            this.textTool.setActiveText(textIndex);
            this.openInlineTextEditor(this.textTool.getActiveText());
            this.renderDrawings();
        }
    }

    /**
     * Prompt user to edit text
     */
    promptTextEdit() {
        const activeText = this.textTool.getActiveText();
        if (!activeText) return;

        const newContent = prompt('Enter text:', activeText.content);
        if (newContent !== null && newContent.trim() !== '') {
            activeText.content = newContent;
            this.renderDrawings();
            this.updateContentState();
        } else if (newContent === '') {
            // Delete empty text
            this.textTool.deleteActiveText();
            this.renderDrawings();
        }
    }

    /**
     * Update content state (enable/disable buttons based on content)
     */
    updateHistoryButtons() {
        if (this.undoBtn) this.undoBtn.disabled = this.undoStack.length === 0;
        if (this.redoBtn) this.redoBtn.disabled = this.redoStack.length === 0;
    }

    updateContentState() {
        const hasContent = this.selectionManager.hasSelection() ||
            this.brushTool.getStrokes().length > 0 ||
            this.textTool.getTexts().length > 0;

        this.previewToggle.disabled = !hasContent;
        this.copyBtn.disabled = !hasContent;
        this.downloadBtn.disabled = !hasContent;
        this.updateHistoryButtons();
    }

    // =====================================================
    // SETTINGS CHANGE HANDLERS
    // =====================================================

    /**
     * Handle brush size change
     * @param {Event} event - Input event
     */
    handleBrushSizeChange(event) {
        const size = parseInt(event.target.value);
        this.brushSizeValue.textContent = `${size}px`;
        this.brushTool.setBrushSize(size);
    }

    /**
     * Handle brush color change
     * @param {Event} event - Input event
     */
    handleBrushColorChange(event) {
        this.brushTool.setBrushColor(event.target.value);
    }

    /**
     * Handle text size change
     * @param {Event} event - Input event
     */
    handleTextSizeChange(event) {
        const size = parseInt(event.target.value);
        this.textSizeValue.textContent = `${size}px`;
        this.textTool.setFontSize(size);

        // Update active text if any
        const activeText = this.textTool.getActiveText();
        if (activeText) {
            activeText.fontSize = size;
            this.renderDrawings();
        }
    }

    /**
     * Handle text color change
     * @param {Event} event - Input event
     */
    handleTextColorChange(event) {
        this.textTool.setFontColor(event.target.value);

        // Update active text if any
        const activeText = this.textTool.getActiveText();
        if (activeText) {
            activeText.fontColor = event.target.value;
            this.renderDrawings();
        }
    }

    /**
     * Update UI state
     */
    updateUI() {
        this.previewToggle.disabled = true;
        this.copyBtn.disabled = true;
        this.downloadBtn.disabled = true;
        this.clearSelectionBtn.disabled = true;
        this.resetImageBtn.disabled = true;
        this.updateHistoryButtons();
        this.blurValue.textContent = `${this.blurSlider.value}px`;
        this.brushSizeValue.textContent = `${this.brushSizeSlider.value}px`;
        this.textSizeValue.textContent = `${this.textSizeSlider.value}px`;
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

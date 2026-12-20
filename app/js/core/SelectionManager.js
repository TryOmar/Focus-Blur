/**
 * SelectionManager - Manages multiple selections with undo/redo support
 * Handles selection creation, modification, and rendering
 */
class SelectionManager {
    /**
     * Create SelectionManager instance
     * @param {HTMLCanvasElement} selectionCanvas - Selection overlay canvas
     * @param {HTMLCanvasElement} mainCanvas - Main image canvas
     */
    constructor(selectionCanvas, mainCanvas) {
        this.selectionCanvas = selectionCanvas;
        this.mainCanvas = mainCanvas;
        this.ctx = selectionCanvas.getContext('2d');
        this.mainCtx = mainCanvas.getContext('2d');

        this.currentTool = null;
        this.selections = []; // Array of all selections
        this.activeSelectionIndex = -1; // Currently active selection
        this.isDrawing = false;
        this.isDragging = false;
        this.isResizing = false;
        this.resizeHandle = -1;
        this.dragOffset = { x: 0, y: 0 };
        this.handles = [];

        // Undo/Redo history
        this.history = [];
        this.historyIndex = -1;
        this.maxHistorySize = 50;

        this.onSelectionChange = null;
    }

    /**
     * Set canvas dimensions to match main canvas
     */
    syncCanvasDimensions() {
        this.selectionCanvas.width = this.mainCanvas.width;
        this.selectionCanvas.height = this.mainCanvas.height;
        this.selectionCanvas.style.width = this.mainCanvas.style.width;
        this.selectionCanvas.style.height = this.mainCanvas.style.height;
    }

    /**
     * Set current selection tool
     * @param {Object} tool - Selection tool instance
     */
    setTool(tool) {
        this.currentTool = tool;
    }

    /**
     * Get current tool
     * @returns {Object} Current tool
     */
    getCurrentTool() {
        return this.currentTool;
    }

    /**
     * Save current state to history
     */
    saveToHistory() {
        // Remove any future states if we're not at the end
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }

        // Clone selections array
        const state = JSON.parse(JSON.stringify(this.selections));
        this.history.push(state);

        // Limit history size
        if (this.history.length > this.maxHistorySize) {
            this.history.shift();
        } else {
            this.historyIndex++;
        }
    }

    /**
     * Undo last action
     * @returns {boolean} True if undo was performed
     */
    undo() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.selections = JSON.parse(JSON.stringify(this.history[this.historyIndex]));
            this.activeSelectionIndex = -1;
            this.renderAllSelections();
            this.notifyChange();
            return true;
        }
        return false;
    }

    /**
     * Redo last undone action
     * @returns {boolean} True if redo was performed
     */
    redo() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            this.selections = JSON.parse(JSON.stringify(this.history[this.historyIndex]));
            this.activeSelectionIndex = -1;
            this.renderAllSelections();
            this.notifyChange();
            return true;
        }
        return false;
    }

    /**
     * Check if undo is available
     * @returns {boolean} True if can undo
     */
    canUndo() {
        return this.historyIndex > 0;
    }

    /**
     * Check if redo is available
     * @returns {boolean} True if can redo
     */
    canRedo() {
        return this.historyIndex < this.history.length - 1;
    }

    /**
     * Start selection at position
     * @param {number} x - Start X
     * @param {number} y - Start Y
     */
    startSelection(x, y, allowCreate = true) {
        // Check if clicking on resize handle of active selection (works even in Move mode when currentTool is null)
        if (this.activeSelectionIndex >= 0 && this.handles.length > 0) {
            const handleIndex = CanvasUtils.getHandleAtPosition(x, y, this.handles);
            if (handleIndex >= 0) {
                this.isResizing = true;
                this.resizeHandle = handleIndex;
                return 'resize';
            }
        }

        // Check if clicking inside any existing selection
        for (let i = this.selections.length - 1; i >= 0; i--) {
            const sel = this.selections[i];
            const tool = this.tools ? this.tools[sel.type] : this.currentTool;
            if (this.isPointInSelectionData(x, y, sel, tool)) {
                this.activeSelectionIndex = i;
                this.isDragging = true;
                const center = this.getSelectionCenterFromData(sel, tool);
                this.dragOffset = {
                    x: x - center.x,
                    y: y - center.y
                };
                this.renderAllSelections();
                return 'drag';
            }
        }

        // Start new selection only when drawing is allowed and a selection tool is active
        if (!allowCreate || !this.currentTool) {
            this.activeSelectionIndex = -1;
            this.handles = [];
            this.renderAllSelections();
            return null;
        }

        this.isDrawing = true;
        this.activeSelectionIndex = -1;
        this.currentTool.startDraw(x, y);
        return 'draw';
    }

    /**
     * Update selection as mouse moves
     * @param {number} x - Current X
     * @param {number} y - Current Y
     */
    updateSelection(x, y) {
        if (this.isResizing && this.activeSelectionIndex >= 0) {
            this.resizeActiveSelection(x, y);
            this.renderAllSelections();
            this.notifyChange();
            return;
        }

        if (this.isDragging && this.activeSelectionIndex >= 0) {
            this.moveActiveSelection(x, y);
            this.renderAllSelections();
            this.notifyChange();
            return;
        }

        if (this.isDrawing && this.currentTool) {
            this.currentTool.updateDraw(x, y);
            this.renderPreview();
        }
    }

    /**
     * End selection
     * @param {number} x - End X
     * @param {number} y - End Y
     */
    endSelection(x, y) {
        if (this.isResizing) {
            this.isResizing = false;
            this.resizeHandle = -1;
            this.saveToHistory();
            return;
        }

        if (this.isDragging) {
            this.isDragging = false;
            this.saveToHistory();
            return;
        }

        if (this.isDrawing && this.currentTool) {
            const newSelection = this.currentTool.endDraw(x, y);
            if (newSelection) {
                this.selections.push(newSelection);
                this.activeSelectionIndex = this.selections.length - 1;
                this.saveToHistory();
            }
            this.isDrawing = false;
            this.renderAllSelections();
            this.notifyChange();
        }
    }

    /**
     * Check if point is inside selection data
     * @param {number} x - Point X
     * @param {number} y - Point Y
     * @param {Object} selData - Selection data
     * @param {Object} tool - Tool instance
     * @returns {boolean} True if inside
     */
    isPointInSelectionData(x, y, selData, tool) {
        if (!selData || !tool) return false;
        return tool.isPointInside(x, y, selData);
    }

    /**
     * Get selection center from data
     * @param {Object} selData - Selection data
     * @param {Object} tool - Tool instance
     * @returns {{x: number, y: number}} Center point
     */
    getSelectionCenterFromData(selData, tool) {
        if (!selData || !tool) return { x: 0, y: 0 };
        return tool.getCenter(selData);
    }

    /**
     * Move active selection to new position
     * @param {number} x - New center X
     * @param {number} y - New center Y
     */
    moveActiveSelection(x, y) {
        if (this.activeSelectionIndex < 0) return;

        const sel = this.selections[this.activeSelectionIndex];
        const tool = this.tools ? this.tools[sel.type] : this.currentTool;

        const newX = x - this.dragOffset.x;
        const newY = y - this.dragOffset.y;

        tool.moveTo(sel, newX, newY);
    }

    /**
     * Resize active selection based on handle
     * @param {number} x - Mouse X
     * @param {number} y - Mouse Y
     */
    resizeActiveSelection(x, y) {
        if (this.activeSelectionIndex < 0) return;

        const sel = this.selections[this.activeSelectionIndex];
        const tool = this.tools ? this.tools[sel.type] : this.currentTool;

        tool.resize(sel, x, y, this.resizeHandle);
    }

    /**
     * Render preview during drawing
     */
    renderPreview() {
        this.ctx.clearRect(0, 0, this.selectionCanvas.width, this.selectionCanvas.height);

        // Render existing selections first
        this.selections.forEach((sel, index) => {
            const tool = this.tools ? this.tools[sel.type] : this.currentTool;
            if (tool) {
                tool.render(this.ctx, sel, index === this.activeSelectionIndex);
            }
        });

        // Render current drawing preview
        if (this.currentTool) {
            this.currentTool.renderPreview(this.ctx);
        }
    }

    /**
     * Render all selections
     */
    renderAllSelections() {
        this.ctx.clearRect(0, 0, this.selectionCanvas.width, this.selectionCanvas.height);
        this.handles = [];

        this.selections.forEach((sel, index) => {
            const tool = this.tools ? this.tools[sel.type] : this.currentTool;
            if (tool) {
                const isActive = index === this.activeSelectionIndex;
                tool.render(this.ctx, sel, isActive);

                // Draw handles for active selection
                if (isActive && sel.type !== 'freedraw') {
                    const bounds = tool.getBounds(sel);
                    if (bounds) {
                        this.handles = CanvasUtils.drawResizeHandles(this.ctx, bounds);
                    }
                }
            }
        });
    }

    /**
     * Clear all selections
     */
    clearSelection() {
        if (this.selections.length > 0) {
            this.saveToHistory();
        }
        this.selections = [];
        this.activeSelectionIndex = -1;
        this.isDrawing = false;
        this.isDragging = false;
        this.isResizing = false;
        this.handles = [];
        this.ctx.clearRect(0, 0, this.selectionCanvas.width, this.selectionCanvas.height);

        if (this.currentTool) {
            this.currentTool.reset();
        }

        this.notifyChange();
    }

    /**
     * Delete active selection
     */
    deleteActiveSelection() {
        if (this.activeSelectionIndex >= 0) {
            this.saveToHistory();
            this.selections.splice(this.activeSelectionIndex, 1);
            this.activeSelectionIndex = -1;
            this.handles = [];
            this.renderAllSelections();
            this.notifyChange();
        }
    }

    /**
     * Check if there are any selections
     * @returns {boolean} True if selections exist
     */
    hasSelection() {
        return this.selections.length > 0;
    }

    /**
     * Get all selections
     * @returns {Array} All selections
     */
    getSelections() {
        return this.selections;
    }

    /**
     * Set selections (for restoring from history)
     * @param {Array} selections - Selections to set
     */
    setSelections(selections) {
        this.selections = selections || [];
        this.activeSelectionIndex = -1;
        this.renderAllSelections();
        this.notifyChange();
    }

    /**
     * Get selection count
     * @returns {number} Number of selections
     */
    getSelectionCount() {
        return this.selections.length;
    }

    /**
     * Set selection change callback
     * @param {Function} callback - Callback function
     */
    onChange(callback) {
        this.onSelectionChange = callback;
    }

    /**
     * Set tools reference for multi-type handling
     * @param {Object} tools - Tools object
     */
    setTools(tools) {
        this.tools = tools;
    }

    /**
     * Notify selection change
     */
    notifyChange() {
        if (this.onSelectionChange) {
            this.onSelectionChange(this.selections);
        }
    }

    /**
     * Get cursor type based on position
     * @param {number} x - Mouse X
     * @param {number} y - Mouse Y
     * @returns {string} Cursor type
     */
    getCursorForPosition(x, y) {
        if (this.activeSelectionIndex >= 0 && this.handles.length > 0) {
            const handleIndex = CanvasUtils.getHandleAtPosition(x, y, this.handles);
            if (handleIndex >= 0) {
                const cursors = ['nwse-resize', 'nesw-resize', 'nesw-resize', 'nwse-resize',
                    'ns-resize', 'ns-resize', 'ew-resize', 'ew-resize'];
                return cursors[handleIndex];
            }
        }

        // Check if over any selection
        for (let i = this.selections.length - 1; i >= 0; i--) {
            const sel = this.selections[i];
            const tool = this.tools ? this.tools[sel.type] : this.currentTool;
            if (this.isPointInSelectionData(x, y, sel, tool)) {
                return 'move';
            }
        }

        return 'default';
    }

    getHandleCursor(x, y) {
        if (this.activeSelectionIndex >= 0 && this.handles.length > 0) {
            const handleIndex = CanvasUtils.getHandleAtPosition(x, y, this.handles);
            if (handleIndex >= 0) {
                const cursors = ['nwse-resize', 'nesw-resize', 'nesw-resize', 'nwse-resize',
                    'ns-resize', 'ns-resize', 'ew-resize', 'ew-resize'];
                return cursors[handleIndex];
            }
        }
        return null;
    }

    hitTestSelection(x, y) {
        for (let i = this.selections.length - 1; i >= 0; i--) {
            const sel = this.selections[i];
            const tool = this.tools ? this.tools[sel.type] : this.currentTool;
            if (this.isPointInSelectionData(x, y, sel, tool)) {
                return i;
            }
        }
        return -1;
    }

    /**
     * Initialize history with empty state
     */
    initHistory() {
        this.history = [[]];
        this.historyIndex = 0;
    }

    /**
     * Reset manager state
     */
    reset() {
        this.selections = [];
        this.activeSelectionIndex = -1;
        this.history = [[]];
        this.historyIndex = 0;
        this.handles = [];
        this.ctx.clearRect(0, 0, this.selectionCanvas.width, this.selectionCanvas.height);
    }
}

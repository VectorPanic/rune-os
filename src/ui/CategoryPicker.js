//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new CategoryPicker instance.
 *
 * @constructor
 * @extends runeos.display.DisplayObject
 *
 * @param {number} width Launcher width.
 * @param {number} height Launcher height.
 * @param {Object} style Launcher panel colors.
 *
 * @class
 * @classdesc
 *
 * Presents a bounded list of nonempty categories and keeps pending focus apart
 * from the active category. The launcher owns input and commits the selection.
 */
runeos.ui.CategoryPicker = function(width, height, style) {

    //--------------------------------------------------------------------------
    // Super call
    //--------------------------------------------------------------------------

    runeos.display.DisplayObject.call(this, 0, 0, width, height);

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /** @type {Object} @private */
    this.m_style = style;

    /** @type {!Array.<runeos.ui.tilemap.Tilemap>} @private */
    this.m_maps = [];

    /** @type {?runeos.ui.tilemap.Tilemap} @private */
    this.m_active = null;

    /** @type {number} @private */
    this.m_index = 0;

    /** @type {number} @private */
    this.m_first = 0;

    /**
     * Elapsed time in the opening transition.
     *
     * @type {number}
     * @private
     */
    this.m_openElapsed = 0;

    this.visible = false;
};

//------------------------------------------------------------------------------
// Inheritance
//------------------------------------------------------------------------------

runeos.ui.CategoryPicker.prototype = Object.create(runeos.display.DisplayObject.prototype);
runeos.ui.CategoryPicker.prototype.constructor = runeos.ui.CategoryPicker;

//------------------------------------------------------------------------------
// Private static constants
//------------------------------------------------------------------------------

/** @constant {number} @private */
runeos.ui.CategoryPicker.ROWS = 8;

/** @constant {number} @private */
runeos.ui.CategoryPicker.ROW_HEIGHT = 36;

/** @constant {number} @private */
runeos.ui.CategoryPicker.OPEN_DURATION_MS = 150;

/** @constant {number} @private */
runeos.ui.CategoryPicker.OPEN_OFFSET_PX = 6;

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Opens on the active category when another category is available.
 *
 * @param {!Array.<runeos.ui.tilemap.Tilemap>} maps Launcher categories.
 * @param {?runeos.ui.tilemap.Tilemap} active Current category.
 * @returns {undefined}
 */
runeos.ui.CategoryPicker.prototype.show = function(maps, active) {
    this.m_maps = maps.filter(function(map) { return map["length"] > 0; });
    if (this.m_maps.length < 2) {
        this.hide();
        return;
    }
    this.m_active = active;
    this.m_index = Math.max(0, this.m_maps.indexOf(active));
    this.m_first = Math.max(0, this.m_index - runeos.ui.CategoryPicker.ROWS + 1);
    this.visible = true;
    this.m_open();
};

/**
 * Closes the list and releases references to its categories.
 *
 * @returns {undefined}
 */
runeos.ui.CategoryPicker.prototype.hide = function() {
    this.visible = false;
    this.m_maps = [];
    this.m_active = null;
};

/** @returns {?runeos.ui.tilemap.Tilemap} Category at the current focus. */
runeos.ui.CategoryPicker.prototype.getChoice = function() {
    return this.m_maps[this.m_index] || null;
};

/**
 * Moves by rows or pages and keeps the chosen category visible.
 *
 * @param {string} direction Navigation direction.
 * @returns {undefined}
 */
runeos.ui.CategoryPicker.prototype.move = function(direction) {
    var rows = runeos.ui.CategoryPicker.ROWS;
    var offset = direction === "UP" ? -1 : direction === "DOWN" ? 1 :
        direction === "LEFT" ? -rows : direction === "RIGHT" ? rows : 0;
    this.m_index = Math.max(0, Math.min(this.m_maps.length - 1, this.m_index + offset));
    this.m_first = Math.min(this.m_first, this.m_index);
    this.m_first = Math.max(this.m_first, this.m_index - rows + 1);
};

//------------------------------------------------------------------------------
// Override public prototype methods (ENGINE)
//------------------------------------------------------------------------------

/**
 * Advances the panel entrance without delaying navigation.
 *
 * @param {number} step Elapsed time in milliseconds.
 * @returns {undefined}
 * @override
 * @ignore
 */
runeos.ui.CategoryPicker.prototype.update = function(step) {
    if (!this.visible || this.alpha >= 1 || !isFinite(step) || step <= 0) return;
    var duration = runeos.ui.CategoryPicker.OPEN_DURATION_MS;
    this.m_openElapsed = Math.min(duration, this.m_openElapsed + step);
    this.alpha = runeos.tween.Quad.easeOut(this.m_openElapsed, 0, 1, duration);
};

/**
 * Draws the category panel above the launcher.
 *
 * @returns {undefined}
 * @override
 * @ignore
 */
runeos.ui.CategoryPicker.prototype.render = function() {
    runeos.display.DisplayObject.prototype.render.call(this);
    var context = this["canvas"]["context"];
    var width = Math.min(640, this.width - 32);
    var rows = Math.min(runeos.ui.CategoryPicker.ROWS, this.m_maps.length);
    var height = 112 + rows * runeos.ui.CategoryPicker.ROW_HEIGHT;
    var left = Math.floor((this.width - width) / 2);
    var top = Math.floor((this.height - height) / 2);

    context.save();
    try {
        context.fillStyle = "rgba(0,0,0,0.65)";
        context.fillRect(0, 0, this.width, this.height);
        top += runeos.ui.CategoryPicker.OPEN_OFFSET_PX * (1 - this.alpha);
        runeos.ui.PanelShape.draw(context, left, top, width, height,
            this.m_style.headerBackgroundColor, this.m_style.headerDividerColor);
        this.m_drawContent(context, left, top, width, rows);
    } finally {
        context.restore();
    }
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Resets the opening transition and respects the system motion preference.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryPicker.prototype.m_open = function() {
    var reduced = typeof window !== "undefined" && typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.m_openElapsed = 0;
    this.alpha = reduced ? 1 : 0;
};

/**
 * Draws the heading, visible rows and navigation guidance.
 *
 * @param {CanvasRenderingContext2D} context Destination context.
 * @param {number} left Panel left.
 * @param {number} top Panel top.
 * @param {number} width Panel width.
 * @param {number} rows Visible row count.
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryPicker.prototype.m_drawContent = function(context, left, top, width, rows) {
    var rowHeight = runeos.ui.CategoryPicker.ROW_HEIGHT;
    var padding = runeos.system.Config.SYSTEM_PANEL_PADDING;
    context.textBaseline = "middle";
    context.textAlign = "left";
    context.font = runeos.text.Typography.TITLE;
    context.fillStyle = "#ffffff";
    context.fillText("Categories", left + padding, top + 32, width - 2 * padding);

    for (var i = 0; i < rows && this.m_first + i < this.m_maps.length; i++) {
        this.m_drawRow(context, this.m_first + i, left + padding, top + 60 + i * rowHeight, width - 2 * padding);
    }

    this.m_drawFooter(context, left, top + 84 + rows * rowHeight, width);
};

/**
 * Draws the keyboard guidance and current category position.
 *
 * @param {CanvasRenderingContext2D} context Destination context.
 * @param {number} left Panel left in logical pixels.
 * @param {number} y Footer baseline in logical pixels.
 * @param {number} width Panel width in logical pixels.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryPicker.prototype.m_drawFooter = function(context, left, y, width) {
    var padding = runeos.system.Config.SYSTEM_PANEL_PADDING;
    context.font = runeos.text.Typography.DETAIL;
    context.fillStyle = this.m_style.headerMutedColor;
    context.fillText("↑ ↓ Browse   ← → Page   Enter Choose   Esc Close", left + padding, y, width - 125);
    context.textAlign = "right";
    context.fillText((this.m_index + 1) + " of " + this.m_maps.length, left + width - padding, y);
};

/**
 * Draws one category with separate focus and active indicators.
 *
 * @param {CanvasRenderingContext2D} context Destination context.
 * @param {number} index Category index.
 * @param {number} x Row left.
 * @param {number} y Row top.
 * @param {number} width Row width.
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryPicker.prototype.m_drawRow = function(context, index, x, y, width) {
    var map = this.m_maps[index];
    var height = runeos.ui.CategoryPicker.ROW_HEIGHT - 4;
    this.m_drawRowSurface(context, x, y, width, height, index);
    this.m_drawRowLabels(context, map, x + 12, y + height / 2, width - 24);
};

/**
 * Distinguishes the active category surface from the pending focus outline.
 *
 * @param {CanvasRenderingContext2D} context Destination context.
 * @param {number} x Row left.
 * @param {number} y Row top.
 * @param {number} width Row width.
 * @param {number} height Row height.
 * @param {number} index Category index.
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryPicker.prototype.m_drawRowSurface = function(context, x, y, width, height, index) {
    if (this.m_maps[index] === this.m_active) {
        runeos.ui.PanelShape.draw(context, x, y, width, height,
            runeos.system.Config.SELECTED_SURFACE, this.m_style.headerAccentColor);
    }
    if (index === this.m_index) {
        runeos.ui.PanelShape.trace(context, x + 0.5, y + 0.5, width - 1, height - 1);
        runeos.ui.FocusMarker.stroke(context, 1, "#ffffff");
    }
};

/**
 * Fits the category name beside a right-aligned game count.
 *
 * @param {CanvasRenderingContext2D} context Destination context.
 * @param {runeos.ui.tilemap.Tilemap} map Category being drawn.
 * @param {number} x Text area left.
 * @param {number} y Shared text baseline.
 * @param {number} width Text area width.
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryPicker.prototype.m_drawRowLabels = function(context, map, x, y, width) {
    var count = map["length"];
    var label = count + (count === 1 ? " game" : " games");
    context.font = runeos.text.Typography.DETAIL;
    context.textAlign = "right";
    context.fillStyle = this.m_style.headerMutedColor;
    context.fillText(label, x + width, y);
    var available = width - context.measureText(label).width - 16;

    context.font = runeos.text.Typography.BODY;
    context.textAlign = "left";
    context.fillStyle = "#ffffff";
    if (available > 0) context.fillText(map.name, x, y, available);
};

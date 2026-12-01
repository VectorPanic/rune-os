//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new HoldIndicator instance.
 *
 * @constructor
 *
 * @param {Object} [options] Indicator appearance settings.
 *
 * @class
 * @classdesc
 *
 * Draws supplied progress directly into the shared output canvas. Temporarily
 * saves only the affected pixels so paused or partial game frames can be restored.
 * Owns no DOM, canvas, input, timers or frame loop.
 */
runeos.ui.HoldIndicator = function(options) {

    //--------------------------------------------------------------------------
    // Default arguments
    //--------------------------------------------------------------------------

    options = options || {};

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * Validated immutable appearance settings.
     *
     * @type {Object}
     * @private
     */
    this.m_config = runeos.system.Config.getGroup("exitIndicator", options.config);

    /**
     * Normalized requested progress.
     *
     * @type {number}
     * @private
     */
    this.m_progress = 0;

    /**
     * Whether feedback should be drawn on the next frame.
     *
     * @type {boolean}
     * @private
     */
    this.m_visible = false;

    /**
     * Owned regional restoration, borrowing output only while pixels are saved.
     *
     * @type {runeos.display.CanvasRegion}
     * @private
     */
    this.m_region = new runeos.display.CanvasRegion();

    /**
     * Permanent teardown flag.
     *
     * @type {boolean}
     * @private
     */
    this.m_disposed = false;

};

//------------------------------------------------------------------------------
// Private static constants
//------------------------------------------------------------------------------

/**
 * Maximum panel width in logical pixels.
 *
 * @constant {number}
 * @private
 */
runeos.ui.HoldIndicator.MAX_WIDTH = 248;

/**
 * Smallest label font size in backing canvas pixels.
 *
 * @constant {number}
 * @private
 */
runeos.ui.HoldIndicator.MIN_TEXT_PX = 11;

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Sets normalized progress for the next shared-canvas render.
 *
 * @param {number} progress Finite progress between zero and one.
 *
 * @returns {undefined}
 */
runeos.ui.HoldIndicator.prototype.show = function(progress) {
    if (this.m_disposed) return;
    this.m_progress = Math.max(0, Math.min(1, progress));
    this.m_visible = true;
};

/**
 * Draws after the game or loading stage has completed its frame. restore must
 * run before the next game update so saved pixels never cover new game drawing.
 * Repeated renders without a game update restore the previous drawing first.
 *
 * @param {runeos.display.Canvas} canvas Borrowed shared output canvas.
 *
 * @returns {undefined}
 */
runeos.ui.HoldIndicator.prototype.render = function(canvas) {
    this.restore();
    if (this.m_disposed || !this.m_visible || canvas.width <= 0 || canvas.height <= 0) return;
    var scale = canvas.height / runeos.display.Screen.DEFAULT_HEIGHT;
    var panel = this.m_getPanel(canvas.width / scale);
    if (panel.width < 2 || !this.m_region.capture(canvas, this.m_getBounds(panel, scale))) return;

    var trackHeight = Math.min(panel.height - 4, Math.max(this.m_config.strokeWidthPx, 2 / scale));
    var context = canvas["context"];
    context.save();
    try {
        this.m_prepareContext(context, scale);
        this.m_renderPanel(context, panel);
        var hasLabel = this.m_renderLabel(context, panel, scale, trackHeight);
        this.m_renderProgress(context, panel, hasLabel, trackHeight);
    } finally {
        context.restore();
    }
};

/**
 * Restores the affected pixels before game updates or when feedback disappears.
 * A resized buffer discards the saved region rather than restoring stale pixels.
 *
 * @returns {undefined}
 */
runeos.ui.HoldIndicator.prototype.restore = function() {
    this.m_region.restore();
};

/**
 * Hides progress and immediately restores a paused application's pixels.
 *
 * @returns {undefined}
 */
runeos.ui.HoldIndicator.prototype.hide = function() {
    this.m_visible = false;
    this.restore();
};

/**
 * Restores output and releases saved pixel data without disposing the canvas.
 *
 * @returns {undefined}
 */
runeos.ui.HoldIndicator.prototype.dispose = function() {
    if (this.m_disposed) return;
    this.hide();
    this.m_region.dispose();
    this.m_disposed = true;
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Positions the panel at the bottom of the logical viewport.
 *
 * @param {number} width Viewport width in logical pixels.
 *
 * @returns {{x: number, y: number, width: number, height: number}}
 * @private
 */
runeos.ui.HoldIndicator.prototype.m_getPanel = function(width) {
    var panelWidth = Math.max(0, Math.min(runeos.ui.HoldIndicator.MAX_WIDTH, width - 16));
    var height = this.m_config.sizePx;
    return {
        x: (width - panelWidth) / 2,
        y: runeos.display.Screen.DEFAULT_HEIGHT - this.m_config.marginPx - height,
        width: panelWidth,
        height: height
    };
};

/**
 * Includes one extra pixel around the panel for antialiasing.
 * CanvasRegion clips these bounds to the borrowed output.
 *
 * @param {{x: number, y: number, width: number, height: number}} panel Logical panel.
 * @param {number} scale Output pixels per logical pixel.
 *
 * @returns {{x: number, y: number, width: number, height: number}}
 * @private
 */
runeos.ui.HoldIndicator.prototype.m_getBounds = function(panel, scale) {
    var x = Math.floor(panel.x * scale) - 1;
    var y = Math.floor(panel.y * scale) - 1;
    return {
        x: x,
        y: y,
        width: Math.ceil((panel.x + panel.width) * scale) + 1 - x,
        height: Math.ceil((panel.y + panel.height) * scale) + 1 - y
    };
};

/**
 * Isolates drawing from the application's transform, opacity and paint effects.
 * The caller saves and restores context state around the complete operation.
 *
 * @param {CanvasRenderingContext2D} context Shared drawing context.
 * @param {number} scale Output pixels per logical OS pixel.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.HoldIndicator.prototype.m_prepareContext = function(context, scale) {
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.globalCompositeOperation = "source-over";
    context.globalAlpha = 1;
    context.filter = "none";
    context.shadowColor = "transparent";
    context.shadowBlur = 0;
    context.shadowOffsetY = 0;
    context.shadowOffsetX = 0;
    context.setLineDash([]);
    context.lineWidth = 1;
};

/**
 * Draws the shared panel surface.
 *
 * @param {CanvasRenderingContext2D} context Shared drawing context.
 * @param {{x: number, y: number, width: number, height: number}} panel Logical panel.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.HoldIndicator.prototype.m_renderPanel = function(context, panel) {
    runeos.ui.PanelShape.trace(context, panel.x + 0.5, panel.y + 0.5, panel.width - 1, panel.height - 1);
    context.fillStyle = this.m_config.backgroundColor;
    context.globalAlpha = this.m_config.backgroundOpacity;
    context.fill();
    context.globalAlpha = 1;
    context.strokeStyle = this.m_config.borderColor;
    context.stroke();
};

/**
 * Draws the instruction only if it fits at a readable canvas resolution.
 *
 * @param {CanvasRenderingContext2D} context Shared drawing context.
 * @param {{x: number, y: number, width: number, height: number}} panel Logical panel.
 * @param {number} scale Canvas pixels per logical pixel.
 * @param {number} trackHeight Progress bar height in logical pixels.
 *
 * @returns {boolean} Whether the label was drawn.
 * @private
 */
runeos.ui.HoldIndicator.prototype.m_renderLabel = function(context, panel, scale, trackHeight) {
    var text = runeos.system.Config.getGroup("text");
    var label = this.m_config.label;
    var size = Math.max(text.bodySizePx, Math.ceil(runeos.ui.HoldIndicator.MIN_TEXT_PX / scale));
    var room = panel.height - trackHeight - 16;
    if (!label || size > room || panel.width <= 24) return false;

    context.font = size + "px " + text.bodyFamily;
    if (context.measureText(label).width > panel.width - 24) return false;

    context.fillStyle = this.m_config.textColor;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(label, panel.x + panel.width / 2, panel.y + room / 2 + 4);
    return true;
};

/**
 * Draws the remaining track and fills it according to actual hold progress.
 *
 * @param {CanvasRenderingContext2D} context Shared drawing context.
 * @param {{x: number, y: number, width: number, height: number}} panel Logical panel.
 * @param {boolean} hasLabel Whether there is a label above the progress bar.
 * @param {number} height Progress bar height in logical pixels.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.HoldIndicator.prototype.m_renderProgress = function(context, panel, hasLabel, height) {
    var inset = Math.min(16, panel.width / 4);
    var width = panel.width - 2 * inset;
    var x = panel.x + inset;
    var y = panel.y + (hasLabel ? panel.height - 12 - height : (panel.height - height) / 2);

    context.fillStyle = this.m_config.textColor;
    context.globalAlpha = this.m_config.trackOpacity;
    context.fillRect(x, y, width, height);
    context.globalAlpha = 1;
    context.fillStyle = this.m_config.color;
    context.fillRect(x, y, width * this.m_progress, height);
};

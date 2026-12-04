//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new LauncherBackground instance.
 *
 * @constructor
 * @extends runeos.display.DisplayGroup
 *
 * @param {Object} [options] Viewport dimensions and light-field settings.
 *
 * @class
 * @classdesc
 *
 * Paints drifting light fields and an optional grid directly into the destination canvas.
 * Owns no pixel buffer, DOM, input or frame loop. The composing scene controls
 * whether time advances; colors remain independent of selected games.
 */
runeos.ui.LauncherBackground = function(options) {
    runeos.display.DisplayGroup.call(this);

    //--------------------------------------------------------------------------
    // Default arguments
    //--------------------------------------------------------------------------

    options = options || {};

    //--------------------------------------------------------------------------
    // Public properties
    //--------------------------------------------------------------------------

    /**
     * Whether the empty library grid is visible.
     *
     * @type {boolean}
     */
    this.showGrid = false;

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * Validated light-field appearance and motion settings.
     *
     * @type {Object}
     * @private
     */
    this.m_config = runeos.system.Config.getGroup("launcherBackground", options.config);

    /**
     * Bounded elapsed motion time in milliseconds.
     *
     * @type {number}
     * @private
     */
    this.m_elapsed = 0;

    /**
     * Whether the composing scene permits movement.
     *
     * @type {boolean}
     * @private
     */
    this.m_active = false;

    /**
     * Permanent teardown flag.
     *
     * @type {boolean}
     * @private
     */
    this.m_disposed = false;

    //--------------------------------------------------------------------------
    // Constructor call
    //--------------------------------------------------------------------------

    this.m_construct(options);
};

//------------------------------------------------------------------------------
// Inheritance
//------------------------------------------------------------------------------

runeos.ui.LauncherBackground.prototype = Object.create(runeos.display.DisplayGroup.prototype);
runeos.ui.LauncherBackground.prototype.constructor = runeos.ui.LauncherBackground;

//------------------------------------------------------------------------------
// Private static properties
//------------------------------------------------------------------------------

/**
 * Empty library grid cell size in logical pixels.
 *
 * @const {number}
 * @private
 */
runeos.ui.LauncherBackground.GRID_SIZE = 32;

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Resumes slow movement from its previous phase.
 *
 * @returns {undefined}
 */
runeos.ui.LauncherBackground.prototype.start = function() {
    if (!this.m_disposed) this.m_active = true;
};

/**
 * Pauses movement while retaining the current appearance.
 *
 * @returns {undefined}
 */
runeos.ui.LauncherBackground.prototype.stop = function() {
    this.m_active = false;
};

//------------------------------------------------------------------------------
// Override public prototype methods (ENGINE)
//------------------------------------------------------------------------------

/**
 * Advances the light-field phase only while the scene enables movement.
 *
 * @param {number} step Elapsed milliseconds.
 *
 * @returns {undefined}
 * @ignore
 */
runeos.ui.LauncherBackground.prototype.update = function(step) {
    if (this.m_disposed || !this.m_active || !this.m_config.enabled ||
        typeof step !== "number" || !isFinite(step) || step <= 0) return;
    this.m_elapsed = (this.m_elapsed + step) % this.m_config.periodMs;
};

/**
 * Draws into the existing stage destination, preserving its context state.
 * No canvas is allocated, blurred, read back or copied for this effect.
 *
 * @param {runeos.display.Canvas} canvas Shared destination canvas.
 * @param {number} [offsetX=0] Parent horizontal translation.
 * @param {number} [offsetY=0] Parent vertical translation.
 *
 * @returns {undefined}
 * @ignore
 */
runeos.ui.LauncherBackground.prototype.renderTo = function(canvas, offsetX, offsetY) {
    if (this.m_disposed || !this.m_config.enabled || !this.visible || this.alpha <= 0 || this.m_config.fieldOpacity <= 0) return;
    var context = canvas["context"];
    context.save();
    try {
        context.translate(this.x + (offsetX || 0), this.y + (offsetY || 0));
        this.m_compositeBackground(context);
    } finally {
        context.restore();
    }
};

/**
 * Stops movement and releases inherited display state without a pixel buffer.
 *
 * @returns {undefined}
 * @ignore
 */
runeos.ui.LauncherBackground.prototype.dispose = function() {
    if (this.m_disposed) return;
    this.stop();
    this.m_disposed = true;
    runeos.display.DisplayGroup.prototype.dispose.call(this);
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Stores viewport geometry, immutable settings and scene-controlled time.
 *
 * @param {Object} [options] Viewport dimensions and optional config overrides.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.LauncherBackground.prototype.m_construct = function(options) {
    this.width = options.width === undefined ? runeos.display.Screen.DEFAULT_WIDTH : options.width;
    this.height = options.height === undefined ? runeos.display.Screen.DEFAULT_HEIGHT : options.height;
};

/**
 * Composites the glow and optional grid with their respective opacities.
 *
 * @param {CanvasRenderingContext2D} context Translated destination context.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.LauncherBackground.prototype.m_compositeBackground = function(context) {
    context.globalCompositeOperation = "source-over";
    var alpha = context.globalAlpha * this.alpha;
    context.globalAlpha = alpha * this.m_config.fieldOpacity;
    this.m_renderFields(context);
    context.globalAlpha = alpha;
    if (this.showGrid) this.m_renderGrid(context);
};

/**
 * Places the warm glow below the category header and the cool glow opposite it.
 *
 * @param {CanvasRenderingContext2D} context Destination context.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.LauncherBackground.prototype.m_renderFields = function(context) {
    var phase = this.m_elapsed / this.m_config.periodMs * Math.PI * 2;
    var travel = this.m_config.travelRatio;
    var radius = Math.max(this.width, this.height) * this.m_config.radiusRatio;
    var firstX = this.width * (0.16 + Math.sin(phase) * travel);
    var firstY = this.height * (0.28 + Math.cos(phase) * travel * 0.5);
    var secondX = this.width * (0.85 - Math.sin(phase) * travel);
    var secondY = this.height * (0.17 + Math.sin(phase + 1.2) * travel * 0.5);
    this.m_renderField(context, firstX, firstY, radius, this.m_config.color);
    this.m_renderField(context, secondX, secondY, radius * 0.85, this.m_config.secondaryColor);
};

/**
 * Draws the square grid fading out from the warm side of the viewport.
 *
 * @param {CanvasRenderingContext2D} context Destination context.
 * @returns {undefined}
 * @private
 */
runeos.ui.LauncherBackground.prototype.m_renderGrid = function(context) {
    var size = runeos.ui.LauncherBackground.GRID_SIZE;
    var left = this.width * 0.16;
    var top = this.height * 0.12;
    var radius = Math.max(this.width, this.height) * 0.68;
    var gradient = context.createRadialGradient(left, top, 0, left, top, radius);
    gradient.addColorStop(0, "rgba(180, 193, 211, 0.13)");
    gradient.addColorStop(1, "rgba(180, 193, 211, 0)");

    context.beginPath();
    for (var x = size + 0.5; x < this.width; x += size) {
        context.moveTo(x, 0);
        context.lineTo(x, this.height);
    }
    for (var y = size + 0.5; y < this.height; y += size) {
        context.moveTo(0, y);
        context.lineTo(this.width, y);
    }
    context.lineWidth = 1;
    context.strokeStyle = gradient;
    context.stroke();
};

/**
 * Paints one soft radial field inside the viewport bounds.
 *
 * @param {CanvasRenderingContext2D} context Destination context.
 * @param {number} x Field center X.
 * @param {number} y Field center Y.
 * @param {number} radius Field radius.
 * @param {string} color Fixed field color.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.LauncherBackground.prototype.m_renderField = function(context, x, y, radius, color) {
    var gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, this.width, this.height);
};

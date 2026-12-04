//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new instance of the PanelShape class.
 *
 * @constructor
 *
 * @class
 * @classdesc
 *
 * Draws the shared surface and outline of Rune OS system panels.
 */
runeos.ui.PanelShape = function() {
    console.warn("This class is not meant to be instantiated; all content is static.");
};

//------------------------------------------------------------------------------
// Public static constants
//------------------------------------------------------------------------------

/**
 * Default system-panel corner radius in logical pixels.
 *
 * @constant {number}
 */
runeos.ui.PanelShape.RADIUS = 8;

//------------------------------------------------------------------------------
// Public static methods
//------------------------------------------------------------------------------

/**
 * Traces a rounded panel path for subsequent filling or stroking.
 *
 * @param {CanvasRenderingContext2D} context Destination drawing context.
 * @param {number} x Left edge.
 * @param {number} y Top edge.
 * @param {number} width Panel width.
 * @param {number} height Panel height.
 * @param {number} [cornerRadius] Corner radius, in logical pixels.
 *
 * @returns {undefined}
 */
runeos.ui.PanelShape.trace = function(context, x, y, width, height, cornerRadius) {
    var right = x + width;
    var bottom = y + height;
    var limit = cornerRadius === undefined ? runeos.ui.PanelShape.RADIUS : cornerRadius;
    var radius = Math.max(0, Math.min(limit, width / 2, height / 2));
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(right, y, right, bottom, radius);
    context.arcTo(right, bottom, x, bottom, radius);
    context.arcTo(x, bottom, x, y, radius);
    context.arcTo(x, y, right, y, radius);
    context.closePath();
};

/**
 * Draws a rounded surface with a one-pixel outline inside its bounds.
 *
 * @param {CanvasRenderingContext2D} context Destination drawing context.
 * @param {number} x Left edge.
 * @param {number} y Top edge.
 * @param {number} width Panel width.
 * @param {number} height Panel height.
 * @param {string} backgroundColor Surface color.
 * @param {string} borderColor Outline color.
 * @param {number} [opacity=1] Surface opacity relative to the caller's opacity.
 *
 * @returns {undefined}
 */
runeos.ui.PanelShape.draw = function(context, x, y, width, height, backgroundColor, borderColor, opacity) {
    if (width <= 1 || height <= 1) return;
    context.save();
    try {
        runeos.ui.PanelShape.trace(context, x + 0.5, y + 0.5, width - 1, height - 1);
        runeos.ui.PanelShape.m_paint(context, backgroundColor, borderColor, opacity === undefined ? 1 : opacity);
    } finally {
        context.restore();
    }
};

//------------------------------------------------------------------------------
// Private static methods
//------------------------------------------------------------------------------

/**
 * Fills and outlines the current panel path. Only the fill uses panel opacity.
 *
 * @param {CanvasRenderingContext2D} context Destination drawing context.
 * @param {string} backgroundColor Surface color.
 * @param {string} borderColor Outline color.
 * @param {number} opacity Surface opacity relative to the caller's opacity.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.PanelShape.m_paint = function(context, backgroundColor, borderColor, opacity) {
    var alpha = context.globalAlpha;
    context.fillStyle = backgroundColor;
    context.globalAlpha = alpha * opacity;
    context.fill();
    context.globalAlpha = alpha;
    context.lineWidth = 1;
    context.strokeStyle = borderColor;
    context.stroke();
};

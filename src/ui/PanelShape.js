//------------------------------------------------------------------------------
// Static scope
//------------------------------------------------------------------------------

/**
 * Provides the shared outline for Rune OS system panels.
 *
 * @namespace runeos.ui.PanelShape
 */
runeos.ui.PanelShape = {};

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
 *
 * @returns {undefined}
 */
runeos.ui.PanelShape.trace = function(context, x, y, width, height) {
    var right = x + width;
    var bottom = y + height;
    var radius = Math.max(0, Math.min(runeos.ui.PanelShape.RADIUS, width / 2, height / 2));
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(right, y, right, bottom, radius);
    context.arcTo(right, bottom, x, bottom, radius);
    context.arcTo(x, bottom, x, y, radius);
    context.arcTo(x, y, right, y, radius);
    context.closePath();
};

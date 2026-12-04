//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new instance of the FocusMarker class.
 *
 * @constructor
 *
 * @class
 * @classdesc
 *
 * Renders the shared focus outline on an existing Canvas path.
 */
runeos.ui.FocusMarker = function() {
    console.warn("This class is not meant to be instantiated; all content is static.");
};

//------------------------------------------------------------------------------
// Public static methods
//------------------------------------------------------------------------------

/**
 * Strokes a closed outline and casts a soft red glow inside it.
 *
 * @param {CanvasRenderingContext2D} context Destination drawing context.
 * @param {number} thickness Outline thickness in logical pixels.
 * @param {string} color Outline color.
 *
 * @returns {undefined}
 */
runeos.ui.FocusMarker.stroke = function(context, thickness, color) {
    context.save();
    context.lineWidth = thickness;
    context.strokeStyle = color;

    context.save();
    context.clip();
    context.shadowColor = "rgba(255, 78, 94, 0.65)";
    context.shadowBlur = 12;
    context.stroke();
    context.restore();

    context.stroke();
    context.restore();
};

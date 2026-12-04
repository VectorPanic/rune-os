//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new TileLabels instance.
 *
 * @constructor
 *
 * @param {Object} [options] Label layout and typography settings.
 *
 * @class
 * @classdesc
 *
 * Owns card text, layout, reading pauses, detail fades and contrast backdrops.
 * Receives presentation values without retaining a Tile or loading its artwork.
 * Draws into a supplied Canvas, avoiding an extra full-card pixel buffer.
 */
runeos.ui.tilemap.TileLabels = function(options) {

    //--------------------------------------------------------------------------
    // Default arguments
    //--------------------------------------------------------------------------

    options = options || {};
    var resolved = runeos.ui.tilemap.TilemapOptions.resolve(options, "tiles");

    //--------------------------------------------------------------------------
    // Public properties
    //--------------------------------------------------------------------------

    /**
     * Ready-to-display primary title.
     *
     * @type {string}
     */
    this.title = "";

    /**
     * Ready-to-display secondary line above the title.
     *
     * @type {string}
     */
    this.subtitle = "";

    /**
     * Ready-to-display supporting description.
     *
     * @type {string}
     */
    this.description = "";

    /**
     * Ready-to-display metadata line below the title.
     *
     * @type {string}
     */
    this.metadataText = "";

    /**
     * Ready-to-display badge; an empty string hides it.
     *
     * @type {string}
     */
    this.badgeText = "";

    /**
     * Mode badges displayed when the tile has focus.
     *
     * @type {!Array.<string>}
     */
    this.modeLabels = [];

    /**
     * Whether this card is selected.
     *
     * @type {boolean}
     */
    this.selected = false;

    /**
     * Destination width in logical pixels.
     *
     * @type {number}
     */
    this.width = 0;

    /**
     * Destination height in logical pixels.
     *
     * @type {number}
     */
    this.height = 0;

    /**
     * Plain card background used for contrast.
     *
     * @type {string}
     */
    this.backgroundColor = "";

    /**
     * Opacity of visible artwork, or zero without artwork.
     *
     * @type {number}
     */
    this.imageOpacity = 0;

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * Immutable label-layout settings.
     *
     * @type {Object}
     * @private
     */
    this.m_config = resolved.tiles;

    /**
     * Immutable typography settings.
     *
     * @type {Object}
     * @private
     */
    this.m_textConfig = resolved.text;

    /**
     * Scrolling title field owned by this label group.
     *
     * @type {runeos.text.TextField}
     * @private
     */
    this.m_titleField = null;

    /**
     * Background color last used to calculate label contrast.
     *
     * @type {?string}
     * @private
     */
    this.m_contrastBackground = null;

    /**
     * Metadata line shown only on the selected Tile.
     *
     * @type {runeos.text.TextField}
     * @private
     */
    this.m_metadataField = null;

    /**
     * Secondary line above the selected title.
     *
     * @type {runeos.text.TextField}
     * @private
     */
    this.m_subtitleField = null;

    /**
     * Elapsed focus time for the delayed detail reveal, in milliseconds.
     *
     * @type {number}
     * @private
     */
    this.m_detailElapsed = 0;

    /**
     * Most recently observed focus state.
     *
     * @type {boolean}
     * @private
     */
    this.m_focused = false;

    /**
     * Supporting fields that share the focus reveal.
     *
     * @type {!Array.<runeos.text.TextField>}
     * @private
     */
    this.m_detailFields = [];

    /**
     * Optional badge label, visible independently of focus.
     *
     * @type {runeos.text.TextField}
     * @private
     */
    this.m_badgeField = null;

    /**
     * Reusable text fields for the supported mode badges.
     *
     * @type {!Array.<runeos.text.TextField>}
     * @private
     */
    this.m_modeFields = [];

    /**
     * Supporting description, visible only on the selected Tile.
     *
     * @type {runeos.text.TextField}
     * @private
     */
    this.m_descriptionField = null;

    /**
     * Cached contrast color for the plain Tile background.
     *
     * @type {string}
     * @private
     */
    this.m_backgroundTextColor = "#ffffff";

    /**
     * Gradient cached by drawing context and label-area dimensions.
     *
     * @type {Object}
     * @private
     */
    this.m_labelGradient = null;

    /**
     * Cached icon-contrast state for label shadow updates.
     *
     * @type {?boolean}
     * @private
     */
    this.m_textOverImage = null;

    /**
     * Owned fields in draw/update order.
     *
     * @type {Array.<runeos.text.TextField>}
     * @private
     */
    this.m_fields = [];

    /**
     * Permanent resource-release flag.
     *
     * @type {boolean}
     * @private
     */
    this.m_disposed = false;

    //--------------------------------------------------------------------------
    // Constructor call
    //--------------------------------------------------------------------------

    /**
     * Constructs fields and initializes label presentation.
     */
    this.m_construct();
};

//------------------------------------------------------------------------------
// Private static properties
//------------------------------------------------------------------------------

/**
 * Corner radius for compact status and mode labels, in logical pixels.
 *
 * @const {number}
 * @private
 */
runeos.ui.tilemap.TileLabels.BADGE_RADIUS = 5;

//------------------------------------------------------------------------------
// Public prototype getter and setter methods
//------------------------------------------------------------------------------

/**
 * Title and its reading settings.
 *
 * @member {runeos.text.TextField} nameField
 * @memberof runeos.ui.tilemap.TileLabels
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.ui.tilemap.TileLabels.prototype, "nameField", {
    /**
     * @this runeos.ui.tilemap.TileLabels
     * @returns {runeos.text.TextField}
     * @ignore
     */
    get : function() {
        return this.m_titleField;
    }
});

/**
 * Ready-to-display metadata line.
 *
 * @member {runeos.text.TextField} metadataField
 * @memberof runeos.ui.tilemap.TileLabels
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.ui.tilemap.TileLabels.prototype, "metadataField", {
    /**
     * @this runeos.ui.tilemap.TileLabels
     * @returns {runeos.text.TextField}
     * @ignore
     */
    get : function() {
        return this.m_metadataField;
    }
});

/**
 * Subtitle field exposed through the existing studioField accessor.
 *
 * @member {runeos.text.TextField} studioField
 * @memberof runeos.ui.tilemap.TileLabels
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.ui.tilemap.TileLabels.prototype, "studioField", {
    /**
     * @this runeos.ui.tilemap.TileLabels
     * @returns {runeos.text.TextField}
     * @ignore
     */
    get : function() {
        return this.m_subtitleField;
    }
});

/**
 * Description field exposed through the existing reasonField accessor.
 *
 * @member {runeos.text.TextField} reasonField
 * @memberof runeos.ui.tilemap.TileLabels
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.ui.tilemap.TileLabels.prototype, "reasonField", {
    /**
     * @this runeos.ui.tilemap.TileLabels
     * @returns {runeos.text.TextField}
     * @ignore
     */
    get : function() {
        return this.m_descriptionField;
    }
});

/**
 * Badge field exposed through the existing stageField accessor.
 *
 * @member {runeos.text.TextField} stageField
 * @memberof runeos.ui.tilemap.TileLabels
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.ui.tilemap.TileLabels.prototype, "stageField", {
    /**
     * @this runeos.ui.tilemap.TileLabels
     * @returns {runeos.text.TextField}
     * @ignore
     */
    get : function() {
        return this.m_badgeField;
    }
});

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Refreshes content, layout and contrast without advancing reading animations.
 *
 * @returns {undefined}
 */
runeos.ui.tilemap.TileLabels.prototype.refresh = function() {
    if (this.m_disposed) return;
    this.m_refreshLabels(0);
};

/**
 * Advances each owned label exactly once for the supplied frame.
 *
 * @param {number} step Elapsed milliseconds.
 *
 * @returns {undefined}
 */
runeos.ui.tilemap.TileLabels.prototype.update = function(step) {
    if (this.m_disposed) return;
    this.m_refreshLabels(step);
    for (var i = 0; i < this.m_fields.length; i++) {
        var field = this.m_fields[i];
        if (field.visible && field.alpha > 0) field.update(step);
    }
};

/**
 * Draws label backdrops and fields into the supplied card buffer.
 *
 * @param {runeos.display.Canvas} canvas Destination canvas wrapper.
 *
 * @returns {undefined}
 */
runeos.ui.tilemap.TileLabels.prototype.render = function(canvas) {
    if (this.m_disposed) return;
    this.refresh();
    this.m_renderLabelBackdrop(canvas["context"]);
    this.m_drawBadge(canvas["context"], this.m_badgeField);
    this.m_modeFields.forEach(function(field) {
        this.m_drawBadge(canvas["context"], field);
    }, this);
    for (var i = 0; i < this.m_fields.length; i++) canvas.renderDisplayObject(this.m_fields[i]);
};

/**
 * Releases all text buffers and cached paints.
 *
 * @returns {undefined}
 */
runeos.ui.tilemap.TileLabels.prototype.dispose = function() {
    if (this.m_disposed) return;
    this.m_disposed = true;
    for (var i = 0; i < this.m_fields.length; i++) this.m_fields[i].dispose();
    this.m_fields = [];
    this.m_labelGradient = null;
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Builds the fields and initializes hidden supporting information.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_construct = function() {
    this.m_constructFields();
    this.refresh();
};

/**
 * Creates each field with role-specific reading behavior.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_constructFields = function() {
    this.m_titleField = this.m_createField("game", {text: this.title});
    this.m_metadataField = this.m_createField("metadata");
    this.m_subtitleField = this.m_createField("studio");
    this.m_descriptionField = this.m_createField("reason");
    this.m_badgeField = this.m_createField("stage");
    this.m_modeFields = [this.m_createField("stage"), this.m_createField("stage")];
    this.m_detailFields = [this.m_metadataField, this.m_subtitleField, this.m_descriptionField].concat(this.m_modeFields);
    this.m_fields = [this.m_titleField, this.m_badgeField].concat(this.m_detailFields);
};

/**
 * Creates a field using shared role defaults and optional local overrides.
 *
 * @param {string} role Font role.
 * @param {Object} [options] Field-specific settings.
 *
 * @returns {runeos.text.TextField} Owned text field.
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_createField = function(role, options) {
    options = options || {};
    options.config = this.m_textConfig;
    options.role = role;
    return new runeos.text.TextField(options);
};

/**
 * Lays out the stage and mode badges in a shared row.
 *
 * @param {number} inset Card inset.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_updateBadges = function(inset) {
    var right = this.width - inset;
    var x = this.m_placeBadge(this.m_badgeField, this.badgeText, inset, inset, right);
    this.m_badgeField.color = this.m_config.labelAccentColor;

    this.m_modeFields.forEach(function(field, index) {
        var label = this.selected ? this.modeLabels[index] || "" : "";
        x = this.m_placeBadge(field, label, x, inset, right);
        field.color = this.m_config.badgeTextColor;
    }, this);
};

/**
 * Fits one badge in the remaining space and returns the next position.
 *
 * @param {runeos.text.TextField} field Badge text field.
 * @param {string} label Badge text.
 * @param {number} x Left edge of the badge.
 * @param {number} top Top edge of the badge.
 * @param {number} right Right edge of the row.
 *
 * @returns {number}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_placeBadge = function(field, label, x, top, right) {
    var padding = this.m_config.stagePaddingPx;
    field.text = label;
    field.width = Math.ceil(field["textWidth"]);
    var width = field.width + padding * 2;
    field.visible = Boolean(label) && x + width <= right;
    field.x = x + padding;
    field.y = top + this.m_getBadgeVerticalPadding();
    return field.visible ? x + width + this.m_config.labelGapPx + 2 : x;
};

/**
 * Returns the vertical inset shared by badge layout and drawing.
 *
 * @returns {number} Padding per edge in logical pixels.
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_getBadgeVerticalPadding = function() {
    return Math.floor(this.m_config.stagePaddingPx / 2);
};

/**
 * Aligns the title, metadata and subtitle around the optional description.
 *
 * @param {number} padding Shared label margin.
 * @param {number} width Shared available text width.
 * @param {number} bottom Shared lower metadata boundary.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_updateLayout = function(padding, width, bottom) {
    var footer = this.m_descriptionField.visible ? this.m_descriptionField.height + this.m_config.labelGapPx : 0;
    this.m_metadataField.visible = this.selected && this.m_metadataField.text.length > 0;
    this.m_metadataField.color = this.m_titleField.color;
    this.m_metadataField.x = padding;
    this.m_metadataField.y = bottom - this.m_metadataField.height - footer;
    this.m_metadataField.width = width;
    this.m_layoutTitle(padding, width, footer);
    this.m_subtitleField.visible = this.selected && this.m_subtitleField.text.length > 0;
    this.m_subtitleField.color = this.m_titleField.color;
    this.m_subtitleField.x = padding;
    this.m_subtitleField.y = this.m_titleField.y - this.m_config.labelGapPx - this.m_subtitleField.height;
    this.m_subtitleField.width = width;
};

/**
 * Shows a static title on the placeholder and fades it as artwork appears.
 * Focus keeps the title visible and enables scrolling for long names.
 *
 * @param {number} padding Shared label margin.
 * @param {number} width Available text width.
 * @param {number} footer Space reserved for supporting text.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_layoutTitle = function(padding, width, footer) {
    var field = this.m_titleField;
    var style = field["style"];
    var opacity = this.selected ? 1 : 1 - this.imageOpacity;
    field.text = this.title;
    field.visible = Boolean(field.text) && opacity > 0;
    field.alpha = style.alpha * opacity;
    field.scrollSpeed = this.selected ? style.scrollSpeed : 0;
    field.x = padding;
    field.y = this.m_metadataField.visible ?
        this.m_metadataField.y - this.m_config.labelGapPx - field.height :
        this.height - this.m_config.titleBottomPaddingPx - field.height - footer;
    field.width = width;
};

/**
 * Updates text and positions before reconciling focus and detail opacity.
 *
 * @param {number} step Elapsed time in milliseconds, or zero when rendering.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_refreshLabels = function(step) {
    this.m_updateTextContrast();
    this.m_metadataField.text = this.metadataText;
    this.m_subtitleField.text = this.subtitle;
    var padding = this.m_config.labelPaddingPx;
    var width = Math.max(0, this.width - 2 * padding);
    var bottom = this.height - this.m_config.metadataBottomPaddingPx;
    this.m_updateBadges(padding);
    this.m_updateDescription(padding, width, bottom);
    this.m_updateLayout(padding, width, bottom);
    this.m_updateFocus(step);
    this.m_updateDetailOpacity();
};

/**
 * Starts a fresh reading pause on focus changes and times uninterrupted focus.
 *
 * @param {number} step Elapsed time in milliseconds.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_updateFocus = function(step) {
    if (this.selected !== this.m_focused) {
        this.m_focused = this.selected;
        this.m_detailElapsed = 0;
        this.m_titleField.restartScroll();
        this.m_subtitleField.restartScroll();
        this.m_descriptionField.restartScroll();
    } else if (this.m_focused && typeof step === "number" && isFinite(step) && step > 0) {
        this.m_detailElapsed += step;
    }
};

/**
 * Applies one reveal to supporting labels while leaving the title immediate.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_updateDetailOpacity = function() {
    var opacity = this.m_getDetailOpacity();
    this.m_detailFields.forEach(function(field) {
        field.alpha = field["style"].alpha * opacity;
    });
};

/**
 * Returns the detail fade after the selected tile's reading pause.
 *
 * @returns {number} Opacity from zero to one.
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_getDetailOpacity = function() {
    var elapsed = this.m_detailElapsed - this.m_textConfig.detailDelayMs;
    if (!this.m_focused || elapsed < 0) return 0;
    var duration = this.m_textConfig.detailFadeInMs;
    return duration > 0 ? Math.min(1, elapsed / duration) : 1;
};

/**
 * Fits the supporting description beneath the metadata line.
 *
 * @param {number} padding Shared label margin.
 * @param {number} width Shared available text width.
 * @param {number} bottom Shared lower metadata boundary.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_updateDescription = function(padding, width, bottom) {
    var field = this.m_descriptionField;
    field.text = this.m_getDescriptionText();
    field.visible = this.selected && Boolean(field.text);
    field.color = this.m_titleField.color;
    field.x = padding;
    field.y = bottom - field.height;
    field.width = width;
};

/**
 * Combines the description with modes that did not fit in the badge row.
 *
 * @returns {string} Supporting text for the selected tile.
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_getDescriptionText = function() {
    var parts = this.description ? [this.description] : [];
    this.m_modeFields.forEach(function(mode) {
        if (mode.text && !mode.visible) parts.push(mode.text);
    });
    return parts.join(" · ");
};

/**
 * Recalculates text contrast only when the Tile background changes.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_updateTextContrast = function() {
    if (this.m_contrastBackground !== this.backgroundColor) {
        this.m_contrastBackground = this.backgroundColor;
        var brightness = runeos.util.Color.getBrightness(this.backgroundColor);
        this.m_backgroundTextColor = brightness > this.m_textConfig.brightnessThreshold ? "#000000" : "#ffffff";
    }
    var overImage = this.m_hasVisibleImage();
    this.m_titleField.color = overImage ? this.m_config.labelImageTextColor : this.m_backgroundTextColor;
    this.m_updateTextShadows(overImage);
};

/**
 * Tests whether decoded icon pixels are currently visible.
 *
 * @returns {boolean} Whether labels are drawn over an icon.
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_hasVisibleImage = function() {
    return this.imageOpacity > 0;
};

/**
 * Applies the same optional shadow to all owned labels.
 *
 * @param {boolean} enabled Whether icon contrast support is needed.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_updateTextShadows = function(enabled) {
    if (this.m_textOverImage === enabled) return;
    this.m_textOverImage = enabled;
    var fields = this.m_fields;
    for (var i = 0; i < fields.length; i++) {
        if (!fields[i]) continue;
        fields[i].shadowColor = enabled ? this.m_config.labelShadowColor : "transparent";
        fields[i].shadowBlur = enabled ? this.m_config.labelShadowBlurPx : 0;
        fields[i].shadowOffsetY = enabled ? this.m_config.labelShadowOffsetYPx : 0;
    }
};

/**
 * Draws the shared rounded badge background and outline.
 *
 * @param {CanvasRenderingContext2D} context Destination drawing context.
 * @param {runeos.text.TextField} field Positioned badge text.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_drawBadge = function(context, field) {
    if (!field.visible || field.alpha <= 0) return;

    var padding = this.m_config.stagePaddingPx;
    var vertical = this.m_getBadgeVerticalPadding();
    var height = field.height + vertical * 2;
    var width = field.width + padding * 2;
    var x = field.x - padding;
    var y = field.y - vertical;

    context.save();
    try {
        context.globalAlpha *= field.alpha;
        context.fillStyle = this.m_config.stageBackgroundColor;
        context.strokeStyle = this.m_config.badgeBorderColor;
        context.lineWidth = 1;
        runeos.ui.PanelShape.trace(context, x + 0.5, y + 0.5, width - 1, height - 1,
            runeos.ui.tilemap.TileLabels.BADGE_RADIUS);
        context.fill();
        context.stroke();
    } finally {
        context.restore();
    }
};

/**
 * Draws shading that reaches full strength at the title and covers the labels below.
 *
 * @param {CanvasRenderingContext2D} context Destination drawing context.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_renderLabelBackdrop = function(context) {
    if (!this.selected || !this.m_hasVisibleImage() || this.m_config.labelGradientOpacity === 0) return;
    var label = this.m_subtitleField.visible ? this.m_subtitleField : this.m_titleField;
    var top = Math.max(0, label.y - this.m_config.labelGradientPaddingPx);
    var bottom = Math.max(top + 1, this.m_titleField.y);
    var gradient = this.m_getLabelGradient(context, top, bottom);
    context.save();
    try {
        context.globalAlpha *= this.imageOpacity;
        context.fillStyle = gradient;
        context.fillRect(0, top, this.width, this.height - top);
    } finally {
        context.restore();
    }
};

/**
 * Reuses the label gradient until its context or drawing bounds change.
 *
 * @param {CanvasRenderingContext2D} context Tile drawing context.
 * @param {number} top Gradient start position.
 * @param {number} bottom Position where the shading reaches full strength.
 *
 * @returns {CanvasGradient} Cached gradient paint.
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_getLabelGradient = function(context, top, bottom) {
    var cached = this.m_labelGradient;
    if (cached && cached.context === context && cached.width === this.width && cached.height === this.height &&
        cached.top === top && cached.bottom === bottom) {
        return cached.paint;
    }

    var gradient = this.m_createLabelGradient(context, top, bottom);
    this.m_labelGradient = {
        context: context,
        width: this.width,
        height: this.height,
        top: top,
        bottom: bottom,
        paint: gradient
    };
    return gradient;
};

/**
 * Creates the shading from its transparent edge to its configured opacity.
 *
 * @param {CanvasRenderingContext2D} context Tile drawing context.
 * @param {number} top Gradient start position in tile pixels.
 * @param {number} bottom Position of full shading in tile pixels.
 *
 * @returns {CanvasGradient} Gradient used to shade the label backdrop.
 * @private
 */
runeos.ui.tilemap.TileLabels.prototype.m_createLabelGradient = function(context, top, bottom) {
    var gradient = context.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(0,0,0," + this.m_config.labelGradientOpacity + ")");
    return gradient;
};


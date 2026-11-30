//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new CategoryHeader instance.
 *
 * @constructor
 * @extends runeos.display.DisplayObjectContainer
 *
 * @param {Object} [options] Dimensions and optional visual settings.
 *
 * @class
 * @classdesc
 *
 * A fixed selector header displaying the category title, game count, description
 * and page position. The parent supplies content and local bounds; this component owns its labels
 * and layout.
 */
runeos.ui.CategoryHeader = function(options) {

    //--------------------------------------------------------------------------
    // Default arguments
    //--------------------------------------------------------------------------

    options = options || {};
    var settings = runeos.system.Config.getGroup("selector", options.config);
    var text = runeos.system.Config.getGroup("text", options.textConfig);
    var minimumHeight = runeos.text.Typography.getHeight("title", text) + runeos.text.Typography.getHeight("detail", text) + runeos.ui.CategoryHeader.DESCRIPTION_GAP + runeos.ui.CategoryHeader.VERTICAL_PADDING;

    //--------------------------------------------------------------------------
    // Super call
    //--------------------------------------------------------------------------

    /**
     * Extends runeos.display.DisplayObjectContainer.
     */
    runeos.display.DisplayObjectContainer.call(this, 0, 0,
        options.width === undefined ? runeos.ui.CategoryHeader.DEFAULT_WIDTH : options.width,
        options.height === undefined ? Math.max(settings.menuBarHeightPx, minimumHeight) : options.height);

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * Immutable text settings for this component.
     *
     * @type {Object}
     * @private
     */
    this.m_textConfig = text;

    /**
     * Panel colors shared by the category header labels and divider.
     *
     * @type {Object}
     * @private
     */
    this.m_style = settings;

    /**
     * Available horizontal space supplied by the parent.
     *
     * @type {Object}
     * @private
     */
    this.m_contentBounds = {
        left: 0,
        width: this.width
    };

    /**
     * Dimensions used by the latest layout.
     *
     * @type {Object}
     * @private
     */
    this.m_layoutSize = {
        width: this.width,
        height: this.height
    };

    /**
     * Title field supporting long tilemap names.
     *
     * @type {runeos.text.TextField}
     * @private
     */
    this.m_titleField = null;

    /**
     * Remaining time in the title fade, in milliseconds.
     * @type {number}
     * @private
     */
    this.m_titleFadeRemaining = 0;

    /**
     * Signed starting offset of the entering title, in pixels.
     * @type {number}
     * @private
     */
    this.m_titleSlideDistance = 0;

    /**
     * Fixed game-count label beside the category title.
     *
     * @type {runeos.text.TextField}
     * @private
     */
    this.m_countField = null;

    /**
     * Subtle page indicator aligned to the content span's right edge.
     *
     * @type {runeos.text.TextField}
     * @private
     */
    this.m_positionField = null;

    /**
     * Subtle category description aligned with the title.
     *
     * @type {runeos.text.TextField}
     * @private
     */
    this.m_descriptionField = null;

    //--------------------------------------------------------------------------
    // Constructor call
    //--------------------------------------------------------------------------

    /**
     * Constructs the labels owned by this category header.
     */
    this.m_construct(options);
};

//------------------------------------------------------------------------------
// Inheritance
//------------------------------------------------------------------------------

runeos.ui.CategoryHeader.prototype = Object.create(runeos.display.DisplayObjectContainer.prototype);
runeos.ui.CategoryHeader.prototype.constructor = runeos.ui.CategoryHeader;

//------------------------------------------------------------------------------
// Public static constants
//------------------------------------------------------------------------------

/**
 * Default width for a standalone header.
 *
 * @constant {number}
 */
runeos.ui.CategoryHeader.DEFAULT_WIDTH = 1280;

/**
 * Duration of the title fade after category navigation, in milliseconds.
 * @constant {number}
 */
runeos.ui.CategoryHeader.TITLE_FADE_MS = 180;

/**
 * Starting distance of the category title slide, in pixels.
 * @constant {number}
 */
runeos.ui.CategoryHeader.TITLE_SLIDE_PX = 12;

/**
 * Space reserved around the header labels.
 *
 * @constant {number}
 */
runeos.ui.CategoryHeader.VERTICAL_PADDING = 10;

/**
 * Space separating the heading labels.
 *
 * @constant {number}
 */
runeos.ui.CategoryHeader.LABEL_GAP = 12;

/**
 * Extra width preserving the edge of measured glyphs.
 *
 * @constant {number}
 */
runeos.ui.CategoryHeader.TEXT_PADDING = 4;

/**
 * Top inset when the description is visible.
 *
 * @constant {number}
 */
runeos.ui.CategoryHeader.TOP_PADDING = 4;

/**
 * Space between the category heading and its description.
 *
 * @constant {number}
 */
runeos.ui.CategoryHeader.DESCRIPTION_GAP = 4;

//------------------------------------------------------------------------------
// Public prototype getter and setter methods
//------------------------------------------------------------------------------

/**
 * Text field showing the active group name.
 *
 * @member {runeos.text.TextField} titleField
 * @memberof runeos.ui.CategoryHeader
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.ui.CategoryHeader.prototype, "titleField", {
    /**
     * @this runeos.ui.CategoryHeader
     * @returns {runeos.text.TextField}
     * @ignore
     */
    get : function() {
        return this.m_titleField;
    }
});

/**
 * Count of games in the current category.
 *
 * @member {runeos.text.TextField} countField
 * @memberof runeos.ui.CategoryHeader
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.ui.CategoryHeader.prototype, "countField", {
    /**
     * @this runeos.ui.CategoryHeader
     * @returns {runeos.text.TextField}
     * @ignore
     */
    get : function() {
        return this.m_countField;
    }
});

/**
 * Position indicator for the active tilemap.
 *
 * @member {runeos.text.TextField} positionField
 * @memberof runeos.ui.CategoryHeader
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.ui.CategoryHeader.prototype, "positionField", {
    /**
     * @this runeos.ui.CategoryHeader
     * @returns {runeos.text.TextField}
     * @ignore
     */
    get : function() {
        return this.m_positionField;
    }
});

/**
 * Text field showing the selected category description.
 *
 * @member {runeos.text.TextField} descriptionField
 * @memberof runeos.ui.CategoryHeader
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.ui.CategoryHeader.prototype, "descriptionField", {
    /**
     * @this runeos.ui.CategoryHeader
     * @returns {runeos.text.TextField}
     * @ignore
     */
    get : function() {
        return this.m_descriptionField;
    }
});

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Sets the category information without depending on a navigation source.
 *
 * @param {string} name Category title.
 * @param {string} description Optional description.
 * @param {number} index Zero-based category index.
 * @param {number} total Number of categories.
 * @param {number} [gameCount] Number of displayed games.
 *
 * @returns {undefined}
 */
runeos.ui.CategoryHeader.prototype.setCategory = function(name, description, index, total, gameCount) {
    var title = name || "";
    this.visible = Boolean(title);
    var detail = description || "";
    var count = title && typeof gameCount === "number" ? gameCount + (gameCount === 1 ? " game" : " games") : "";
    var position = total > 0 ? (index + 1) + " of " + total : "";
    if (this.m_titleField.text === title && this.m_descriptionField.text === detail && this.m_positionField.text === position && this.m_countField.text === count) return;
    this.m_titleField.text = title;
    this.m_countField.text = count;
    this.m_countField.visible = !!count;
    this.m_descriptionField.text = detail;
    this.m_descriptionField.visible = !!detail;
    this.m_positionField.text = position;
    this.m_updateLayout();
};

/**
 * Fades and slides the current title in after category navigation.
 * @param {number} [direction=0] Negative for left, positive for right.
 * @returns {undefined}
 */
runeos.ui.CategoryHeader.prototype.fadeInTitle = function(direction) {
    this.m_titleSlideDistance = (direction || 0) * runeos.ui.CategoryHeader.TITLE_SLIDE_PX;
    this.m_titleFadeRemaining = runeos.ui.CategoryHeader.TITLE_FADE_MS;
    this.m_updateTitleFade(0);
};

/**
 * Sets the content span in local coordinates.
 *
 * @param {number} left Left edge in pixels.
 * @param {number} width Available width in pixels.
 *
 * @returns {undefined}
 */
runeos.ui.CategoryHeader.prototype.setContentBounds = function(left, width) {
    if (this.m_contentBounds.left === left && this.m_contentBounds.width === width) return;
    this.m_contentBounds.left = left;
    this.m_contentBounds.width = width;
    this.m_updateLayout();
};

//------------------------------------------------------------------------------
// Override public prototype methods (ENGINE)
//------------------------------------------------------------------------------

/**
 * Renders the header and the divider above the game library.
 *
 * @returns {undefined}
 * @override
 * @ignore
 */
runeos.ui.CategoryHeader.prototype.render = function() {
    runeos.display.DisplayObjectContainer.prototype.render.call(this);
    this.m_drawDivider();
};

/**
 * Updates layout after resizing and advances the owned text fields.
 *
 * @param {number} step Current time step in milliseconds.
 *
 * @returns {undefined}
 */
runeos.ui.CategoryHeader.prototype.update = function(step) {
    if (this.width !== this.m_layoutSize.width || this.height !== this.m_layoutSize.height) this.m_updateLayout();
    if (this.m_titleFadeRemaining > 0) this.m_updateTitleFade(step);
    runeos.display.DisplayObjectContainer.prototype.update.call(this, step);
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Advances the title fade and applies its eased horizontal offset.
 * @param {number} step Current time step in milliseconds.
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_updateTitleFade = function(step) {
    this.m_titleFadeRemaining = Math.max(0, this.m_titleFadeRemaining - step);
    var remaining = this.m_titleFadeRemaining / runeos.ui.CategoryHeader.TITLE_FADE_MS;
    var eased = remaining * remaining;
    this.m_titleField.alpha = this.m_titleField["style"].alpha * (1 - 0.55 * eased);
    var left = Math.max(0, Math.min(this.width, this.m_contentBounds.left));
    this.m_titleField.x = left + this.m_titleSlideDistance * eased;
};

/**
 * Runs the initialization steps owned by this instance.
 *
 * @param {Object} options Constructor settings.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_construct = function(options) {
    this.backgroundColor = options.backgroundColor === undefined ?
        this.m_style.headerBackgroundColor : options.backgroundColor;
    this.visible = false;
    this.m_constructTitle();
    this.m_constructCount();
    this.m_constructPosition();
    this.m_constructDescription();
    this.m_updateLayout();
};

/**
 * Draws the divider inside the bottom edge of the header.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_drawDivider = function() {
    if (this.width <= 0 || this.height < 1) return;
    var context = this["canvas"]["context"];
    context.save();
    context.fillStyle = this.m_style.headerDividerColor;
    context.fillRect(0, this.height - 1, this.width, 1);
    context.restore();
};

/**
 * Creates the accent-colored label for the active category.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_constructTitle = function() {
    this.m_titleField = new runeos.text.TextField({
        config: this.m_textConfig,
        role: "title",
        color: this.m_style.headerAccentColor
    });
    this.addChild(this.m_titleField);
};

/**
 * Creates the secondary count label using the body family for punctuation.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_constructCount = function() {
    this.m_countField = new runeos.text.TextField({
        config: this.m_textConfig,
        role: "count",
        color: this.m_style.headerMutedColor
    });
    this.m_countField.visible = false;
    this.addChild(this.m_countField);
};

/**
 * Creates the position label.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_constructPosition = function() {
    this.m_positionField = new runeos.text.TextField({
        config: this.m_textConfig,
        role: "position",
        color: this.m_style.headerMutedColor
    });
    this.addChild(this.m_positionField);
};

/**
 * Creates the description label.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_constructDescription = function() {
    this.m_descriptionField = new runeos.text.TextField({
        config: this.m_textConfig,
        role: "detail",
        color: this.m_style.headerMutedColor
    });
    this.m_descriptionField.visible = false;
    this.addChild(this.m_descriptionField);
};

/**
 * Fits the labels within the supplied content span.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_updateLayout = function() {
    var left = Math.max(0, Math.min(this.width, this.m_contentBounds.left));
    var available = Math.max(0, Math.min(this.m_contentBounds.width, this.width - left));
    this.m_layoutHeading(left, available);
    this.m_layoutDescription(left, available);
    this.m_layoutSize.width = this.width;
    this.m_layoutSize.height = this.height;
};

/**
 * Places the heading, fixed count and right-aligned page indicator.
 *
 * @param {number} left Content left edge.
 * @param {number} available Available content width.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_layoutHeading = function(left, available) {
    var title = this.m_titleField;
    var count = this.m_countField;
    var position = this.m_positionField;
    var metadataWidth = Math.floor(available / 2);
    position.width = position.text ? Math.min(metadataWidth,
        Math.ceil(position["textWidth"]) + runeos.ui.CategoryHeader.TEXT_PADDING) : 0;
    var countWidth = Math.ceil(count["textWidth"]) + runeos.ui.CategoryHeader.TEXT_PADDING;
    var gap = runeos.ui.CategoryHeader.LABEL_GAP;
    var positionGap = position.width ? gap : 0;
    count.width = count.visible && countWidth + positionGap <= metadataWidth - position.width ? countWidth : 0;
    var used = position.width + count.width + (count.width ? positionGap : 0);
    var titleWidth = Math.max(0, available - used - (used ? gap : 0));
    title.width = Math.min(Math.ceil(title["textWidth"]) + runeos.ui.CategoryHeader.TEXT_PADDING, titleWidth);
    var fadeRemaining = this.m_titleFadeRemaining / runeos.ui.CategoryHeader.TITLE_FADE_MS;
    title.x = left + this.m_titleSlideDistance * fadeRemaining * fadeRemaining;
    title.y = this.m_descriptionField.visible ? runeos.ui.CategoryHeader.TOP_PADDING : (this.height - title.height) / 2;
    position.x = left + available - position.width;
    count.x = position.x - count.width - (count.width ? positionGap : 0);
    count.y = title.y + (title.height - count.height) / 2;
    position.y = title.y + (title.height - position.height) / 2;
};

/**
 * Places the description below the heading.
 *
 * @param {number} left Content left edge.
 * @param {number} available Available content width.
 *
 * @returns {undefined}
 * @private
 */
runeos.ui.CategoryHeader.prototype.m_layoutDescription = function(left, available) {
    this.m_descriptionField.x = left;
    this.m_descriptionField.y = this.m_titleField.y + this.m_titleField.height + runeos.ui.CategoryHeader.DESCRIPTION_GAP;
    this.m_descriptionField.width = available;
};


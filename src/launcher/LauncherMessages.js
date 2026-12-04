//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates the notification presentation for one launcher scene.
 *
 * @constructor
 *
 * @param {runeos.display.Stage} stage Stage managing the display objects.
 * @param {runeos.ui.tilemap.Tilemaps} tilemaps Source of viewport dimensions.
 * @param {runeos.ui.ScreenDimmer} dimmer Overlay above both notifications.
 * @param {Object} textConfig Shared text settings.
 *
 * @class
 * @classdesc
 *
 * Presents transient status and persistent empty-library guidance.
 */
runeos.launcher.LauncherMessages = function(stage, tilemaps, dimmer, textConfig) {

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * @type {runeos.display.Stage}
     * @private
     */
    this.m_stage = stage;

    /**
     * @type {runeos.ui.tilemap.Tilemaps}
     * @private
     */
    this.m_tilemaps = tilemaps;

    /**
     * @type {runeos.ui.ScreenDimmer}
     * @private
     */
    this.m_screenDimmer = dimmer;

    /**
     * @type {Object}
     * @private
     */
    this.m_textConfig = textConfig;

    /**
     * Lazily created, nonblocking error notification.
     *
     * @type {runeos.ui.Notification}
     * @private
     */
    this.m_notification = null;

    /**
     * Persistent empty-library guidance, independent of temporary errors.
     *
     * @type {runeos.ui.Notification}
     * @private
     */
    this.m_emptyNotification = null;
};

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Returns the transient notification for the shared launch loading stage.
 *
 * @returns {?runeos.ui.Notification}
 */
runeos.launcher.LauncherMessages.prototype.getNotification = function() {
    return this.m_notification;
};

/**
 * Checks whether the same transient status is already visible.
 *
 * @param {string} message User-facing text.
 * @param {string} status Notification status.
 *
 * @returns {boolean}
 */
runeos.launcher.LauncherMessages.prototype.isShowing = function(message, status) {
    return this.m_matches(this.m_notification, message, status);
};

/**
 * Reuses the status component and places it above the scene content.
 *
 * @param {string} message User-facing status.
 * @param {runeos.ui.Notification.Options} [options] Notification status and timing options.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherMessages.prototype.show = function(message, options) {
    if (!this.m_notification) this.m_constructNotification();
    this.m_raise(this.m_notification);
    this.m_raise(this.m_screenDimmer);
    this.m_notification.show(message, options);
};

/**
 * Hides the transient notification.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherMessages.prototype.hide = function() {
    if (this.m_notification) this.m_notification.hide();
};

/**
 * Presents empty-library guidance without restarting an unchanged message.
 *
 * @param {string} message User-facing guidance.
 * @param {string} status Notification status.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherMessages.prototype.showEmpty = function(message, status) {
    if (!this.m_emptyNotification) this.m_constructEmptyNotification();
    if (this.m_matches(this.m_emptyNotification, message, status)) return;
    this.m_emptyNotification.show(message, {persistent: true, status: status});
};

/**
 * Hides empty-library guidance.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherMessages.prototype.hideEmpty = function() {
    if (this.m_emptyNotification) this.m_emptyNotification.hide();
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Checks both visibility and content before reusing a displayed message.
 *
 * @param {?runeos.ui.Notification} notification Existing notification.
 * @param {string} message User-facing text.
 * @param {string} status Notification status.
 *
 * @returns {boolean}
 * @private
 */
runeos.launcher.LauncherMessages.prototype.m_matches = function(notification, message, status) {
    return !!notification && notification.visible && notification.matches(message, status);
};

/**
 * Moves a display object above the current stage contents.
 *
 * @param {runeos.display.DisplayObject} child Object to place on top.
 *
 * @returns {undefined}
 * @private
 */
runeos.launcher.LauncherMessages.prototype.m_raise = function(child) {
    this.m_stage.removeChild(child);
    this.m_stage.addChild(child);
};

/**
 * Constructs the reusable notification only when a message is needed.
 *
 * @returns {undefined}
 * @private
 */
runeos.launcher.LauncherMessages.prototype.m_constructNotification = function() {
    this.m_notification = new runeos.ui.Notification({
        width: this.m_tilemaps.width,
        height: this.m_tilemaps.height,
        textConfig: this.m_textConfig
    });
};

/**
 * Constructs persistent guidance using the shared canvas notification component.
 * Temporary errors and inactivity shading remain above this message.
 *
 * @returns {undefined}
 * @private
 */
runeos.launcher.LauncherMessages.prototype.m_constructEmptyNotification = function() {
    this.m_emptyNotification = new runeos.ui.Notification({
        width: this.m_tilemaps.width,
        height: this.m_tilemaps.height,
        textConfig: this.m_textConfig,
        config: {maxWidthPx: this.m_tilemaps.width}
    });
    this.m_stage.addChild(this.m_emptyNotification);
    if (this.m_notification) this.m_raise(this.m_notification);
    this.m_raise(this.m_screenDimmer);
};

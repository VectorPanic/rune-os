//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a tracker for the application exit shortcuts.
 *
 * @constructor
 *
 * @param {Object} config Input settings for the exit duration and button threshold.
 * @param {Object} indicatorConfig Settings for the controller's hold cue.
 *
 * @class
 * @classdesc
 *
 * Tracks Escape and each controller independently during a hosted application.
 */
runeos.application.ExitHold = function(config, indicatorConfig) {

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * @type {Object}
     * @private
     */
    this.m_config = config;

    /**
     * @type {Object}
     * @private
     */
    this.m_exitIndicatorConfig = indicatorConfig;

    /**
     * Elapsed Escape hold in milliseconds, or null while released.
     *
     * @type {?number}
     * @private
     */
    this.m_escapeElapsed = null;

    /**
     * Hold progress per controller slot.
     *
     * @type {Array.<?runeos.application.ExitHold.ControllerHold>}
     * @private
     */
    this.m_gamepadHolds = [];
};

//------------------------------------------------------------------------------
// Private static types
//------------------------------------------------------------------------------

/**
 * Progress for one controller slot, including whether its cue has played.
 *
 * @typedef {{
 *     id: string,
 *     elapsed: number,
 *     notified: boolean
 * }}
 * @private
 */
runeos.application.ExitHold.ControllerHold;

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Begins timing Escape on its first press.
 *
 * @returns {undefined}
 */
runeos.application.ExitHold.prototype.pressEscape = function() {
    if (this.m_escapeElapsed === null) this.m_escapeElapsed = 0;
};

/**
 * Clears the keyboard hold when Escape is released.
 *
 * @returns {undefined}
 */
runeos.application.ExitHold.prototype.releaseEscape = function() {
    this.m_escapeElapsed = null;
};

/**
 * Clears all input progress on focus or execution changes.
 *
 * @returns {undefined}
 */
runeos.application.ExitHold.prototype.reset = function() {
    this.releaseEscape();
    this.m_gamepadHolds.length = 0;
};

/**
 * Advances the shortcuts, giving a completed keyboard hold priority.
 *
 * @param {number} step Elapsed frame time in milliseconds.
 *
 * @returns {boolean}
 */
runeos.application.ExitHold.prototype.update = function(step) {
    return this.m_updateEscapeExit(step) || this.m_updateGamepadExit(step);
};

/**
 * Finds the most advanced active shortcut without combining independent holds.
 *
 * @returns {number} Longest active hold in milliseconds.
 */
runeos.application.ExitHold.prototype.getElapsed = function() {
    var elapsed = this.m_escapeElapsed === null ? 0 : this.m_escapeElapsed;
    for (var i = 0; i < this.m_gamepadHolds.length; i++) {
        var hold = this.m_gamepadHolds[i];
        if (hold) elapsed = Math.max(elapsed, hold.elapsed);
    }
    return elapsed;
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Detects Escape held continuously for the configured exit duration.
 * Repeated keydown events do not restart the hold; keyup and focus changes do.
 *
 * @param {number} step Elapsed frame time in milliseconds.
 *
 * @returns {boolean} Whether the keyboard exit hold is complete.
 * @private
 */
runeos.application.ExitHold.prototype.m_updateEscapeExit = function(step) {
    if (this.m_escapeElapsed === null) return false;
    if (typeof step === "number" && isFinite(step) && step > 0) this.m_escapeElapsed += step;
    return this.m_escapeElapsed >= this.m_config.exitHoldMs;
};

/**
 * Detects Select + Start held on one controller for the configured duration. This narrow
 * shortcut stays active while normal OS navigation is suspended during Application.
 * Release, disconnect and device replacement reset the affected slot.
 *
 * @param {number} step Elapsed frame time in milliseconds.
 *
 * @returns {boolean} Whether a controller completed the hold.
 * @private
 */
runeos.application.ExitHold.prototype.m_updateGamepadExit = function(step) {
    var states = runeos.input.Gamepad.getStates();
    step = typeof step === "number" && isFinite(step) ? Math.max(0, step) : 0;
    this.m_gamepadHolds.length = states.length;
    for (var i = 0; i < states.length; i++) {
        if (this.m_updateControllerHold(states[i], i, step)) return true;
    }

    return false;
};

/**
 * Updates an individual slot, resetting its progress when the shortcut breaks.
 *
 * @param {?Gamepad} state Controller snapshot.
 * @param {number} index Controller slot.
 * @param {number} step Elapsed frame time in milliseconds.
 *
 * @returns {boolean} Whether this controller completed the hold.
 * @private
 */
runeos.application.ExitHold.prototype.m_updateControllerHold = function(state, index, step) {
    var buttons = state && state.buttons;
    if (!state || state.connected === false || !buttons ||
        !runeos.input.Gamepad.isButtonPressed(buttons[runeos.input.Gamepad.SELECT], this.m_config.buttonThreshold) ||
        !runeos.input.Gamepad.isButtonPressed(buttons[runeos.input.Gamepad.START], this.m_config.buttonThreshold)) {
        this.m_gamepadHolds[index] = null;
        return false;
    }
    var hold = this.m_gamepadHolds[index];
    if (!hold || hold.id !== state.id) {
        // The first sample establishes the start, not an already elapsed hold.
        hold = {
            id: state.id,
            elapsed: 0,
            notified: false
        };
        this.m_gamepadHolds[index] = hold;
    } else {
        hold.elapsed += step;
    }
    if (hold.elapsed >= this.m_config.exitHoldMs) {
        runeos.input.Haptics.play({index: index, id: hold.id}, "exit");
        return true;
    }
    this.m_cueExitHold(hold, index);
    return false;
};

/**
 * Gives one light cue when a controller hold reaches the indicator delay.
 *
 * @param {!runeos.application.ExitHold.ControllerHold} hold Controller hold.
 * @param {number} index Controller slot.
 * @returns {undefined}
 * @private
 */
runeos.application.ExitHold.prototype.m_cueExitHold = function(hold, index) {
    if (hold.notified || !this.m_exitIndicatorConfig.enabled || hold.elapsed <= 0 ||
        hold.elapsed < this.m_exitIndicatorConfig.delayMs) return;
    hold.notified = true;
    runeos.input.Haptics.play({index: index, id: hold.id}, "hold");
};

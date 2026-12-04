//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new instance of the Haptics class.
 *
 * @constructor
 *
 * @class
 * @classdesc
 *
 * Plays short system cues on the controller that triggered an action.
 */
runeos.input.Haptics = function() {
    console.warn("This class is not meant to be instantiated; all content is static.");
};

//------------------------------------------------------------------------------
// Public static types
//------------------------------------------------------------------------------

/** @typedef {{index: number, id: string}} */
runeos.input.Haptics.Target;

//------------------------------------------------------------------------------
// Private static properties
//------------------------------------------------------------------------------

/** @const {!Object<string, !Object>} @private */
runeos.input.Haptics.EFFECTS = {
    category: {duration: 35, strongMagnitude: 0.06, weakMagnitude: 0.20},
    edge: {duration: 28, strongMagnitude: 0, weakMagnitude: 0.13},
    launch: {duration: 75, strongMagnitude: 0.22, weakMagnitude: 0.36},
    hold: {duration: 35, strongMagnitude: 0, weakMagnitude: 0.16},
    exit: {duration: 85, strongMagnitude: 0.24, weakMagnitude: 0.40}
};

/** @type {!Object<number, number>} @private */
runeos.input.Haptics.m_navigationTimes = {};

//------------------------------------------------------------------------------
// Public static methods
//------------------------------------------------------------------------------

/**
 * Plays a finite cue if the originating slot still has a supported device.
 *
 * @param {?runeos.input.Haptics.Target} target Captured controller identity.
 * @param {string} cue Named system action.
 * @returns {undefined}
 */
runeos.input.Haptics.play = function(target, cue) {
    if (!target || !runeos.system.Config.getGroup("input").vibrationEnabled ||
        (typeof document !== "undefined" && !document.hasFocus())) return;

    var device = runeos.input.Gamepad.getStates()[target.index];
    if (!device || device.connected === false || device.id !== target.id) return;
    var effect = runeos.input.Haptics.EFFECTS[cue];
    if (!effect) return;
    try {
        var actuator = device["vibrationActuator"];
        if (!actuator || typeof actuator["playEffect"] !== "function" ||
            (actuator["effects"] && actuator["effects"].indexOf("dual-rumble") === -1)) return;
        if ((cue === "category" || cue === "edge") && !runeos.input.Haptics.m_allowNavigation(target.index)) return;
        Promise.resolve(actuator["playEffect"]("dual-rumble", effect)).catch(function() {});
    } catch (error) {
        // Vibration is optional and must never interrupt a system action.
    }
};

//------------------------------------------------------------------------------
// Private static methods
//------------------------------------------------------------------------------

/**
 * Limits the rate of navigation cues independently per controller slot.
 *
 * @param {number} index Controller slot.
 * @returns {boolean}
 * @private
 */
runeos.input.Haptics.m_allowNavigation = function(index) {
    var now = Date.now();
    var last = runeos.input.Haptics.m_navigationTimes[index];
    if (last !== undefined && now - last < 80) return false;
    runeos.input.Haptics.m_navigationTimes[index] = now;
    return true;
};

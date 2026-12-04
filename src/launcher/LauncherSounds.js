//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates the sound feedback for one launcher scene.
 *
 * @constructor
 *
 * @param {Object} config Shared audio settings.
 *
 * @class
 * @classdesc
 *
 * Owns navigation, launch and return voices and their playback state.
 */
runeos.launcher.LauncherSounds = function(config) {

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * @type {Object}
     * @private
     */
    this.m_audioConfig = config;

    /**
     * Reusable navigation voice, created after resource loading.
     *
     * @type {runeos.media.Sound}
     * @private
     */
    this.m_navigateSound = null;

    /**
     * Game-launch confirmation voice.
     *
     * @type {runeos.media.Sound}
     * @private
     */
    this.m_startSound = null;

    /**
     * Return-from-game confirmation voice.
     *
     * @type {runeos.media.Sound}
     * @private
     */
    this.m_stopSound = null;

    /**
     * Waits for the OS audio channel to resume after Application.
     *
     * @type {boolean}
     * @private
     */
    this.m_stopSoundPending = false;

    /**
     * Whether the current exit should allow the start sound to finish.
     *
     * @type {boolean}
     * @private
     */
    this.m_launchSoundPlayed = false;

    /**
     * Whether navigation-audio loading has started.
     *
     * @type {boolean}
     * @private
     */
    this.m_soundStarted = false;

    /**
     * Whether pending loads should be ignored.
     *
     * @type {boolean}
     * @private
     */
    this.m_disposed = false;
};

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Preloads reusable navigation and launch voices without delaying the
 * interface.
 *
 * @param {?runeos.media.Sounds} sounds Shared OS sound system.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherSounds.prototype.load = function(sounds) {
    if (!sounds || this.m_soundStarted || this.m_disposed) return;
    this.m_soundStarted = true;
    var feedback = this;
    [
        {
            name: "runeos_sound_navigate",
            key: "selection",
            field: "m_navigateSound",
            preservesPitch: false
        },
        {
            name: "runeos_sound_start",
            key: "start",
            field: "m_startSound",
            preservesPitch: true
        },
        {
            name: "runeos_sound_stop",
            key: "stop",
            field: "m_stopSound",
            preservesPitch: true
        }
    ].forEach(function(resource) {
        var config = feedback.m_audioConfig[resource.key];
        if (!config.enabled && !(resource.key === "selection" && feedback.m_audioConfig.categoryChange.enabled)) return;
        sounds.load(resource.name, config.url).then(function() {
            if (feedback.m_disposed) return;
            var sound = sounds["sound"].get(resource.name);
            sound.preservesPitch = resource.preservesPitch;
            sound.volume = config.volume;
            feedback[resource.field] = sound;
        }).catch(function(error) {
            if (!feedback.m_disposed) console.warn("Launcher audio: " + error.message);
        });
    });
};

/**
 * Plays selection or category feedback using the navigation voice.
 *
 * @param {boolean} categoryChanged Whether selection moved to another category.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherSounds.prototype.playNavigation = function(categoryChanged) {
    if (!this.m_navigateSound) return;
    var effect = categoryChanged ? this.m_audioConfig.categoryChange : this.m_audioConfig.selection;
    if (!effect.enabled) return;
    this.m_navigateSound.volume = effect.volume;
    this.m_navigateSound.rate = effect.playbackRate * (1 - effect.pitchVariation + Math.random() * effect.pitchVariation * 2);
    this.m_navigateSound.play(true);
};

/**
 * Confirms a prepared launch once, before the exit transition starts.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherSounds.prototype.playStart = function() {
    if (!this.m_startSound || this.m_launchSoundPlayed) return;
    if (this.m_navigateSound) this.m_navigateSound.stop();
    this.cancelStop();
    this.m_launchSoundPlayed = true;
    this.m_startSound.play(true);
};

/**
 * Queues feedback for the first available launcher frame after return.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherSounds.prototype.queueStop = function() {
    this.m_stopSoundPending = true;
};

/**
 * Plays deferred return audio once the selector becomes available.
 *
 * @param {?runeos.media.Sounds} sounds Shared OS sound system.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherSounds.prototype.playPendingStop = function(sounds) {
    if (this.m_stopSoundPending && this.m_stopSound && sounds && sounds.enabled) {
        this.m_stopSoundPending = false;
        this.m_stopSound.play(true);
    }
};

/**
 * Cancels queued or playing return feedback before departure.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherSounds.prototype.cancelStop = function() {
    this.m_stopSoundPending = false;
    if (this.m_stopSound) this.m_stopSound.stop();
};

/**
 * Returns the active launch voice duration for the scene transition.
 *
 * @returns {?number} Duration in milliseconds, or null without launch feedback.
 */
runeos.launcher.LauncherSounds.prototype.getLaunchDuration = function() {
    return this.m_launchSoundPlayed && this.m_startSound ? this.m_startSound["duration"] * 1000 : null;
};

/**
 * Ends launch audio when the outgoing scene has finished.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherSounds.prototype.finishLaunch = function() {
    if (this.m_startSound) this.m_startSound.stop();
    this.m_launchSoundPlayed = false;
};

/**
 * Releases the launcher's loaded voices and clears pending stop feedback.
 *
 * @returns {undefined}
 */
runeos.launcher.LauncherSounds.prototype.dispose = function() {
    if (this.m_disposed) return;
    this.m_disposed = true;
    if (this.m_navigateSound) this.m_navigateSound.dispose();
    if (this.m_startSound) this.m_startSound.dispose();
    if (this.m_stopSound) this.m_stopSound.dispose();
    this.m_stopSoundPending = false;
    this.m_stopSound = null;
    this.m_navigateSound = null;
    this.m_startSound = null;
};

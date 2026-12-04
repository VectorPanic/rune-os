//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new Application instance.
 *
 * @constructor
 * @extends runeos.scene.Scene
 *
 * @param {string} [source="./rtest.js"] Executable application bundle URL.
 * @param {runeos.scene.Scene} [returnScene] Scene restored if loading or execution fails.
 * @param {runeos.scene.Application.Options} [options] Optional input and loading settings.
 *
 * @class
 * @classdesc
 *
 * Loads and drives a Rune application while it owns the shared screen output.
 */
runeos.scene.Application = function(source, returnScene, options) {

    //--------------------------------------------------------------------------
    // Default arguments
    //--------------------------------------------------------------------------

    options = options || {};
    
    //--------------------------------------------------------------------------
    // Super call
    //--------------------------------------------------------------------------

    runeos.scene.Scene.call(this);
    this.renderToScreen = false;

    //--------------------------------------------------------------------------
    // Protected properties
    //--------------------------------------------------------------------------

    /**
     * Immutable input settings used by this component.
     *
     * @type {Object}
     * @protected
     */
    this.m_config = runeos.system.Config.getGroup("input", options.config);

    /**
     * Application bundle URL.
     *
     * @type {string}
     * @protected
     */
    this.m_source = runeos.util.Paths.resolve(source || "./rtest.js");

    /**
     * Scene restored on failure, preserving its selection.
     *
     * @type {runeos.scene.Scene}
     * @protected
     */
    this.m_returnScene = returnScene || null;

    /**
     * Running application instance.
     *
     * @type {?runeos.application.SdkLifecycle.Instance}
     * @protected
     */
    this.m_app = null;

    /**
     * Highscore synchronization owned by this application session.
     *
     * @type {?runeos.sync.HighscoreSync}
     * @private
     */
    this.m_highscoreSync = null;

    /**
     * Current phase of this execution scene.
     *
     * @type {runeos.scene.Application.Phase}
     * @private
     */
    this.m_phase = runeos.scene.Application.Phase.IDLE;

    /**
     * Event subscriptions owned by this execution session.
     *
     * @type {runeos.util.EventBindings}
     * @protected
     */
    this.m_events = new runeos.util.EventBindings();

    /**
     * Whether exit shortcuts may be sampled in the focused window.
     *
     * @type {boolean}
     * @protected
     */
    this.m_gamepadFocused = true;

    /**
     * Whether this application scene offers the game exit shortcut reminder.
     *
     * @type {boolean}
     * @protected
     */
    this.m_showExitHint = true;

    /**
     * Whether this application returns to Launcher after inactivity.
     *
     * @type {boolean}
     * @protected
     */
    this.m_exitOnIdle = true;

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * Owned passive inactivity process.
     *
     * @type {runeos.application.ApplicationIdle}
     * @private
     */
    this.m_idle = new runeos.application.ApplicationIdle(
        runeos.system.Config.getGroup("applicationIdle", options.idleConfig),
        new runeos.input.Activity({gamepadConfig: this.m_config})
    );

    /**
     * Owned inactivity warning.
     *
     * @type {runeos.ui.GameMessage}
     * @private
     */
    this.m_idleMessage = null;

    /**
     * Exit feedback settings, separate from input timing and application output.
     *
     * @type {Object}
     * @private
     */
    this.m_exitIndicatorConfig = runeos.system.Config.getGroup("exitIndicator", options.exitIndicatorConfig);

    /**
     * Owned canvas indicator, created only after a hold passes its display delay.
     *
     * @type {runeos.ui.HoldIndicator}
     * @private
     */
    this.m_exitIndicator = null;

    /**
     * Short game-start reminder, created on the first visible game frame.
     *
     * @type {runeos.ui.ExitHint}
     * @private
     */
    this.m_exitHint = null;

    /**
     * Borrowed application identity used only for incident diagnostics.
     *
     * @type {Object}
     * @private
     */
    this.m_metadata = options.metadata || null;

    /**
     * Catalog identity to record after the first successful game update.
     *
     * @type {?string}
     * @private
     */
    this.m_historyGameId = options.gameId || null;

    /**
     * Controller awaiting confirmation of the first successful game frame.
     *
     * @type {?runeos.input.Haptics.Target}
     * @private
     */
    this.m_launchController = options.controller || null;

    /**
     * Immutable loading settings used by this component.
     *
     * @type {Object}
     * @private
     */
    this.m_loadingConfig = runeos.system.Config.getGroup("loading", options.loadingConfig);

    /**
     * Bundle resources and registration, retained until shutdown completes.
     *
     * @type {?runeos.application.BundleScope}
     * @private
     */
    this.m_bundleScope = null;

    /**
     * File transport owning source-request cancellation and cleanup.
     *
     * @type {runeos.util.FileLoader}
     * @private
     */
    this.m_files = new runeos.util.FileLoader({config: this.m_loadingConfig});

    /**
     * Short failure message delivered after application shutdown completes.
     *
     * @type {string}
     * @private
     */
    this.m_failureMessage = "";

    /**
     * Whether this scene has registered its exit shortcut listeners.
     *
     * @type {boolean}
     * @private
     */
    this.m_exitBound = false;

    /**
     * Completion callbacks waiting for asynchronous application shutdown.
     *
     * @type {Array.<Function>}
     * @private
     */
    this.m_onStopped = [];

    /**
     * Tracks the independent holds that request application exit.
     *
     * @type {runeos.application.ExitHold}
     * @private
     */
    this.m_exitHold = new runeos.application.ExitHold(this.m_config, this.m_exitIndicatorConfig);
};

//------------------------------------------------------------------------------
// Inheritance
//------------------------------------------------------------------------------

runeos.scene.Application.prototype = Object.create(runeos.scene.Scene.prototype);
runeos.scene.Application.prototype.constructor = runeos.scene.Application;

//------------------------------------------------------------------------------
// Public static types
//------------------------------------------------------------------------------

/**
 * Optional constructor settings and configuration overrides.
 *
 * @typedef {{
 *     config: (Object|undefined),
 *     idleConfig: (Object|undefined),
 *     exitIndicatorConfig: (Object|undefined),
 *     loadingConfig: (Object|undefined),
 *     gameId: (string|undefined),
 *     controller: (runeos.input.Haptics.Target|undefined),
 *     metadata: (Object|undefined)
 * }}
 */
runeos.scene.Application.Options;

/**
 * Lifetime of one hosted application, from source loading through cleanup.
 *
 * @enum {string}
 * @private
 */
runeos.scene.Application.Phase = {
    IDLE: "idle",
    LOADING: "loading",
    STARTING: "starting",
    RUNNING: "running",
    STOPPING: "stopping",
    STOPPED: "stopped"
};

//------------------------------------------------------------------------------
// Public prototype getter and setter methods
//------------------------------------------------------------------------------

/**
 * OS stage to display while source loading is delayed. Input remains suspended.
 *
 * @member {runeos.display.Stage} loadingStage
 * @memberof runeos.scene.Application
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.scene.Application.prototype, "loadingStage", {
    /**
     * @this runeos.scene.Application
     * @returns {runeos.display.Stage}
     * @ignore
     */
    get : function() {
        var indicator = this.m_getLaunchIndicator();
        return this.m_phase === runeos.scene.Application.Phase.LOADING && indicator && indicator.visible ? this.m_returnScene["stage"] : null;
    }
});

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Cancels loading or stops the running application before returning to
 * Launcher.
 * Repeated exit requests cannot stop the application more than once.
 *
 * @param {Function} [onStopped] Optional continuation for an explicit scene change.
 *
 * @returns {undefined}
 */
runeos.scene.Application.prototype.exit = function(onStopped) {
    if (typeof onStopped === "function") {
        if (this.m_phase === runeos.scene.Application.Phase.STOPPED) {
            onStopped();
            return;
        }
        this.m_onStopped.push(onStopped);
    }
    if (this.m_isFinished()) return;
    this.m_prepareExit();
    this.m_stopApplication();
};

/**
 * Requests synchronization only for this scene's active application.
 *
 * @param {string} id SDK application identifier.
 * @param {Object} highscores Active SDK highscore object.
 * @param {Function} callback Completion callback.
 * @returns {undefined}
 */
runeos.scene.Application.prototype.syncHighscores = function(id, highscores, callback) {
    if (!this.m_isActive() || !this.m_app || this.m_app["id"] !== id ||
        this.m_app["highscores"] !== highscores || !this.m_highscoreSync) {
        if (typeof callback === "function") callback({success: false, updated: false});
        return;
    }
    this.m_highscoreSync.sync(id, highscores, callback);
};

//------------------------------------------------------------------------------
// Override public prototype methods (ENGINE)
//------------------------------------------------------------------------------

/**
 * Starts loading only after the scene has been selected.
 *
 * @returns {undefined}
 * @ignore
 */
runeos.scene.Application.prototype.init = function() {
    if (this.m_phase !== runeos.scene.Application.Phase.IDLE) return;
    this.m_phase = runeos.scene.Application.Phase.LOADING;
    if (this.m_exitOnIdle) this.m_idle.start();
    this.m_bindEvents();
    this.m_fetchSourceCode();
};

/**
 * Samples the host exit shortcut before driving the application's render loop.
 *
 * @param {number} step Elapsed frame time in milliseconds.
 *
 * @returns {undefined}
 * @ignore
 */
runeos.scene.Application.prototype.update = function(step) {
    if (this.m_isFinished()) return;
    if (this.m_exitIndicator) this.m_exitIndicator.restore();
    this.m_restoreMessages();
    if (this.m_exitHint) this.m_exitHint.update(step, this.m_exitHold.getElapsed() > 0);
    if (this.m_gamepadFocused && this.m_exitHold.update(step)) {
        this.exit();
        return;
    }
    this.m_updateExitIndicator();
    if (!this.m_app) {
        var indicator = this.m_getLaunchIndicator();
        if (indicator) indicator.update(step);
        return;
    }
    if (this.m_updateIdle(step)) return;
    try {
        runeos.application.SdkLifecycle.tick(this.m_app);
        this.m_confirmLaunch();
    } catch (error) {
        this.m_fail(error);
    }
};

/**
 * Draws exit feedback after application or loading-stage rendering has finished.
 *
 * @param {runeos.display.Canvas} canvas Shared output canvas.
 *
 * @returns {undefined}
 * @ignore
 */
runeos.scene.Application.prototype.render = function(canvas) {
    if (this.m_exitIndicator && ((this.m_exitHint && this.m_exitHint.visible) || this.m_idleMessage)) {
        this.m_exitIndicator.restore();
    }
    this.m_restoreMessages();
    if (this.m_isFinished()) return;
    if (this.m_showExitHint && this.m_app && this.m_exitHint) this.m_exitHint.render(canvas);
    if (this.m_idleMessage) this.m_idleMessage.render(canvas);
    if (this.m_exitIndicator) this.m_exitIndicator.render(canvas);
};

/**
 * Stops execution before the scene manager activates a replacement scene.
 *
 * @param {Function} onStopped Called after shutdown and cleanup have completed.
 *
 * @returns {undefined}
 * @ignore
 */
runeos.scene.Application.prototype.leave = function(onStopped) {
    this.exit(onStopped);
};

/**
 * Stops execution and completes final cleanup without choosing a return scene.
 * Repeated requests wait for the same shutdown. Screensaver inherits this path.
 *
 * @param {Function} [onDisposed] Called after application shutdown and cleanup.
 *
 * @returns {undefined}
 * @ignore
 */
runeos.scene.Application.prototype.dispose = function(onDisposed) {
    this.exit(function() {
        if (typeof onDisposed === "function") onDisposed();
    });
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Restores the canvas regions covered by the application messages.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_restoreMessages = function() {
    if (this.m_idleMessage) this.m_idleMessage.restore();
    if (this.m_exitHint) this.m_exitHint.restore();
};

/**
 * Attaches host input and focus listeners once for this application's lifetime.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_bindEvents = function() {
    if (this.m_exitBound) return;
    this.m_exitBound = true;
    this.m_events.add(window, "keydown", this.m_onKeyDown.bind(this), true);
    this.m_events.add(window, "keyup", this.m_onKeyUp.bind(this), true);
    this.m_events.add(window, "blur", this.m_onBlur.bind(this));
    this.m_events.add(window, "focus", this.m_onFocus.bind(this));
};

/**
 * Starts the host exit hold without forwarding Escape to the running application.
 *
 * @param {KeyboardEvent} event Host keyboard event.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_onKeyDown = function(event) {
    if (!this.m_consumeEscape(event)) return;
    if (!this.m_gamepadFocused || event.repeat) return;
    this.m_exitHold.pressEscape();
};

/**
 * Cancels the host exit hold when Escape is released.
 *
 * @param {KeyboardEvent} event Host keyboard event.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_onKeyUp = function(event) {
    if (!this.m_consumeEscape(event)) return;
    this.m_exitHold.releaseEscape();
    this.m_updateExitIndicator();
};

/**
 * Claims Escape for the active host scene before it reaches the game.
 *
 * @param {KeyboardEvent} event Host keyboard event.
 *
 * @returns {boolean} Whether the host consumed the event.
 * @private
 */
runeos.scene.Application.prototype.m_consumeEscape = function(event) {
    if (!this.m_isActive()) return false;
    if (event.key !== "Escape" && event.code !== "Escape" && event.keyCode !== 27) return false;

    event.preventDefault();
    event.stopImmediatePropagation();
    return true;
};

/**
 * Suspends exit input and clears held shortcuts when the window loses focus.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_onBlur = function() {
    this.m_gamepadFocused = false;
    this.m_resetExitHolds();
};

/**
 * Resumes exit input with fresh hold timing when the window regains focus.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_onFocus = function() {
    this.m_gamepadFocused = true;
    this.m_resetExitHolds();
};

/**
 * Removes input, exit feedback and pending file loading before stopping execution.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_prepareExit = function() {
    this.m_phase = runeos.scene.Application.Phase.STOPPING;
    if (this.m_highscoreSync) this.m_highscoreSync.dispose();
    this.m_highscoreSync = null;
    this.m_idle.dispose();

    if (this.m_exitIndicator) this.m_exitIndicator.restore();
    this.m_disposeMessages();

    this.m_events.dispose();
    this.m_resetExitHolds();
    if (this.m_exitIndicator) this.m_exitIndicator.dispose();
    this.m_exitIndicator = null;
    this.m_files.dispose();
};

/**
 * Disposes the inactivity warning and exit hint owned by the scene.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_disposeMessages = function() {
    if (this.m_idleMessage) this.m_idleMessage.dispose();
    this.m_idleMessage = null;
    if (this.m_exitHint) this.m_exitHint.dispose();
    this.m_exitHint = null;
};

/**
 * Stops execution once and completes cleanup after the SDK releases the screen.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_stopApplication = function() {
    var app = this.m_app;
    this.m_app = null;
    runeos.application.SdkLifecycle.stop(app, this.m_finishExit.bind(this));
};

/**
 * Releases owned resources before completing callbacks or returning to a scene.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_finishExit = function() {
    this.m_releaseApplication();
    var destination = this.m_returnScene;
    this.m_returnScene = null;
    this.m_phase = runeos.scene.Application.Phase.STOPPED;
    var callbacks = this.m_onStopped;
    this.m_onStopped = [];
    if (callbacks.length === 0) {
        this.m_returnToScene(destination);
        return;
    }
    for (var i = 0; i < callbacks.length; i++) callbacks[i]();
};

/**
 * Returns only if this application still owns the active scene.
 *
 * @param {runeos.scene.Scene} destination Previous scene, or null for Launcher.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_returnToScene = function(destination) {
    if (runeos.instance.scenes.current !== this) return;
    destination = destination || new runeos.scene.Launcher();
    runeos.instance.scenes.swap(destination);
    if (this.m_failureMessage && typeof destination.showError === "function") destination.showError(this.m_failureMessage);
};

/**
 * Updates the passive warning and uses the normal exit workflow on expiry.
 *
 * @param {number} step Elapsed milliseconds.
 *
 * @returns {boolean}
 * @private
 */
runeos.scene.Application.prototype.m_updateIdle = function(step) {
    if (!this.m_exitOnIdle) return false;
    if (this.m_idle.update(step)) {
        this.exit();
        return true;
    }
    var remaining = this.m_idle["remaining"];
    if (!remaining) {
        if (this.m_idleMessage) this.m_idleMessage.dispose();
        this.m_idleMessage = null;
        return false;
    }
    if (this.m_exitHint) this.m_exitHint.dispose();
    if (!this.m_idleMessage) {
        this.m_idleMessage = new runeos.ui.GameMessage(runeos.system.Config.getGroup("notifications"),
            runeos.system.Config.getGroup("text").bodySizePx);
    }
    this.m_idleMessage.show(runeos.system.Config.getGroup("notifications").idleWarning.replace("{seconds}", String(remaining)));
    return false;
};

/**
 * Requests the selected bundle through the scene's file loader.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_fetchSourceCode = function() {
    try {
        this.m_files.text(this.m_source, this.m_onSourceLoaded.bind(this), this.m_onSourceError.bind(this));
    } catch (error) {
        this.m_onSourceError(error);
    }
};

/**
 * Compiles the delivered source before handing it to the boot sequence.
 *
 * @param {string} source Application bundle source.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_onSourceLoaded = function(source) {
    if (!this.m_isLoadingSource()) return;
    if (!source) {
        this.m_onSourceError(new Error("Unable to load application: " + this.m_source));
        return;
    }

    try {
        this.m_boot(new Function(source));
    } catch (error) {
        this.m_fail(error);
    }
};

/**
 * Reports a file loading error while the request still belongs to this scene.
 *
 * @param {Error} error Source loading error.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_onSourceError = function(error) {
    if (this.m_isLoadingSource()) this.m_fail(error);
};

/**
 * Checks whether this scene can still accept a result from the file loader.
 *
 * @returns {boolean}
 * @private
 */
runeos.scene.Application.prototype.m_isLoadingSource = function() {
    return this.m_phase === runeos.scene.Application.Phase.LOADING && this.m_isActive();
};

/**
 * Executes a bundle and starts the application registered through
 * runeos.install.
 *
 * @param {Function} exec Compiled application bundle.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_boot = function(exec) {
    this.m_phase = runeos.scene.Application.Phase.STARTING;
    this.m_prepareBoot();
    this.m_bundleScope = new runeos.application.BundleScope(this.m_source);
    this.m_bundleScope.execute(exec);
    this.m_startRegistered();
};

/**
 * Retrieves the loading indicator owned by the return scene.
 *
 * @returns {?runeos.ui.Notification} Indicator, if the return scene provides one.
 * @private
 */
runeos.scene.Application.prototype.m_getLaunchIndicator = function() {
    return (this.m_returnScene && this.m_returnScene.launchIndicator) || null;
};

/**
 * Hides launch progress and refreshes the idle timer before execution.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_prepareBoot = function() {
    if (this.m_exitOnIdle) this.m_idle.start();
    var indicator = this.m_getLaunchIndicator();
    if (indicator) indicator.hide();
};

/**
 * Starts the registered application and initializes the post-start exit hint.
 *
 * @returns {undefined}
 * @throws {Error} When registration or the returned application instance is missing.
 * @private
 */
runeos.scene.Application.prototype.m_startRegistered = function() {
    var registration = this.m_bundleScope.getRegistration();
    this.m_highscoreSync = new runeos.sync.HighscoreSync(
        runeos.instance.config.sync.highscoresEnabled ? runeos.instance["highscoreProvider"] : null
    );
    this.m_app = registration.bootstrap(this.m_onStarted.bind(this));
    if (!this.m_app) throw new Error("Application bootstrap returned no instance.");
    this.m_idle.reset();
    if (this.m_showExitHint) {
        this.m_exitHint = new runeos.ui.ExitHint(runeos.system.Config.getGroup("notifications"),
            runeos.system.Config.getGroup("text").bodySizePx);
    }
};

/**
 * Accepts SDK readiness only while this scene is starting.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_onStarted = function() {
    if (this.m_phase === runeos.scene.Application.Phase.STARTING && this.m_isActive()) {
        this.m_phase = runeos.scene.Application.Phase.RUNNING;
    }
};

/**
 * Records the launch and plays controller feedback after a successful update.
 *
 * Each action runs once, while this scene is active and the SDK is ready.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_confirmLaunch = function() {
    if (this.m_phase !== runeos.scene.Application.Phase.RUNNING || !this.m_isActive()) return;

    if (this.m_historyGameId !== null) {
        runeos.launcher.RecentGames.getShared().record(this.m_historyGameId);
        this.m_historyGameId = null;
    }
    if (this.m_launchController) {
        runeos.input.Haptics.play(this.m_launchController, "launch");
        this.m_launchController = null;
    }
};

/**
 * Checks whether shutdown has begun, including completed shutdowns.
 *
 * @returns {boolean}
 * @protected
 */
runeos.scene.Application.prototype.m_isFinished = function() {
    return this.m_phase === runeos.scene.Application.Phase.STOPPING ||
        this.m_phase === runeos.scene.Application.Phase.STOPPED;
};

/**
 * Checks whether asynchronous work still belongs to the active scene.
 *
 * @returns {boolean} Whether this execution scene is active.
 * @protected
 */
runeos.scene.Application.prototype.m_isActive = function() {
    return !this.m_isFinished() && runeos.instance.scenes.current === this;
};

/**
 * Stops a failed application before restoring the launcher and its shared
 * canvas.
 *
 * @param {Error} error Loading or execution error.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_fail = function(error) {
    if (this.m_isFinished()) return;
    var messages = runeos.system.Config.getGroup("notifications");
    var running = this.m_phase === runeos.scene.Application.Phase.RUNNING && this.m_app !== null;
    this.m_failureMessage = running ? messages.runtimeError : messages.startError;
    runeos.application.ApplicationLog.write(error, this.m_metadata, this.m_source, running ? "runtime" : "startup");
    console.warn("Application execution failed:", error);
    this.exit();
};

/**
 * Releases the stopped bundle and disposes the scene.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_releaseApplication = function() {
    if (this.m_bundleScope) this.m_bundleScope.dispose();
    this.m_bundleScope = null;
    this.m_metadata = null;
    runeos.scene.Scene.prototype.dispose.call(this);
};

/**
 * Clears keyboard and controller progress when focus or execution changes.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_resetExitHolds = function() {
    this.m_exitHold.reset();
    if (this.m_exitIndicator) this.m_exitIndicator.hide();
};

/**
 * Shows only a deliberate hold, using the longest independent input duration.
 * Keyboard and different controllers never add their elapsed times together.
 *
 * @returns {undefined}
 * @private
 */
runeos.scene.Application.prototype.m_updateExitIndicator = function() {
    var elapsed = this.m_exitHold.getElapsed();
    if (this.m_isFinished() || !this.m_exitIndicatorConfig.enabled || elapsed <= 0 ||
        elapsed < this.m_exitIndicatorConfig.delayMs || this.m_config.exitHoldMs <= 0) {
        if (this.m_exitIndicator) this.m_exitIndicator.hide();
        return;
    }
    if (!this.m_exitIndicator) this.m_exitIndicator = new runeos.ui.HoldIndicator({config: this.m_exitIndicatorConfig});
    this.m_exitIndicator.show(elapsed / this.m_config.exitHoldMs);
};

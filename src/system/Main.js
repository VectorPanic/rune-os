//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new Main instance.
 *
 * @param {Object} [options] Optional content provider and runtime configuration.
 *
 * @constructor
 *
 * @class
 * @classdesc
 *
 * Coordinates OS startup, input, active-scene updates and shared-screen
 * rendering.
 */
runeos.system.Main = function(options) {

    //--------------------------------------------------------------------------
    // Default arguments
    //--------------------------------------------------------------------------

    options = options || {};

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * Immutable runtime settings shared through explicit component groups.
     *
     * @type {runeos.system.Config}
     * @private
     */
    this.m_config = options.config instanceof runeos.system.Config ? options.config : new runeos.system.Config(options.config);

    /**
     * Owns the active library and manages synchronized replacements.
     *
     * @type {runeos.sync.LibraryHandoff}
     * @private
     */
    this.m_libraryHandoff = new runeos.sync.LibraryHandoff(
        options.library || new runeos.library.LocalLibrary({
            config: this.m_config.loading,
            rootUrl: options.libraryRootUrl || (window.runeosEnvironment && window.runeosEnvironment.libraryRootUrl) || "../library/local/"
        }), options.syncProvider || null, this.m_config);

    /**
     * Camera rendering the active OS stage.
     *
     * @type {runeos.camera.Camera}
     * @private
     */
    this.m_camera = null;

    /**
     * Shared-canvas cover used while screensaver ownership changes.
     *
     * @type {runeos.ui.ScreenFade}
     * @private
     */
    this.m_screenFade = null;

    /**
     * Optional provider for on-demand highscore synchronization.
     *
     * @type {?Object}
     * @private
     */
    this.m_highscoreProvider = options.highscoreProvider || null;

    /**
     * Input devices used by the OS scenes.
     *
     * @type {runeos.input.Inputs}
     * @private
     */
    this.m_inputs = null;

    /**
     * OS audio, independently suspended while SDK applications run.
     *
     * @type {runeos.media.Sounds}
     * @private
     */
    this.m_sounds = null;

    /**
     * Scene manager switching between OS scenes and application execution.
     *
     * @type {runeos.scene.Scenes}
     * @private
     */
    this.m_scenes = null;

    /**
     * Shared output canvas used by the OS and running applications.
     *
     * @type {runeos.display.Screen}
     * @private
     */
    this.m_screen = null;

    /**
     * Timestamp of the preceding frame; null before the first tick.
     *
     * @type {?number}
     * @private
     */
    this.m_lastTick = null;

    /**
     * Whether OS screen state has been restored since application execution.
     *
     * @type {boolean}
     * @private
     */
    this.m_renderingOS = false;

    //--------------------------------------------------------------------------
    // Constructor call
    //--------------------------------------------------------------------------

    /**
     * Constructs the objects owned by this instance.
     */
    this.m_construct();
};

//------------------------------------------------------------------------------
// Public prototype getter and setter methods
//------------------------------------------------------------------------------

/**
 * Validated immutable runtime configuration.
 *
 * @member {(runeos.system.Config|Object)} config
 * @memberof runeos.system.Main
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.system.Main.prototype, "config", {
    /**
     * @this runeos.system.Main
     * @returns {(runeos.system.Config|Object)}
     * @ignore
     */
    get : function() {
        return this.m_config || runeos.system.Config.DEFAULTS;
    }
});

/**
 * Optional provider for on-demand highscore synchronization.
 *
 * @member {?Object} highscoreProvider
 * @memberof runeos.system.Main
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.system.Main.prototype, "highscoreProvider", {
    /**
     * @this runeos.system.Main
     * @returns {?Object}
     * @ignore
     */
    get : function() { return this.m_highscoreProvider; }
});

/**
 * Active content provider, independent of scenes and presentation.
 *
 * @member {runeos.library.Library} library
 * @memberof runeos.system.Main
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.system.Main.prototype, "library", {
    /**
     * @this runeos.system.Main
     * @returns {runeos.library.Library}
     * @ignore
     */
    get : function() {
        return this.m_libraryHandoff.getLibrary();
    }
});

/**
 * Input devices used by the OS.
 *
 * @member {runeos.input.Inputs} inputs
 * @memberof runeos.system.Main
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.system.Main.prototype, "inputs", {
    /**
     * @this runeos.system.Main
     * @returns {runeos.input.Inputs}
     * @ignore
     */
    get : function() {
        return this.m_inputs;
    }
});

/**
 * OS sound effects and music channels.
 *
 * @member {runeos.media.Sounds} sounds
 * @memberof runeos.system.Main
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.system.Main.prototype, "sounds", {
    /**
     * @this runeos.system.Main
     * @returns {runeos.media.Sounds}
     * @ignore
     */
    get : function() {
        return this.m_sounds;
    }
});

/**
 * Shared screen offered to hosted SDK applications.
 *
 * @member {runeos.display.Screen} screen
 * @memberof runeos.system.Main
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.system.Main.prototype, "screen", {
    /**
     * @this runeos.system.Main
     * @returns {runeos.display.Screen}
     * @ignore
     */
    get : function() {
        return this.m_screen;
    }
});

/**
 * Scene manager used to switch between the selector and application execution.
 *
 * @member {runeos.scene.Scenes} scenes
 * @memberof runeos.system.Main
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.system.Main.prototype, "scenes", {
    /**
     * @this runeos.system.Main
     * @returns {runeos.scene.Scenes}
     * @ignore
     */
    get : function() {
        return this.m_scenes;
    }
});

/**
 * Optional background synchronization controller, or null in local-only mode.
 *
 * @member {runeos.sync.LibrarySync} librarySync
 * @memberof runeos.system.Main
 * @instance
 * @readonly
 */
Object.defineProperty(runeos.system.Main.prototype, "librarySync", {
    /**
     * @this runeos.system.Main
     * @returns {runeos.sync.LibrarySync}
     * @ignore
     */
    get : function() {
        return this.m_libraryHandoff.getSync();
    }
});

/**
 * Shared cover for asynchronous screensaver scene changes.
 *
 * @member {runeos.ui.ScreenFade} screenFade
 * @memberof runeos.system.Main
 * @instance
 */
Object.defineProperty(runeos.system.Main.prototype, "screenFade", {
    /**
     * @this runeos.system.Main
     * @returns {runeos.ui.ScreenFade}
     * @ignore
     */
    get : function() {
        return this.m_screenFade;
    }
});

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Composites the active scene and fade on the shared screen.
 *
 * @returns {undefined}
 */
runeos.system.Main.prototype.render = function() {
    if (this.m_screenFade) this.m_screenFade.restore();
    var scene = this.m_scenes["current"];
    this.m_renderSceneStage(scene);
    if (scene && typeof scene.render === "function") scene.render(this.m_screen["canvas"]);
    if (this.m_screenFade) this.m_screenFade.render(this.m_screen["canvas"]);
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Draws the OS stage and restores the shared screen when OS drawing resumes.
 *
 * @param {?runeos.scene.Scene} scene Current scene, if one is active.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_renderSceneStage = function(scene) {
    var loadingStage = scene && scene.loadingStage;
    if (loadingStage || this.m_ownsSceneOutput(scene)) {
        if (!this.m_renderingOS) {
            this.m_screen.restore();
        }
        this.m_camera.input = loadingStage || scene.stage;
        this.m_camera.render();
        this.m_renderingOS = true;
    } else {
        this.m_renderingOS = false;
    }
};

/**
 * Registers OS startup and exposes this instance through runeos.instance.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_construct = function() {
    runeos.instance = this;
    this.m_waitForDocument();
};

/**
 * Starts immediately when the document is ready or waits for its load event.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_waitForDocument = function() {
    if (document.readyState === "complete") {
        this.m_startRuntime();
        return;
    }
    var main = this;
    window.addEventListener("load", function() { main.m_startRuntime(); }, {once: true});
};

/**
 * Constructs runtime components in dependency order and starts frame timing last.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_startRuntime = function() {
    this.m_constructScreen();
    this.m_constructInputs();
    this.m_constructSounds();
    this.m_constructScenes();
    this.m_constructCamera();
    this.m_constructTime();
};

/**
 * Creates and attaches the shared screen canvas.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_constructScreen = function() {
    if (this.m_screen == null) {
        this.m_screen = new runeos.display.Screen();
        this.m_screen.appendTo(document.body);
        this.m_screenFade = new runeos.ui.ScreenFade(this.m_config.screensaverTransition);
    }
};

/**
 * Creates the scene manager and opens the initial Boot sequence.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_constructScenes = function() {
    if (this.m_scenes == null) {
        this.m_scenes = new runeos.scene.Scenes();
        this.m_scenes.swap(new runeos.scene.Boot({config: this.config.boot}));
    }
};

/**
 * Connects the OS camera to the shared screen.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_constructCamera = function() {
    if (this.m_camera == null) {
        this.m_camera = new runeos.camera.Camera(
            null,
            this.m_screen
        );
    }
};

/**
 * Binds the animation-frame handler and starts the OS loop.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_constructTime = function() {
    this.m_tick = this.m_tick.bind(this);
    window.requestAnimationFrame(this.m_tick);
};

/**
 * Advances scene tweens and input, updates the active scene, then renders.
 *
 * @param {number} timestamp Animation-frame timestamp in milliseconds.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_tick = function(timestamp) {
    var step = this.m_measureFrameStep(timestamp);
    this.m_updateScreenFade(step);
    this.m_updateScene(step);
    this.m_libraryHandoff.update(step, this.m_scenes["current"]);
    this.render();
    window.requestAnimationFrame(this.m_tick);
};

/**
 * Records the frame timestamp and returns time elapsed since the previous frame.
 *
 * @param {number} timestamp Animation-frame timestamp in milliseconds.
 *
 * @returns {number} Non-negative elapsed milliseconds.
 * @private
 */
runeos.system.Main.prototype.m_measureFrameStep = function(timestamp) {
    var now = typeof timestamp === "number" && isFinite(timestamp) ? timestamp : Date.now();
    var step = this.m_lastTick == null ? 0 : Math.max(0, now - this.m_lastTick);
    this.m_lastTick = now;
    return step;
};

/**
 * Restores covered pixels before advancing the shared screen transition.
 *
 * @param {number} step Elapsed time in milliseconds.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_updateScreenFade = function(step) {
    if (!this.m_screenFade) return;
    this.m_screenFade.restore();
    this.m_screenFade.update(step);
};

/**
 * Updates the active scene and transfers host controls if the scene changes.
 *
 * @param {number} step Elapsed time in milliseconds.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_updateScene = function(step) {
    var scene = this.m_scenes["current"];
    if (this.m_ownsSceneOutput(scene) && scene.tweens) {
        scene.tweens.update(step);
    }

    this.m_syncSceneControls();
    if (this.m_sounds) this.m_sounds.update(step);
    this.m_inputs.update();
    this.m_scenes.update(step);

    // Updating the scene can hand control to an application or back to the OS.
    this.m_syncSceneControls();
};

/**
 * Creates the OS input subsystem.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_constructInputs = function() {
    if (!this.m_inputs) {
        this.m_inputs = new runeos.input.Inputs({config: this.config.input});
    }
};

/**
 * Checks whether the scene uses OS drawing, timing and controls.
 *
 * @param {?runeos.scene.Scene} scene Current scene.
 *
 * @returns {boolean}
 * @private
 */
runeos.system.Main.prototype.m_ownsSceneOutput = function(scene) {
    return Boolean(scene && scene.renderToScreen);
};

/**
 * Enables OS input and audio while an OS scene owns the display.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_syncSceneControls = function() {
    var scene = this.m_scenes["current"];
    var enabled = this.m_ownsSceneOutput(scene);
    this.m_inputs["keyboard"].enabled = enabled;
    if (this.m_inputs.gamepads) this.m_inputs.gamepads.enabled = enabled;
    if (this.m_sounds) this.m_sounds.enabled = enabled;
};

/**
 * Creates the audio system without creating a native context until playback.
 *
 * @returns {undefined}
 * @private
 */
runeos.system.Main.prototype.m_constructSounds = function() {
    if (!this.m_sounds) this.m_sounds = new runeos.media.Sounds({
        config: this.config.audio,
        loadingConfig: this.config.loading
    });
};

//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates the runtime's library coordinator.
 *
 * @constructor
 *
 * @param {runeos.library.Library} library Initial content source.
 * @param {?runeos.sync.SyncProvider} provider Optional synchronization provider.
 * @param {runeos.system.Config} config Runtime settings.
 *
 * @class
 * @classdesc
 *
 * Keeps the active library available until a published catalog is ready
 * and the launcher can receive it.
 */
runeos.sync.LibraryHandoff = function(library, provider, config) {

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * @type {runeos.library.Library}
     * @private
     */
    this.m_library = library;

    /**
     * @type {runeos.system.Config}
     * @private
     */
    this.m_config = config;

    /**
     * Optional background synchronization; absent without an injected provider.
     *
     * @type {runeos.sync.LibrarySync}
     * @private
     */
    this.m_librarySync = null;

    /**
     * Committed local catalog waiting for a quiet Launcher frame.
     *
     * @type {Object}
     * @private
     */
    this.m_syncedCatalog = null;

    /**
     * Fully loaded managed provider waiting for a quiet UI handoff.
     *
     * @type {runeos.library.Library}
     * @private
     */
    this.m_syncedLibrary = null;

    /**
     * Optional API/installation adapter supplied at bootstrap.
     *
     * @type {runeos.sync.SyncProvider}
     * @private
     */
    this.m_syncProvider = provider;

    //--------------------------------------------------------------------------
    // Constructor call
    //--------------------------------------------------------------------------

    this.m_constructLibrarySync();
};

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Returns the library currently exposed to scenes.
 *
 * @returns {runeos.library.Library}
 */
runeos.sync.LibraryHandoff.prototype.getLibrary = function() {
    return this.m_library;
};

/**
 * Returns the controller used to report synchronization status.
 *
 * @returns {?runeos.sync.LibrarySync} Controller, if synchronization is configured.
 */
runeos.sync.LibraryHandoff.prototype.getSync = function() {
    return this.m_librarySync;
};

/**
 * Prepares content during play and applies committed content only in a quiet Launcher.
 *
 * @param {number} step Elapsed milliseconds.
 * @param {?runeos.scene.Scene} scene Current scene.
 *
 * @returns {undefined}
 */
runeos.sync.LibraryHandoff.prototype.update = function(step, scene) {
    if (!this.m_librarySync) return;
    var activity = scene instanceof runeos.scene.Launcher ? scene["activity"] : null;
    var focused = activity ? activity.focused : this.m_hasDocumentFocus();
    var allowed = !!activity && focused && scene.syncAllowed;
    var background = focused && (scene instanceof runeos.scene.Application ||
        (scene instanceof runeos.scene.Launcher && !allowed));
    if (background) {
        this.m_librarySync.prepareInBackground(step);
    } else if (allowed) {
        this.m_librarySync.updateInLauncher(step, activity.active);
    } else {
        this.m_librarySync.pause();
    }
    if (scene instanceof runeos.scene.Launcher && allowed && this.m_librarySync.quiet && this.m_syncedCatalog) {
        this.m_applyLibrary(scene);
    }
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Checks whether the host document can drive synchronization when no scene
 * activity tracker is available.
 *
 * @returns {boolean} Whether the document is visible and focused.
 * @private
 */
runeos.sync.LibraryHandoff.prototype.m_hasDocumentFocus = function() {
    return !document.hidden &&
        (typeof document.hasFocus !== "function" || document.hasFocus());
};

/**
 * Connects an optional provider without adding any work to Boot's readiness gate.
 *
 * @returns {undefined}
 * @private
 */
runeos.sync.LibraryHandoff.prototype.m_constructLibrarySync = function() {
    if (!this.m_syncProvider) return;
    this.m_librarySync = new runeos.sync.LibrarySync({
        config: this.m_config.sync,
        provider: this.m_syncProvider,
        onPublished: this.m_reloadPublishedLibrary.bind(this)
    });
};

/**
 * Reloads a committed root as one candidate. Existing content stays usable
 * until games, categories, tags and independent screensavers are all ready.
 *
 * @returns {Promise} Candidate readiness or retryable local reload failure.
 * @private
 */
runeos.sync.LibraryHandoff.prototype.m_reloadPublishedLibrary = function() {
    var root = typeof this.m_syncProvider.getRootUrl === "function" ? this.m_syncProvider.getRootUrl() : null;
    var library = root ? new runeos.library.LocalLibrary({rootUrl: root, config: this.m_config.loading}) : this.getLibrary();
    var handoff = this;
    var savers = typeof library.loadScreensavers === "function" ? library.loadScreensavers(true) : Promise.resolve();
    return Promise.all([library.loadCatalog(true), savers]).then(function(catalogs) {
        handoff.m_stageCatalog(root ? library : null, catalogs[0]);
    }).catch(function(error) {
        if (root) library.dispose();
        throw error;
    });
};

/**
 * Keeps the prepared catalog paired with its replacement library, if any.
 *
 * @param {?runeos.library.Library} library Replacement library, or null when reusing the active one.
 * @param {Object} catalog Prepared catalog.
 *
 * @returns {undefined}
 * @private
 */
runeos.sync.LibraryHandoff.prototype.m_stageCatalog = function(library, catalog) {
    if (this.m_syncedLibrary) this.m_syncedLibrary.dispose();
    this.m_syncedLibrary = library;
    this.m_syncedCatalog = catalog;
};

/**
 * Applies the prepared library and catalog before releasing the previous library.
 * Called only when Launcher is quiet and a complete catalog is ready.
 *
 * @param {runeos.scene.Launcher} scene Launcher receiving the prepared content.
 *
 * @returns {undefined}
 * @private
 */
runeos.sync.LibraryHandoff.prototype.m_applyLibrary = function(scene) {
    var previous = this.m_library;
    if (this.m_syncedLibrary) {
        this.m_library = this.m_syncedLibrary;
        this.m_syncedLibrary = null;
        scene.setLibrary(this.m_library);
    }
    scene.applyCatalog(this.m_syncedCatalog);
    this.m_syncedCatalog = null;
    if (previous !== this.m_library) previous.dispose();
};

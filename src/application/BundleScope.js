//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates the scope for a hosted application bundle.
 *
 * @constructor
 *
 * @param {string} source Bundle URL.
 *
 * @class
 * @classdesc
 *
 * Owns the bundle's resource base, registration and exported aliases.
 */
runeos.application.BundleScope = function(source) {

    //--------------------------------------------------------------------------
    // Private properties
    //--------------------------------------------------------------------------

    /**
     * @type {?runeos.util.ResourceBase}
     * @private
     */
    this.m_resourceBase = null;

    /**
     * @type {?Object}
     * @private
     */
    this.m_namespace = null;

    /**
     * Global aliases introduced by bundle execution.
     *
     * @type {Array.<string>}
     * @private
     */
    this.m_exports = [];

    //--------------------------------------------------------------------------
    // Constructor call
    //--------------------------------------------------------------------------

    this.m_construct(source);
};

//------------------------------------------------------------------------------
// Public prototype methods (API)
//------------------------------------------------------------------------------

/**
 * Executes the bundle and tracks its registration even when execution fails.
 *
 * @param {Function} exec Compiled application bundle.
 *
 * @returns {undefined}
 */
runeos.application.BundleScope.prototype.execute = function(exec) {
    runeos.app = null;
    var previousGlobals = Object.getOwnPropertyNames(window);
    try {
        exec();
    } finally {
        this.m_captureExports(previousGlobals);
    }
};

/**
 * Returns the registration that was captured during execution.
 *
 * @returns {Object}
 * @throws {Error} If the bundle did not provide a bootstrap function.
 */
runeos.application.BundleScope.prototype.getRegistration = function() {
    var registration = this.m_namespace;
    if (!registration || typeof registration.bootstrap !== "function") {
        throw new Error("Application bundle did not register a bootstrap function.");
    }
    return registration;
};

/**
 * Releases resources and removes aliases still owned by this bundle.
 *
 * @returns {undefined}
 */
runeos.application.BundleScope.prototype.dispose = function() {
    if (!this.m_resourceBase) return;

    if (this.m_resourceBase) this.m_resourceBase.dispose();
    this.m_resourceBase = null;
    for (var i = 0; i < this.m_exports.length; i++) {
        var name = this.m_exports[i];
        var descriptor = Object.getOwnPropertyDescriptor(window, name);
        if (descriptor && descriptor.configurable && descriptor.value === this.m_namespace) {
            delete window[name];
        }
    }
    this.m_exports.length = 0;
    if (runeos.app === this.m_namespace) runeos.app = null;
    this.m_namespace = null;
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Installs the resource base before running the bundle.
 *
 * @param {string} source Bundle URL.
 *
 * @returns {undefined}
 * @private
 */
runeos.application.BundleScope.prototype.m_construct = function(source) {
    this.m_resourceBase = new runeos.util.ResourceBase(runeos.util.Paths.directory(source));
};

/**
 * Records newly introduced globals owned by the registered application namespace.
 *
 * @param {Array.<string>} previousGlobals Global names present before bundle execution.
 *
 * @returns {undefined}
 * @private
 */
runeos.application.BundleScope.prototype.m_captureExports = function(previousGlobals) {
    this.m_namespace = runeos.app;
    var globals = Object.getOwnPropertyNames(window);
    for (var i = 0; i < globals.length; i++) {
        var name = globals[i];
        var descriptor = Object.getOwnPropertyDescriptor(window, name);
        if (previousGlobals.indexOf(name) === -1 && descriptor &&
            descriptor.value === this.m_namespace && this.m_namespace !== null) {
            this.m_exports.push(name);
        }
    }
};

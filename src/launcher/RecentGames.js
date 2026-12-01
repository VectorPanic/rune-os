/**
 * @ignore
 */

//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * @constructor
 * @class
 * @classdesc
 *
 * Keeps the most recently played game IDs in launch order, newest first.
 */
runeos.launcher.RecentGames = function() {

    /**
     * Game IDs in most recently played order.
     *
     * @type {Array.<string>}
     * @private
     */
    this.m_ids = [];

    this.m_construct();
};

//------------------------------------------------------------------------------
// Private static properties
//------------------------------------------------------------------------------

/**
 * @const {string}
 * @private
 */
runeos.launcher.RecentGames.STORAGE_KEY = "runeos.recentGames";

/**
 * @const {number}
 * @private
 */
runeos.launcher.RecentGames.LIMIT = 10;

/**
 * @type {?runeos.launcher.RecentGames}
 * @private
 */
runeos.launcher.RecentGames.m_shared = null;

//------------------------------------------------------------------------------
// Public static methods
//------------------------------------------------------------------------------

/**
 * Returns the history shared by the launcher and hosted games.
 *
 * @returns {runeos.launcher.RecentGames}
 */
runeos.launcher.RecentGames.getShared = function() {
    var history = runeos.launcher.RecentGames;
    if (history.m_shared === null) history.m_shared = new history();
    return history.m_shared;
};

//------------------------------------------------------------------------------
// Public prototype methods
//------------------------------------------------------------------------------

/**
 * Returns a copy of the stored game IDs.
 *
 * @returns {Array.<string>}
 */
runeos.launcher.RecentGames.prototype.getIds = function() {
    return this.m_ids.slice();
};

/**
 * Moves a successfully started game to the front of the history.
 *
 * @param {string} id Catalog game ID.
 * @returns {undefined}
 */
runeos.launcher.RecentGames.prototype.record = function(id) {
    var index = this.m_ids.indexOf(id);
    if (index === 0) return;
    if (index !== -1) this.m_ids.splice(index, 1);
    this.m_ids.unshift(id);
    this.m_ids.length = Math.min(this.m_ids.length, runeos.launcher.RecentGames.LIMIT);
    this.m_save();
};

//------------------------------------------------------------------------------
// Private prototype methods
//------------------------------------------------------------------------------

/**
 * Loads valid unique game IDs from local storage.
 *
 * @returns {undefined}
 * @private
 */
runeos.launcher.RecentGames.prototype.m_construct = function() {
    try {
        var ids = JSON.parse(window.localStorage.getItem(runeos.launcher.RecentGames.STORAGE_KEY) || "[]");
        if (!Array.isArray(ids)) return;
        this.m_ids = ids.filter(function(id, index) {
            return typeof id === "string" && id.trim().length > 0 && ids.indexOf(id) === index;
        }).slice(0, runeos.launcher.RecentGames.LIMIT);
    } catch (error) {
        // The current session can still keep its own history.
    }
};

/**
 * Saves the shared history when local storage is available.
 *
 * @returns {undefined}
 * @private
 */
runeos.launcher.RecentGames.prototype.m_save = function() {
    try {
        window.localStorage.setItem(runeos.launcher.RecentGames.STORAGE_KEY, JSON.stringify(this.m_ids));
    } catch (error) {
        // Keep the current session's history if storage cannot be written.
    }
};

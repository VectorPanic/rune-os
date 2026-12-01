//------------------------------------------------------------------------------
// Constructor scope
//------------------------------------------------------------------------------

/**
 * Creates a new GamePresentation instance. This class is a static library.
 *
 * @constructor
 *
 * @class
 * @classdesc
 *
 * Formats catalog game metadata into ready-to-display label strings. Owns no
 * display objects and does not change or retain the game definition.
 */
runeos.launcher.GamePresentation = function() {
    console.warn("This class is not meant to be instantiated; all content is static.");
};

//------------------------------------------------------------------------------
// Public static methods
//------------------------------------------------------------------------------

/**
 * Creates a label snapshot for a game and its category-specific explanation.
 *
 * @param {runeos.catalog.GameRegistry.Definition} game Game metadata.
 * @param {string} [description] Category match explanation.
 *
 * @returns {Object} Title, subtitle, metadata, stage, modes and description.
 */
runeos.launcher.GamePresentation.create = function(game, description) {
    var modes = runeos.launcher.GamePresentation.m_getModeLabels(game.modes);
    var stageLabel = runeos.launcher.GamePresentation.m_getStageLabel(game);
    return {
        title: typeof game.name === "string" ? game.name : "",
        subtitle: typeof game.developer === "string" ? game.developer.trim() : "",
        metadataText: runeos.launcher.GamePresentation.m_getMetadata(game, Boolean(stageLabel)),
        badgeText: stageLabel,
        modeLabels: modes,
        description: runeos.launcher.GamePresentation.m_getDescription(description || "", modes)
    };
};

/**
 * Maps a reported launch issue to its card label and next step.
 *
 * @param {string} code Launch failure code.
 * @param {Object} messages Configured notifications.
 *
 * @returns {?{label: string, message: string}}
 */
runeos.launcher.GamePresentation.getLaunchIssue = function(code, messages) {
    switch (code) {
        case "bundle-unavailable":
            return {label: "Bundle unavailable", message: messages.launchBundleUnavailable};
        case "files-unavailable":
            return {label: "Files unavailable", message: messages.launchFilesUnavailable};
        case "not-installed":
            return {label: "Not installed", message: messages.launchNotInstalled};
        default:
            return null;
    }
};

//------------------------------------------------------------------------------
// Private static methods
//------------------------------------------------------------------------------

/**
 * Formats the development badge for prerelease games.
 *
 * @param {runeos.catalog.GameRegistry.Definition} game Game metadata.
 * @returns {string} Alpha or Beta label, if applicable.
 * @private
 */
runeos.launcher.GamePresentation.m_getStageLabel = function(game) {
    if (game.stage === "alpha") return "Alpha";
    if (game.stage === "beta") return "Beta";
    return "";
};

/**
 * Formats the release year, player count and optional prerelease version.
 *
 * @param {runeos.catalog.GameRegistry.Definition} game Game metadata.
 * @param {boolean} showVersion Whether to display the version number.
 *
 * @returns {string} English metadata line.
 * @private
 */
runeos.launcher.GamePresentation.m_getMetadata = function(game, showVersion) {
    var year = runeos.launcher.GamePresentation.m_isPositiveInteger(game.year) ? String(game.year) : "";
    var players = game.players;
    var count = "";
    if (players && runeos.launcher.GamePresentation.m_isPositiveInteger(players.min) &&
        runeos.launcher.GamePresentation.m_isPositiveInteger(players.max) && players.max >= players.min) {
        count = players.min === players.max ? String(players.min) : players.min + "-" + players.max;
        count += players.max === 1 ? " player" : " players";
    }
    var details = year && count ? year + " (" + count + ")" : year || count;
    return [showVersion && game.version ? "Version " + game.version : "", details].filter(Boolean).join(" · ");
};

/**
 * Formats the multiplayer badges declared by the catalog.
 *
 * @param {Object} [modes] Supported multiplayer modes.
 *
 * @returns {!Array.<string>}
 * @private
 */
runeos.launcher.GamePresentation.m_getModeLabels = function(modes) {
    var labels = [];
    if (!modes) return labels;
    if (modes.coop) labels.push("Co-op");
    if (modes.versus) labels.push("Versus");
    return labels;
};

/**
 * Keeps category context in the text line without repeating a mode badge.
 *
 * @param {string} description Category match explanation.
 * @param {!Array.<string>} modes Mode badge labels.
 *
 * @returns {string}
 * @private
 */
runeos.launcher.GamePresentation.m_getDescription = function(description, modes) {
    if (!modes.length) return description;
    return description.split(" · ").filter(function(part) {
        return !modes.some(function(mode) {
            return part.trim().toLowerCase() === mode.toLowerCase();
        });
    }).join(" · ");
};

/**
 * Tests release-year and player-count values without accepting numeric strings.
 *
 * @param {*} value Candidate numeric value.
 *
 * @returns {boolean} Whether the value is a finite positive integer.
 * @private
 */
runeos.launcher.GamePresentation.m_isPositiveInteger = function(value) {
    return typeof value === "number" && isFinite(value) && value > 0 && Math.floor(value) === value;
};

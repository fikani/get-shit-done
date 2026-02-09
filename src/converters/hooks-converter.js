const { mapToolName } = require('./tool-mapper');
const { updatePaths } = require('./path-resolver');

/**
 * Event name mappings from Claude Code (PascalCase) to Cursor (camelCase)
 */
const EVENT_MAPPINGS = {
  SessionStart: 'sessionStart',
  Stop: 'stop',
  PreToolUse: 'preToolUse',
  PostToolUse: 'postToolUse',
  PostToolUseFailure: 'postToolUseFailure',
  SessionEnd: 'sessionEnd'
};

/**
 * Converts Claude Code hooks to Cursor hooks format
 *
 * Transformations:
 * 1. Adds version: 1 to output
 * 2. Converts event names from PascalCase to camelCase
 * 3. Flattens nested hook structure to flat array
 * 4. Converts .claude/ paths to .cursor/ in commands
 * 5. Maps tool names in matcher fields
 * 6. Collects warnings from tool mapper and unknown events
 *
 * @param {object} claudeHooks - Claude Code hooks object from settings.json
 * @returns {{result: object, warnings: string[]}} - Cursor hooks.json format and warnings
 *
 * Input format:
 * {
 *   hooks: {
 *     EventName: [
 *       {
 *         hooks: [
 *           { type: 'command', command: '...', ... }
 *         ]
 *       }
 *     ]
 *   }
 * }
 *
 * Output format:
 * {
 *   result: {
 *     version: 1,
 *     hooks: {
 *       eventName: [
 *         { command: '...', type: 'command', ... }
 *       ]
 *     }
 *   },
 *   warnings: [...]
 * }
 */
function convertHooks(claudeHooks) {
  // Handle edge cases
  if (!claudeHooks || typeof claudeHooks !== 'object') {
    return {
      result: { version: 1, hooks: {} },
      warnings: []
    };
  }

  const inputHooks = claudeHooks.hooks || {};
  const warnings = [];
  const cursorHooks = {};

  // Process each event
  for (const [eventName, eventEntries] of Object.entries(inputHooks)) {
    // Look up camelCase equivalent
    const cursorEventName = EVENT_MAPPINGS[eventName];

    if (!cursorEventName) {
      // Unknown event - add warning and skip
      warnings.push(`Warning: Unknown event '${eventName}' - skipping`);
      continue;
    }

    // Flatten the nested structure
    // Each event has an array of entries, each entry has a hooks array
    // We need to flatMap all hooks into a single array
    const flattenedHooks = [];

    if (Array.isArray(eventEntries)) {
      for (const entry of eventEntries) {
        const hooksArray = entry.hooks || [];
        for (const hook of hooksArray) {
          // Process the hook
          const processedHook = processHook(hook, warnings);
          flattenedHooks.push(processedHook);
        }
      }
    }

    cursorHooks[cursorEventName] = flattenedHooks;
  }

  return {
    result: {
      version: 1,
      hooks: cursorHooks
    },
    warnings
  };
}

/**
 * Process a single hook
 * - Converts .claude/ paths to .cursor/
 * - Maps tool names in matcher
 * - Preserves all other properties
 *
 * @param {object} hook - Hook object
 * @param {string[]} warnings - Warnings array to append to
 * @returns {object} Processed hook
 */
function processHook(hook, warnings) {
  const processed = { ...hook };

  // Convert paths in command if present
  if (processed.command && typeof processed.command === 'string') {
    processed.command = updatePaths(processed.command, '.claude', '.cursor');
  }

  // Handle matcher tool name conversion
  if (processed.matcher && processed.matcher.tool) {
    const mappingResult = mapToolName(processed.matcher.tool);
    processed.matcher = { ...processed.matcher, tool: mappingResult.name };

    if (mappingResult.warning) {
      warnings.push(mappingResult.warning);
    }
  }

  return processed;
}

module.exports = {
  convertHooks
};

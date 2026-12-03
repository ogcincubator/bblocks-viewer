/**
 * Normalization of register plugin entries (`transformPlugins`, `validatorPlugins`,
 * `buildPlugins`) to the `{ pip: [{spec, url}], url? }` shape.
 *
 * Registers built with bblocks-postprocess before opengeospatial/bblocks-postprocess#113
 * publish `pip` as a string or a list of strings, plus a parallel `urls` list. That list
 * is not aligned by index: postprocess derived one URL per pip spec but skipped local paths
 * (`/`, `./`, `../`), and when the plugin had an explicit `url` it published `[url]` alone.
 */

const PLUGIN_LISTS = ['transformPlugins', 'validatorPlugins', 'buildPlugins'];

function isLocalPath(spec) {
  return !spec || spec.startsWith('/') || spec.startsWith('./') || spec.startsWith('../');
}

function normalizeLegacyPip(plugin) {
  const specs = (Array.isArray(plugin.pip) ? plugin.pip : [plugin.pip]).filter(s => typeof s === 'string');
  const urls = Array.isArray(plugin.urls) ? plugin.urls : [];
  const pip = specs.map(spec => ({spec, url: null}));
  let pluginUrl = plugin.url;

  // Postprocess emitted URLs only for non-local specs, in order: re-pair them the same way
  const remoteEntries = pip.filter(dep => !isLocalPath(dep.spec));
  if (urls.length && urls.length === remoteEntries.length) {
    remoteEntries.forEach((dep, i) => {
      dep.url = urls[i] || null;
    });
  } else if (urls.length === 1 && !pluginUrl) {
    // Counts don't match: this was the plugin's explicit `url`
    pluginUrl = urls[0];
  }

  const result = {...plugin, pip};
  delete result.urls;
  if (pluginUrl) {
    result.url = pluginUrl;
  }
  return result;
}

export function normalizePluginEntry(plugin) {
  if (!plugin || typeof plugin !== 'object') {
    return plugin;
  }
  if (plugin.pip === undefined || plugin.pip === null) {
    if (!('urls' in plugin)) {
      return plugin;
    }
    const result = {...plugin};
    delete result.urls;
    return result;
  }
  const isNewShape = Array.isArray(plugin.pip)
    && plugin.pip.every(dep => dep && typeof dep === 'object');
  if (isNewShape) {
    return plugin;
  }
  return normalizeLegacyPip(plugin);
}

/** Normalizes, in place, every plugin list of a register document. */
export function normalizeRegisterPlugins(register) {
  if (!register) {
    return register;
  }
  for (const key of PLUGIN_LISTS) {
    if (Array.isArray(register[key])) {
      register[key] = register[key].map(normalizePluginEntry);
    }
  }
  return register;
}

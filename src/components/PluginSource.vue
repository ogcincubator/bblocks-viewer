<template>
  <template v-if="plugin.pip?.length">
    pip:
    <template v-for="(dep, i) in plugin.pip" :key="i">
      <template v-if="i > 0">, </template>
      <a v-if="dep.url" :href="dep.url" target="_blank"><code>{{ dep.spec }}</code></a>
      <code v-else>{{ dep.spec }}</code>
    </template>
  </template>
  <template v-if="plugin.url">
    <a :href="plugin.url" target="_blank" class="ml-1" title="Plugin homepage">
      <v-icon icon="mdi-open-in-new" size="x-small"></v-icon>
    </a>
  </template>
</template>

<script>
/**
 * Renders a plugin entry's `pip` dependencies, each one linked to its own `url` when it has one
 * (local paths have none), plus a link to the plugin-level `url` when present. Shared across the
 * Transform/Validator/Build plugin tabs on the Home view and the transform info box, which all
 * receive plugin entries normalized to the `{pip: [{spec, url}], url?}` shape by bblock.service.
 */
export default {
  name: 'PluginSource',
  props: {
    plugin: {
      type: Object,
      required: true,
    },
  },
};
</script>

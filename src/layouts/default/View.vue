<template>
  <v-app-bar
    image="@/assets/lego.jpg"
  >
    <template v-slot:image>
      <v-img
        gradient="to top right, rgba(255,255,255,.8), rgba(255,255,255,.4)"
      ></v-img>
    </template>

    <v-app-bar-nav-icon
      v-if="mobile"
      variant="text"
      @click.stop="navigationDrawer = !navigationDrawer"
    ></v-app-bar-nav-icon>

    <v-app-bar-title class="text-center">{{ pageTitle }}</v-app-bar-title>

    <v-tooltip text="Help: how to use this viewer" location="bottom">
      <template #activator="{ props }">
        <v-btn
          v-bind="props"
          :href="helpUrl"
          target="_blank"
          rel="noopener"
          :icon="mobile ? 'mdi-help-circle-outline' : undefined"
          :prepend-icon="mobile ? undefined : 'mdi-help-circle-outline'"
          :text="mobile ? undefined : 'Help'"
          color="surface"
          variant="flat"
          size="small"
          aria-label="Help: how to use this viewer"
          class="help-link mr-2 text-primary"
        ></v-btn>
      </template>
    </v-tooltip>

  </v-app-bar>
  <v-navigation-drawer
    v-model="navigationDrawerComputed"
  >
    <v-list>
      <div class="fixed-nav-group">
        <v-list-item
          to="/"
          title="About this register"
        >
          <template v-if="localRegister?.gitRepository" #append>
            <v-tooltip text="Click to open this register's Git repository">
              <template #activator="{ props }">
                <v-btn
                  v-bind="props"
                  :href="localRegister.gitRepository"
                  target="_blank"
                  icon
                  size="small"
                  variant="text"
                  @click.stop
                >
                  <github-icon viewBox="0 0 100 100" width="16" height="16" v-if="localRegister.gitHubRepository"/>
                  <git-icon viewBox="0 0 100 100" width="16" height="16" v-else/>
                </v-btn>
              </template>
            </v-tooltip>
          </template>
        </v-list-item>
        <v-list-item
          v-for="(item, idx) of localError ? [] : navigationItems"
          :key="idx"
          :to="item.to"
          :title="item.title"
          exact
        ></v-list-item>
        <v-list-item
          v-if="currentNonFeaturedBBlock"
          :to="{ name: 'BuildingBlock', params: { id: currentNonFeaturedBBlock.itemIdentifier } }"
          density="compact"
          class="current-bblock-item"
        >
          <v-list-item-title style="font-size: 90%">{{ currentNonFeaturedBBlock.name }}</v-list-item-title>
        </v-list-item>
      </div>
      <div v-if="contextNavItems?.length" class="context-nav-group">
        <v-list-subheader title="On this page"></v-list-subheader>
        <v-list-item
          v-for="(item, idx) of contextNavItems"
          :key="idx"
          :to="item.to"
          @click="handleContextNavigationClick(item)"
          density="compact"
        >
          <v-list-item-title style="font-size: 90%">{{ item.title }}</v-list-item-title>
        </v-list-item>
      </div>
      <div v-if="featuredBBlockGroups.length" class="featured-nav-group">
        <div class="featured-nav-heading">Featured building blocks</div>
        <template v-for="group of featuredBBlockGroups" :key="group.label">
          <v-list-subheader v-if="group.label" :title="group.label"></v-list-subheader>
          <v-list-item
            v-for="bblock of group.bblocks"
            :key="bblock.identifier"
            :to="{ name: 'BuildingBlock', params: { id: bblock.itemIdentifier } }"
            density="compact"
          >
            <v-list-item-title style="font-size: 90%">{{ bblock.name }}</v-list-item-title>
          </v-list-item>
        </template>
      </div>
    </v-list>
  </v-navigation-drawer>
  <v-main>
    <v-container v-if="localError">
      <v-card variant="outlined" color="error">
        <v-card-title class="d-flex align-center">
          <v-icon icon="mdi-alert-octagon" class="mr-2"></v-icon>
          Could not load the building blocks register
        </v-card-title>
        <v-card-text class="text-body-1">
          <p>
            The main register for this viewer could not be loaded, so there is nothing to show.
          </p>
          <p class="my-3">
            <a :href="localError.url" target="_blank" rel="noopener">{{ localError.url }}</a>
          </p>
          <p class="font-weight-medium">{{ localError.message }}</p>
        </v-card-text>
        <v-card-actions>
          <v-btn prepend-icon="mdi-reload" @click="reload">Retry</v-btn>
        </v-card-actions>
      </v-card>
    </v-container>
    <router-view v-else v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component"/>
      </transition>
    </router-view>
  </v-main>

  <v-card class="register-loading-progress"  v-if="showRegisterLoadingProgress && !localError">
    <v-card-text class="pa-1">
      <register-loading-progress
          v-bind="registerProgress"
          @hide="this.showRegisterLoadingProgress = false"></register-loading-progress>
    </v-card-text>
  </v-card>

  <v-overlay
      :model-value="loading"
      class="align-center justify-center"
    >
      <v-progress-circular
        color="primary"
        indeterminate
        size="64"
      ></v-progress-circular>
    </v-overlay>

</template>

<script>
import bblockService from "@/services/bblock.service";
import RegisterLoadingProgress from "@/components/RegisterLoadingProgress.vue";
import configService from "@/services/config.service";
import {useNavigationStore} from "@/stores/navigation";
import {mapState} from "pinia";
import GitIcon from '@/assets/git-icon.svg';
import GithubIcon from '@/assets/github-icon.svg';

export default {
  components: {RegisterLoadingProgress, GitIcon, GithubIcon},
  data() {
    return {
      registerProgress: {
        completed: 0,
        total: 0,
        failed: {},
        warnings: {},
      },
      loading: false,
      showRegisterLoadingProgress: false,
      pageTitle: configService.config.title,
      helpUrl: 'https://ogcincubator.github.io/bblocks-docs/use/viewer',
      navigationDrawer: false,
      navigationItems: [
        { title: 'Building Blocks list', to: '/bblock' },
      ],
      featuredBBlocks: null,
      allBBlocks: null,
      localRegister: null,
      localError: null,
    };
  },
  mounted() {
    this.showRegisterLoadingProgress = true;
    this.loading = true;
    bblockService.onRegisterLoad((registers, loaded, failed, warnings) => {
      const total = Object.keys(registers).length;
      const totalFailed = Object.keys(failed).length + Object.keys(warnings || {}).length;
      if (total > 0) {
        this.registerProgress.total = total;
        this.registerProgress.completed = loaded;
        Object.assign(this.registerProgress.failed, failed);
        Object.assign(this.registerProgress.warnings, warnings);

        if (totalFailed === 0 && total <= loaded) {
          setTimeout(() => {
            this.showRegisterLoadingProgress = false;
          }, 2000);
        }
      }
      this.localError = bblockService.localRegisterError;
      this.loading = false;
    });
    bblockService.getBBlocks()
      .then(bblocks => {
        this.featuredBBlocks = Object.values(bblocks).filter(b => b.highlighted)
          .sort((a, b) => a.name.localeCompare(b.name));
      })
      .catch(() => {});
    bblockService.getBBlocks(true).then(bblocks => this.allBBlocks = bblocks);
    bblockService.getRegisters(false)
      .then(localRegister => {
        this.localRegister = localRegister;
      })
      .catch(() => {});
  },
  methods: {
    reload() {
      window.location.reload();
    },
    handleContextNavigationClick(item) {
      this.contextNavHandler && this.contextNavHandler(item);
    },
  },
  computed: {
    mobile() {
      return this.$vuetify.display.mobile;
    },
    // The bblock being viewed, when it isn't featured (featured ones already have their
    // own sidebar link that gets highlighted); shown right below "Building Blocks list".
    currentNonFeaturedBBlock() {
      if (this.$route.name !== 'BuildingBlock') {
        return null;
      }
      const bblock = this.allBBlocks?.[this.$route.params.id];
      return bblock && !bblock.highlighted ? bblock : null;
    },
    // Splits the flat, already name-sorted `featuredBBlocks` list into per-`group`
    // sublists, so the sidebar can showcase e.g. "STAC Extensions" separately from
    // "STAC Core" instead of a single undifferentiated list. Blocks without a `group`
    // fall back to a generic header, kept last so it doesn't interleave with named
    // groups: "Other" when named groups exist alongside it, or no label at all when the
    // register doesn't use `group` (the "Featured building blocks" section heading covers it).
    featuredBBlockGroups() {
      if (!this.featuredBBlocks?.length) {
        return [];
      }
      const hasNamedGroups = this.featuredBBlocks.some(b => b.group);
      // When some blocks declare a group, the leftover ungrouped ones need a label
      // that reads as a catch-all bucket alongside the named groups; when no block
      // declares a group at all, there's nothing to contrast it with, so no label.
      const UNGROUPED_LABEL = hasNamedGroups ? 'Other' : '';
      const groups = new Map();
      for (const bblock of this.featuredBBlocks) {
        const label = bblock.group || UNGROUPED_LABEL;
        if (!groups.has(label)) {
          groups.set(label, []);
        }
        groups.get(label).push(bblock);
      }
      // Named groups are ordered alphabetically for determinism; the ungrouped
      // bucket always sorts last so ungrouped blocks don't interleave with
      // registers that do define named groups.
      return Array.from(groups, ([label, bblocks]) => ({ label, bblocks }))
        .sort((a, b) => {
          if (a.label === UNGROUPED_LABEL) return b.label === UNGROUPED_LABEL ? 0 : 1;
          if (b.label === UNGROUPED_LABEL) return -1;
          return a.label.localeCompare(b.label);
        });
    },
    navigationDrawerComputed: {
      get() {
        return !this.mobile || this.navigationDrawer;
      },
      set(v) {
        this.navigationDrawer = v;
      }
    },
    ...mapState(useNavigationStore, {
      contextNavItems: 'items',
      contextNavHandler: 'handler',
    }),
  },
}
</script>

<style lang="scss">
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.v-card.register-loading-progress {
  position: fixed;
  bottom: 5px;
  right: 5px;
  width: 600px;
  max-width: 70%;
  padding: 0.5em;
}

.fixed-nav-group {
  border-bottom: 2px solid rgba(var(--v-theme-on-surface), 0.2);
}

.context-nav-group {
  margin: 24px 0;
  border-left: 2px solid rgb(var(--v-theme-primary));
  border-bottom: 2px solid rgb(var(--v-theme-primary));
  background-color: rgba(var(--v-theme-primary), 0.06);
}

.featured-nav-group {
  margin: 24px 0;
  border-left: 2px solid #F59E0B;
  border-bottom: 2px solid #F59E0B;
  background-color: rgba(245, 158, 11, 0.08);
}

.featured-nav-heading {
  padding: 10px 16px 2px;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}
</style>

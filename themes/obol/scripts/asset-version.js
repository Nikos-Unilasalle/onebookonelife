/* global hexo */
// Cache-busting: one version string per build, appended to theme CSS/JS URLs.
const version = Date.now().toString(36);
hexo.extend.helper.register('asset_url', function (path) {
  return this.url_for(path) + '?v=' + version;
});

import { defineConfig } from "wxt"

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  // No version in the name, so the README download link always works.
  zip: { artifactTemplate: "popup-ad-blocker.zip" },
  manifest: {
    name: "Popup & Ad Blocker",
    minimum_chrome_version: "119",
    permissions: ["storage", "tabs", "webNavigation", "declarativeNetRequest"],
    host_permissions: ["<all_urls>"],
    declarative_net_request: {
      rule_resources: [{ id: "ads", enabled: true, path: "rules.json" }]
    }
  }
})

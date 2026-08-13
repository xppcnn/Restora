const rootPackage = require('../../package.json')

/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId: 'com.weiliangxu.restora',
  productName: 'Restora',
  extraMetadata: {
    name: 'restora',
    version: rootPackage.version
  },
  directories: {
    buildResources: 'build',
    output: 'release'
  },
  files: [
    '!**/.vscode/*',
    '!src/*',
    '!electron.vite.config.{js,ts,mjs,cjs}',
    '!{.eslintcache,eslint.config.mjs,.prettierignore,.prettierrc.yaml,README.md}',
    '!{.env,.env.*,.npmrc,pnpm-lock.yaml}',
    '!{tsconfig.json,tsconfig.node.json,tsconfig.web.json}'
  ],
  asarUnpack: ['**/*.node'],
  mac: {
    icon: 'build/icon.png',
    target: [{ target: 'dmg', arch: ['arm64'] }],
    category: 'public.app-category.healthcare-fitness',
    minimumSystemVersion: '13.0',
    hardenedRuntime: true,
    entitlementsInherit: 'build/entitlements.mac.plist',
    extendInfo: {
      NSPrefersDisplaySafeAreaCompatibilityMode: false
    },
    notarize: false
  },
  dmg: {
    artifactName: `Restora-${rootPackage.version}-arm64.dmg`
  },
  npmRebuild: false
}

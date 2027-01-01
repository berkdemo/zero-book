// electron-builder settings. Flags come from the environment:
//   ZB_STORE=steam | mas   Steam build (no updater, Steam updates it) or Mac App Store build
//   ZB_UPDATES=1           adds the update address, for signed releases
// Signing uses the Developer ID certificate in the keychain (or CSC_LINK), notarizing APPLE_ID,
// APPLE_APP_SPECIFIC_PASSWORD and APPLE_TEAM_ID. Without them the app is signed ad hoc: it runs, Gatekeeper asks once.
const store = process.env.ZB_STORE;
const signed = Boolean(process.env.CSC_LINK || process.env.CSC_NAME);

module.exports = {
  appId: "com.zerobook.app",
  productName: "Zero Book",
  copyright: "Zero Book",
  directories: { output: "out", buildResources: "build" },
  files: ["main.cjs", "preload.cjs", "store.cjs", "words.cjs", "smoke.cjs", "web/**"],
  asar: true,
  electronLanguages: ["tr", "en"],
  // Without the certificate the address stays out, whatever ZB_UPDATES says: macOS refuses to swap an app that is not signed.
  publish: process.env.ZB_UPDATES && signed && !store ? { provider: "github", owner: "berkdemo", repo: "zero-book" } : null,
  mac: {
    category: "public.app-category.sports-games",
    icon: "build/icon.icns",
    target: store === "mas" ? ["mas"] : store === "steam" ? ["dir"] : process.env.ZB_UPDATES ? ["dmg", "zip"] : ["dmg"],
    identity: signed ? undefined : "-",
    hardenedRuntime: signed,
    gatekeeperAssess: false,
    entitlements: "build/entitlements.mac.plist",
    entitlementsInherit: "build/entitlements.mac.plist",
    notarize: Boolean(process.env.APPLE_ID || process.env.APPLE_API_KEY),
    minimumSystemVersion: "13.0",
    extendInfo: {
      CFBundleDisplayName: "Zero Book",
      NSHighResolutionCapable: true,
      // Lets macOS use Game Mode: the game gets the processor and the display first.
      LSSupportsGameMode: true,
      GCSupportsControllerUserInteraction: true,
    },
  },
  dmg: {
    title: "Zero Book",
    contents: [
      { x: 150, y: 190 },
      { x: 390, y: 190, type: "link", path: "/Applications" },
    ],
    window: { width: 540, height: 400 },
  },
  linux: { target: ["dir"] },
};

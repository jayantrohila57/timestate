# Local Font Kit

The browser applications use the shared `@timestate/feature-font-kit/globals.css`. Import it next to the UI global CSS in each Vite entry stylesheet. The feature owns font faces and reusable sans/heading font tokens; the UI package consumes those tokens with system defaults, preserving the repository's feature-to-package dependency direction. The monospace token is unchanged.

## Fonts and coverage

| Family                        | Coverage                                       | Variable axes                     | License |
| ----------------------------- | ---------------------------------------------- | --------------------------------- | ------- |
| Instrument Sans Variable      | Latin, Latin-ext, extra symbols and diacritics | Weight 400–700, normal and italic | OFL 1.1 |
| Noto Sans Devanagari Variable | Devanagari (Hindi)                             | Weight 100–900                    | OFL 1.1 |
| Noto Sans Arabic Variable     | Arabic-derived scripts (Urdu)                  | Weight 100–900                    | OFL 1.1 |

The face declarations preserve the upstream Unicode ranges; script fallback downloads only when needed. All WOFF2 assets are bundled from local files with `font-display: swap`, not remote fonts or Next Font. System fonts remain the final fallback. The licensed assets are from the version-pinned Fontsource variable npm packages, with provenance and checksums in the feature package. No font API or CDN request is needed at runtime.

## Verification

Run the Font Kit package build to check each vendored asset against its recorded SHA-256. Build all three SPA apps to verify the WOFF2 files are emitted. In the browser, Inspect computed sans/heading fonts and verify the appropriate Latin, Hindi, or Urdu font faces have loaded.

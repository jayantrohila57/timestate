# Finance catalog

The authenticated finance catalog is a curated, read-only database hierarchy, distinct from private owner financial records and uploaded documents. The additive seed mirrors the six existing domains and 23 category routes, with localized labels/descriptions, approved icon and renderer keys, stable IDs/slugs and enabled/order fields. Legacy URLs remain valid; `/finance/$domain/$category` handles new catalog entries without new route files.

The client Finance Page Registry resolves only approved renderer keys. Unsupported holdings and transactions are not invented; existing category pages show honest empty states until their owner-scoped data modules are implemented. Arbitrary database content can never import a component or execute code.

The catalog endpoint is authenticated; it returns no private holdings. A disabled or missing entry is not presented as an available page. No catalog editing or AI classification changes are part of this migration.

# Field Kit partial workspace install

Source: Feature Kit local generated workspace registry, only the requested core, text and password entries. Registry JSON SHA-256:

- field-kit-core-workspace: `d12ce6cfb3eac9846241590594e2ad423318ebfe012ec2933d03cf4a8876f255`
- field-text-workspace: `3d528d1fdee9b1b4c71ebc9c0e8a1f0a157b75e854762d14ad53e548330566e9`
- field-password-workspace: `29713d7ddd674d0094c1e2a0f5c233223350c37b34424ee43f7c80576d1c07cc`

The original workspace layout (core bridge, fields and plugin contract) is retained. Local adaptation: NodeNext relative imports; COSS shared UI package imports; compact Field/Input styling and layout-only FieldGroup, FieldContent and FieldTitle adapters. FieldShell passes actual validation state to the Base UI Field. TextField retains the input ref contract and adds optional trailing adornment with reserved input padding. PasswordField uses a localized, accessible inline Eye/EyeOff ghost button rather than a separate text row, preserving hidden/locked/reset behavior. No other plugins or catalog installed.

Browser imports: `@timestate/feature-field-kit`, or explicit `/core`, `/text`, `/password`.

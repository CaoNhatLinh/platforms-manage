# Social Module Feature Architecture

This folder defines the target feature-first architecture for the legacy React 16.x social module.

## Goals

- Keep legacy import paths stable while gradually migrating to feature-based folders.
- Avoid hardcoded URLs by centralizing endpoint contracts in `constants/api/*`.
- Avoid service-level duplication by sharing query and error-handling helpers.
- Keep UI and business logic discoverable by feature.

## Target Structure

```text
src/modules/social/
  features/
    approval/
      components/
      services/
      utils/
      index.js
    accounts/
      components/
      services/
      utils/
      index.js
    insights/
      components/
      services/
      utils/
      index.js
  constants/
    api/
      *.js
      index.js
  services/
    _shared/
      serviceUtils.js
  utils/
    urlUtils.js
```

## Migration Rule

1. New code is placed in feature folders first.
2. Component imports use feature barrels only (no deep path imports from `pages/*`).
3. Build query strings through `withQuery` and `toQueryString`.
4. Service error logging uses `createServiceErrorHandler`.

## Component Pattern

Use this structure for any feature that has many components:

```text
feature/
  components/
    feature-root/
    panels/
    toolbar/
    modals/
    preview/
    items/
    utils/
    index.js
  services/
  constants/
  context/
  hoc/
  index.js
```

Notes:

- `feature-root` contains screen-level composition components.
- `panels`, `toolbar`, `modals`, `preview`, and `items` hold focused UI groups.
- `utils` stores feature-local helpers and adapters.
- Export from `components/index.js` and re-export in `feature/index.js`.

## Current Status

- Endpoint modules are split by domain in `constants/api/*`.
- Shared service and URL helpers are available for incremental adoption.

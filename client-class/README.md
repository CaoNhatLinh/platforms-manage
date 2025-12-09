# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

```
client-class
├─ .env.example
├─ eslint.config.js
├─ index.html
├─ package-lock.json
├─ package.json
├─ public
│  └─ vite.svg
├─ README.md
├─ src
│  ├─ App.jsx
│  ├─ assets
│  │  └─ react.svg
│  ├─ components
│  │  ├─ layout
│  │  │  ├─ MainLayout.jsx
│  │  │  └─ Sidebar.jsx
│  │  ├─ PostsQueueNotification.jsx
│  │  └─ ProtectedRoute.jsx
│  ├─ constants
│  │  └─ config.js
│  ├─ features
│  │  ├─ accounts
│  │  │  ├─ components
│  │  │  │  ├─ AccountTable.jsx
│  │  │  │  ├─ ConnectAccountButton.jsx
│  │  │  │  └─ PostCard.jsx
│  │  │  └─ services
│  │  │     └─ accountService.js
│  │  ├─ auth
│  │  │  └─ services
│  │  │     └─ authService.js
│  │  ├─ create-post
│  │  │  ├─ components
│  │  │  │  ├─ Composer.jsx
│  │  │  │  ├─ post
│  │  │  │  │  ├─ AccountSelector.jsx
│  │  │  │  │  ├─ ComposerFooter.jsx
│  │  │  │  │  ├─ ComposerHeader.jsx
│  │  │  │  │  ├─ MediaUploader.jsx
│  │  │  │  │  └─ PostEditor.jsx
│  │  │  │  ├─ Preview.jsx
│  │  │  │  └─ reel
│  │  │  │     ├─ ReelEditStep.jsx
│  │  │  │     ├─ ReelPublishSettings.jsx
│  │  │  │     ├─ ReelStepper.jsx
│  │  │  │     └─ SoundSyncPanel.jsx
│  │  │  ├─ constants
│  │  │  │  └─ index.js
│  │  │  ├─ MIGRATION.md
│  │  │  ├─ README.md
│  │  │  ├─ services
│  │  │  │  └─ cloudinaryService.js
│  │  │  └─ utils
│  │  │     ├─ index.js
│  │  │     ├─ mediaHelpers.js
│  │  │     ├─ payloadBuilder.js
│  │  │     ├─ postStateManager.js
│  │  │     └─ postValidation.js
│  │  └─ planner
│  │     ├─ components
│  │     │  ├─ CalendarGrid.jsx
│  │     │  ├─ CalendarPostCard.jsx
│  │     │  └─ PostDetailModal.jsx
│  │     └─ services
│  │        └─ postsService.js
│  ├─ firebase.js
│  ├─ index.css
│  ├─ main.jsx
│  ├─ pages
│  │  ├─ Accounts.jsx
│  │  ├─ Calendar.jsx
│  │  ├─ GoogleCallback.jsx
│  │  ├─ Login.jsx
│  │  └─ Posts.jsx
│  ├─ services
│  │  └─ postsQueueManager.js
│  └─ utils
│     ├─ facebookSDK.js
│     ├─ googleOAuth.js
│     ├─ helpers.js
│     └─ hocs.jsx
└─ vite.config.js

```
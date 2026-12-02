# Technical Documentation

## Overview
- React + Vite single-page application.
- Uses Redux Toolkit for state management.
- `redux-persist` keeps `theme`, `auth`, and `language` across reloads.
- Supports authenticated user area and unauthenticated auth pages.

## Project Structure
- `index.html` — app shell for Vite.
- `package.json` — scripts, dependencies, dev dependencies.
- `public/` — static assets and service worker files.
- `server/` — backend helper scripts, including `download-proxy.js`.
- `src/` — main frontend source.
  - `src/app/` — Redux store and feature slices.
  - `src/router/` — route wrapper and route definitions.
  - `src/navigation/` — public auth navigation.
  - `src/components/` — reusable UI components.
  - `src/services/` — API and integration service modules.
  - `src/configs/` — client config, Firebase, Cloudinary.
  - `src/utils/` — utilities, translations, helpers.
  - `src/views/` — page views for each module and feature.

## Main Modules
The application is built around a set of major content modules. Each module typically has:
- a feature slice in `src/app/features/<module>/`
- a view in `src/views/<ModuleName>/`
- an optional service in `src/services/<module>/`
- route entry in `src/router/routes/index.jsx`

Main modules include:
- `Video Mania`
- `Pic Tours`
- `Mondo Market`
- `Cinematic`
- `Fan Star Zone`
- `Kid Vids`
- `TvProgMax`
- `Learning and Hobbies`
- `Sports and Sports`
- `On News`
- `Qafi`
- `Ebic`
- `Open Letters`
- `Mass App`
- `Live Stream`
- `Chat`
- `Profile`

These are the primary content areas users navigate between in the authenticated application.

## Key Files
- `package.json` — npm scripts and package versions.
- `src/main.jsx` — app bootstrap, router, Redux provider, toast container.
- `src/App.jsx` — global app shell, auth/token check, user profile load, push notifications, payment handling.
- `src/app/store.jsx` — Redux store with persistence.
- `src/app/rootReducer.jsx` — all feature reducers combined.
- `src/router/Router.jsx` — authenticated route rendering.
- `src/router/routes/index.jsx` — application route map.
- `src/navigation/auth/index.jsx` — unauthenticated auth routes.

## App Initialization Flow
1. `src/main.jsx`
   - imports `App` and global CSS.
   - wraps app in `BrowserRouter`, Redux `Provider`, and `PersistGate`.
   - mounts React app to `#root`.
2. `src/App.jsx`
   - reads `auth.token` and `theme` from Redux.
   - if token exists:
     - validates JWT expiry and triggers logout if expired.
     - fetches user profile via Redux action.
     - initializes Firebase live push registration and foreground listener.
     - handles Stripe redirect parameters for payment success/cancel.
     - renders layout: `Sidebar`, `Navbar`, and `Router`.
   - if no token:
     - renders `AuthNavigator`.
   - displays `ProfileSettingsModal` when premium modal state is active.

## UI Layout Flow
- Authenticated layout includes:
  - `Sidebar` for module navigation.
  - `Navbar` for top actions and user menu.
  - `Router` content area for pages and module views.
- Unauthenticated layout uses `AuthNavigator`.
- `Toaster` is globally available for toast notifications.
- `react-quill` CSS is loaded once at app bootstrap.

## Routing
- Authenticated routes include:
  - `/` — Home
  - `/profile/:userId?` — Profile
  - `/chat/:userId?` — Chat
  - `/live-stream/:channelName?` — Live Stream
  - `/streams` — Stream list
  - module pages: `/video-mania`, `/mass-app`, `/pic-tours`, `/mondo-market`, `/cinematic`, `/fan-star-zone`, `/kid-vids`, `/tv-progmax`, `/learning-and-hobbies`, `/sports-&-sports`, `/on-news`, `/qafi`, `/ebic`, `/open-letters`
  - generic post detail: `/post/:module/:id`
  - static pages: `/privacy-policy`, `/terms-and-conditions`, `/contact`, `/ads`
- Unauthenticated auth routes:
  - `/` — Login
  - `/sign-up` — Register
  - `/forgot-password` — Forgot password
  - `/verify-email` — Email verification
  - `/reset-password` — Reset password
  - catch-all route redirects unauthenticated users to login with `returnUrl`.

### Route Hierarchy
```
/                      # Authenticated Home
├─ /profile/:userId?    # Profile
├─ /chat/:userId?       # Chat
├─ /live-stream/:channelName?  # Live Stream
├─ /streams             # Stream list
├─ /video-mania         # Video Mania module
├─ /mass-app            # Mass App module
├─ /pic-tours           # Pic Tours module
├─ /mondo-market        # Mondo Market module
├─ /cinematic           # Cinematic module
├─ /fan-star-zone       # Fan Star Zone module
├─ /kid-vids            # Kid Vids module
├─ /tv-progmax          # TV ProgMax module
├─ /learning-and-hobbies  # Learning and Hobbies module
├─ /sports-&-sports     # Sports and Sports module
├─ /on-news             # On News module
├─ /qafi                # Qafi module
├─ /ebic                # Ebic module
├─ /open-letters        # Open Letters module
├─ /post/:module/:id    # Generic post detail
├─ /privacy-policy      # Privacy Policy
├─ /terms-and-conditions  # Terms and Conditions
├─ /contact             # Contact Us
└─ /ads                # Ads

Auth routes:
/
├─ /sign-up
├─ /forgot-password
├─ /verify-email
└─ /reset-password
```

## Authentication Flow
- `src/App.jsx` relies on token stored in Redux auth slice.
- JWT is decoded for expiry and user ID.
- Authenticated sessions show the main app and protected routes.
- Missing token loads `AuthNavigator`.
- Unauthenticated access to any unknown path redirects to login with return path.

## State Management
- `src/app/store.jsx`
  - sets up Redux store with `configureStore`.
  - uses `persistReducer` from `redux-persist`.
  - disables serializable middleware checks to allow non-serializable values.
- `src/app/rootReducer.jsx` combines feature slices:
  - `theme`, `auth`, `user`
  - module slices: `videomania`, `pictours`, `mondomarket`, `cinematic`, `fanstarzone`, `kidvids`, `tvProgmax`, `learningandhobbies`, `sportsandsports`, `onnews`, `qafi`, `ebic`, `openletter`
  - support slices: `profile`, `banner`, `payments`, `notification`, `follower`, `massapp`

## API and Service Flow
- `src/services/` contains API modules for each feature and integration.
- `axios` is used for backend requests.
- `src/configs/client.js` configures the API client base and environment values.
- `App.jsx` dispatches user profile loading, payment verification, and push notification registration.
- Push notification callbacks open live stream or module post routes on notification click.

## Integrations
- Firebase live push notifications for foreground and background alerts.
- Stripe checkout flow via query params handled in `App.jsx`.
- Cloudinary config for media upload support.
- Agora RTC for live streaming audio/video.
- `react-quill` for rich text editor styling.
- `react-hot-toast` for toast notifications.
- Socket.IO for live chat, notification badges, and real-time updates.

## Features
- Authentication: login, register, forgot password, verify email, reset password.
- User profile management and premium state saved in the `user` slice.
- Notifications: global push notification registration, foreground handling and route deep links.
- Banners: module-specific banners fetched from `banner/getByModule`, shown to non-premium users through `ModuleBanner`.
- Chat: private messaging with socket events, room join/leave, message history, unread counters, attachments, and search.
- Live Streaming: Agora live sessions with host/audience roles, stream join/leave, live presence, participant list, and chat overlay.
- Socket service: one shared socket connection with authentication, event registration, disconnect handling, and queued emits.
- Payments: Stripe session verification and premium plan persistence.
- Content modules: Video Mania, Pic Tours, Mondo Market, Cinematic, Fan Star Zone, Kid Vids, TvProgMax, Learning and Hobbies, Sports and Sports, On News, Qafi, Ebic, Open Letters, Mass App.
- Post pages: generic post detail route `/post/:module/:id` for content from many modules.

## Feature Flow Details
### Banner Flow
- `ModuleBanner` loads automatically on module views when the user is not premium.
- It dispatches `getBannersByModule` with module name and optional category ID.
- Banners are stored by key in `banner.bannersByModule` and displayed as a single image.

### Socket & Chat Flow
- `socketService.connect(user.id)` is used in `Navbar`, `Chat`, `LiveStream`, and selected feature services.
- Socket events include authentication, room join, message receive, read receipts, and live stream events.
- Chat pages subscribe to socket events and call backend APIs for list fetch, message history, and mark-read actions.
- Navbar uses socket updates to refresh unread chat count.

### Live Stream Flow
- `LiveStream` page initializes Agora client and joins with `host` or `audience` role.
- It fetches an Agora token from the API and calls `joinLivePresence`.
- Hosts publish microphone/camera tracks; audience receives remote tracks.
- Live chat messages are delivered with socket events scoped to the stream channel.
- Live stream errors and host removal are handled with toast feedback.

### Payment & Premium Flow
- Payment redirects return to the app with `success`, `session_id`, and optional `return_path`.
- `App.jsx` verifies the session with `verifyPayment` and updates premium state.
- Premium flags are stored in localStorage and used to hide banners or unlock content.

## Running
- `npm start` — start Vite dev server.
- `npm run build` — create production build.
- `npm run preview` — preview production build.
- `npm run lint` — run ESLint on JS/JSX.
- `npm run download-proxy` — run `server/download-proxy.js` helper.

## Notes
- Uses Tailwind CSS and custom dark mode classes.
- Views are grouped under `src/views/` by feature.
- Feature state is kept in `src/app/features/`.
- Shared UI components are in `src/components/` and `src/layouts/`.
- Utility helpers and translations are in `src/utils/`.

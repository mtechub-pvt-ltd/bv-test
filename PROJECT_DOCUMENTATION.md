# Wotcha Gotcha — Complete Project Documentation

> **Project name:** wotcha-gotcha-app
> **Type:** Customer-facing React SPA (Vite + Redux Toolkit + TailwindCSS)
> **Runtime:** Browser (Vite dev server / built static bundle)
> **Backend:** Node.js Express API (separate), Agora (live streaming), Firebase (web push), Stripe (payments)
> **Auth:** JWT (stored in Redux + redux-persist)

---

## Table of Contents

1. [Tech Stack & Key Libraries](#tech-stack--key-libraries)
2. [Authentication Module](#1-authentication-module)
3. [Home / Dashboard Module](#2-home--dashboard-module)
4. [Profile Module](#3-profile-module)
5. [Live Streaming Module](#4-live-streaming-module)
6. [Stream List Module](#5-stream-list-module)
7. [Chat Module](#6-chat-module)
8. [Ads / Banner Module](#7-ads--banner-module)
9. [Contact Us Module](#8-contact-us-module)
10. [Static Content Modules](#9-static-content-modules)
11. [VideoMania Module](#10-videomania-module)
12. [PicTours Module](#11-pictours-module)
13. [MondoMarket Module](#12-mondomarket-module)
14. [Cinematic Module](#13-cinematic-module)
15. [FanStarZone Module](#14-fanstarzone-module)
16. [KidVids Module](#15-kidvids-module)
17. [TvProgMax Module](#16-tvprogmax-module)
18. [LearningAndHobbies Module](#17-learningandhobbies-module)
19. [SportsAndSports Module](#18-sportsandsports-module)
20. [OnNews Module](#19-onnews-module)
21. [Qafi Module](#20-qafi-module)
22. [Ebic (GEBC) Module](#21-ebic-gebc-module)
23. [OpenLetters Module](#22-openletters-module)
24. [MassApp Module](#23-massapp-module)
25. [Generic Post Detail Page](#24-generic-post-detail-page)
26. [Notifications (Cross-cutting)](#25-notifications-cross-cutting)
27. [Followers (Cross-cutting)](#26-followers-cross-cutting)
28. [Payments (Cross-cutting)](#27-payments-cross-cutting)
29. [Media Upload Pipeline](#28-media-upload-pipeline)
30. [Localization](#29-localization)

---

## Tech Stack & Key Libraries

- **Redux Toolkit** + **react-redux** + **redux-persist**
- **Formik** + **Yup** for forms/validation
- **Axios** HTTP client
- **Socket.io-client** for real-time chat + live presence
- **agora-rtc-sdk-ng** for WebRTC live streaming
- **Firebase** (Cloud Messaging) for web push
- **Cloudinary** + a new Storj-backed `/api/upload-plain` pipeline (via `src/utils/permanentMedia.js`) for permanent media uploads
- **Stripe** (server) — front-end only calls `/payments/create-checkout-session` and `/payments/verify-checkout-session`
- **react-easy-crop** for image cropping, **react-signature-canvas** for letter signatures, **react-quill** + **@tiptap/react** for rich text
- **swiper** for carousel, **recharts** for any chart UI, **react-data-table-component** for the admin-style data table
- **react-hot-toast** + a custom Toast component
- **TailwindCSS** + a small set of utility CSS classes (`App.css`)

---

## 1. Authentication Module

**Route paths:** `/` (login), `/sign-up`, `/forgot-password`, `/verify-email`, `/reset-password`
**View files:** `src/views/Auth/Login`, `src/views/Auth/Register`, `src/views/Auth/ForgotPassword`, `src/views/Auth/VerifyEmail`, `src/views/Auth/ResetPassword`
**Redux slice:** `src/app/features/auth/index.js`

### Features

- **Email + password login** with "show/hide password" toggle and a per-language friendly interface. On success, navigate to `returnUrl` (deep-link preserved) or `/`.
- **Email-not-verified guard:** If the backend returns `requiresEmailVerification`, an inline yellow banner is shown with a "Verify Email Now" button that triggers a resend-OTP flow and navigates to `/verify-email`.
- **Registration:** Username, email, password (with strength rules: 8–20 chars, letters + numbers + special char), confirm password, city, country (via `CountrySelect` + `country-state-city`), state/province, profession, address, and an optional profile image (uploaded through the permanent media pipeline).
- **Forgot password:** Email-only request → backend dispatches an OTP email → redirects to `/verify-email` carrying the email in `location.state`.
- **Verify Email / OTP:** Single 4-box OTP input with auto-advance focus. A 60-second resend cooldown counts down; once 0, the user can resend (uses `resendEmailVerificationOtp` for registrations, `forgotPassword` for password recovery).
- **Reset Password:** New + confirm password (same strength rules). On success, redirect to login.
- **Logout** clears the token from Redux (persisted state is purged).

### User Flow

```
Open app (no token) → Login → [ success → /  |  unverified email → banner → verify → / ]
                          ↓ (or)
                     Sign Up → email verification → Login → /
                          ↓ (or)
                     Forgot Password → email → OTP → Reset Password → Login
```

### Tech Used
React, react-redux, Formik, Yup, axios, react-router, react-icons, react-hot-toast, the language picker, and the country/city helpers (`country-state-city`).

### APIs Used
- `/user/register`
- `/user/login`
- `/user/forgetPassword`
- `/user/verifyOtp`
- `/user/reset_password`
- `/user/verifyEmailOtp` (registration email verification)
- `/user/resendEmailVerificationOtp`

---

## 2. Home / Dashboard Module

**Route path:** `/`
**View file:** `src/views/Home.jsx`

### Features

- Personalized landing page with one carousel/section per content module.
- On mount, dispatches a `getXxxCategories` thunk for every module in parallel (VideoMania, PicTours, MondoMarket, Cinematic, FanStarZone, TvProgMax, KidVids, LearningAndHobbies, SportsAndSports, OnNews, Qafi, OpenLetters, Ebic).
- Renders each module's section with a custom SVG icon, title, "Add" button (when supported), and module-specific card grid.
- When a user is not premium, a `ModuleBanner` slot is shown above VideoMania so non-premium users see monetization banners.
- Uses `useTranslation` for multilingual titles. The accent color throughout is fixed to yellow mustard.

### User Flow
A logged-in user lands on `/`. They scroll through 12+ module sections; clicking a card opens that item's post detail page. Clicking the per-section "Add" button opens that module's create modal.

### Tech Used
React (lazy hooks for memoization), react-redux, react-router (navigate), the translation hook, custom SectionHeading UI.

### APIs Used
- `/videoCategory/getAllVideoCategories`
- `/picCategory/getAllPicCategories`
- `/itemCategory/getAllItemCategories`
- `/cinematics/category/getAll`
- `/fanStar/category/getAll`
- `/tvProgmax/category/getAll`
- `/kidVids/category/getAll`
- `/learningHobbies/category/getAll`
- `/sports/category/getAll`
- `/news/category/getAll`
- `/qafi/category/getAll`
- `/discCategory/getAllDiscCategories`
- `/gebc/category/getAll`
- `/banner/getByModule` (banner slot above sections when not premium)

---

## 3. Profile Module

**Route path:** `/profile/:userId?` (self-profile if no `userId`)
**View file:** `src/views/Profile/index.jsx`

### Features

- **Self vs Other-user profile:** When `userId` matches the decoded JWT, the page is "self"; otherwise, it is a public profile.
- **Header card:** Avatar, name, profession, location, bio, follow/unfollow button (other users only), share, edit (self only), settings (premium plan), three-dot overflow menu (block, report, go-live).
- **Stats grid:** 12 count cards showing how many items the user has posted per module (VideoMania, PicTours, OnNews, OpenLetters, Qafi, GEBC, Sports, Cinematic, FanStar, KidVids, TvProgMax, Learning & Hobbies, MondoMarket). Pulled from a single optimized `profile-summary` endpoint.
- **Followers / Following:** Modal listing users; toggle to follow/unfollow.
- **Profile likes:** A heart on the avatar opens a modal of users who liked this profile.
- **Saved items:** Dropdown to view saved items per module (Mondomarket bookmarks, plus a generic "Saved" list).
- **Go live:** From own profile, opens a "Go Live" modal to set a stream topic and start a live broadcast.
- **Edit profile modal:** Username, profession, address, city, country, profile image (cropped via `react-easy-crop`), plus a separate country code picker.
- **Settings modal:** Premium subscription entry point, change password, etc.
- **Tabbed content area:** Tabs for each module the user has posted to, showing that module's content cards.
- **Change password** sub-flow.
- **Report user** modal.

### User Flow
1. User opens their own profile → sees stats and tabs. They edit profile, change password, or manage premium.
2. User opens another user's profile → can follow/unfollow, view their posts, like, comment, share, report.
3. Live: own profile offers "Go Live" → opens `/live-stream/<userId>?role=host` to start broadcasting.

### Tech Used
React, react-redux, react-router, react-icons, react-easy-crop, react-data-table-component (settings table), JWT decode, the translation hook, the FollowersModal / EditProfileModal / ProfileSettingsModal / ProfileLikesModal / ReportUserModal.

### APIs Used
- `/user/getUser/:userId`
- `/user/profile-summary/:userId`
- `/user/updateUserProfile`
- `/user/getProfileLikesCount/:userId`
- `/user/getProfileLikes/:userId`
- `/user/changePassword`
- `/follower/toggle`
- `/follower/followers/:userId`
- `/save/toggle`
- `/save`
- `/reported_user/report`
- `/payments/create-checkout-session` (premium)
- `/payments/verify-checkout-session`
- All module "by user" listing endpoints used in the tabs (one per content module).

---

## 4. Live Streaming Module

**Route path:** `/live-stream/:channelName?` with `?role=host` or `?role=audience`
**View file:** `src/views/LiveStream/index.jsx`
**Services:** `src/services/liveStream/agora.js`, `src/services/liveStream/streamTopics.js`

### Features

- **Two roles:** `host` (publisher) and `audience` (subscriber).
- **Host flow:** Camera + mic toggle, end-stream button, "Go Live" trigger that calls `notifyLiveStarted` to push a notification to the host's followers, and tracks presence via `joinLivePresence`.
- **Audience flow:** Watch the live broadcast, see viewer count, chat via the live chat overlay, see participant list, mute audience output.
- **WebRTC:** Uses `agora-rtc-sdk-ng` in `live` mode, `vp8` codec. Remote audio/video tracks are subscribed on `user-published`. Host can remove a participant (sends socket event); removed participants see a "removed by host" screen and exit.
- **Live chat:** Socket-based chat overlay; messages persist in the chat module.
- **Presence:** Periodic calls to `getLivePresence` to read `participantsCount` for the channel; host can end the stream which calls `leaveLivePresence`.
- **Token management:** Calls `/agora/token` to obtain an RTC token. Front-end validates `VITE_AGORA_APP_ID`; missing values trigger a non-blocking toast and bail-out.
- **Auth guard:** Unauthenticated audience users get redirected to login with a `returnUrl` to come back after login.

### User Flow
- Host: Profile → "Go Live" → modal asks for topic → navigates to `/live-stream/<hostId>?role=host` → joins as broadcaster, sends notify-live, can toggle mic/cam/end.
- Audience: Receives push notification → taps → opens `/live-stream/<channelName>?role=audience` → joins as subscriber, can chat / leave.

### Tech Used
Agora SDK, Socket.IO client, react-icons, the translation hook, custom toast, the live-stream share modal.

### APIs Used
- `/agora/token`
- `/agora/notify-live`
- `/agora/presence/join`
- `/agora/presence/leave`
- `/agora/presence/:channelName`
- `/agora/push/register`
- WebSocket: `room_joined`, `send_message`, `receive_message`, `kick_user`, `user_kicked`

---

## 5. Stream List Module

**Route path:** `/streams`
**View file:** `src/views/StreamList/index.jsx`

### Features

- Lists **live streams** from all hosts.
- Pulls stream topics from local storage (for unauthenticated fallback) or from the server notification feed (`/notification/getAllNotificationsByUser/<userId>` filtered for `moduletype === "live_stream"`).
- For each stream, fetches live presence via `/agora/presence/:channelName` to compute viewer count and live status.
- Each card has host avatar/name, topic, live viewer count, and a share button (`LiveStreamShareModal`).
- Clicking a card navigates to `/live-stream/<channelName>?role=audience`.

### User Flow
Open `/streams` → browse currently-live hosts → tap to watch, or tap "share" to copy link / share externally.

### Tech Used
React, axios, react-icons, socket service, the live-stream share hook and modal.

### APIs Used
- `/notification/getAllNotificationsByUser/:userId`
- `/agora/presence/:channelName`

---

## 6. Chat Module

**Route path:** `/chat/:userId?` (chat list when no userId, conversation when there is)
**View file:** `src/views/Chat/index.jsx`
**Service:** `src/services/socketService.js`

### Features

- **Chat list sidebar:** Lists all conversations. Clicking an entry opens the conversation.
- **User search:** Top-of-list search to start a new chat with another user (`/user/filterUsers?username=`).
- **Conversation view:**
  - Text messages, image attachments, video attachments, voice recordings (with media recorder), and special **offer cards** for MondoMarket items (a MondoMarket item can be sent as an offer with its image, title, price).
  - Read receipts (single check / double check).
  - Real-time delivery via Socket.IO; messages marked as read via socket + REST.
- **Voice messages:** In-browser recording, playable inline with progress bar and duration.
- **Auto-scroll** to latest message.

### User Flow
1. Open `/chat` → see conversations. Search a user → start new chat.
2. Inside a conversation, type + send. Attach images / videos / record voice. Send a MondoMarket item as an offer.
3. Mark messages as read (automatic on open).

### Tech Used
React, react-redux, axios, socket.io-client, react-icons, media recorder API, custom voice-message player, the modal wrapper, the permanent media pipeline, the formatMondoPrice helper.

### APIs Used
- `/api/v1/chat/list`
- `/api/v1/chat/mark-read`
- `/api/v1/chat/unread-count`
- `/user/filterUsers`
- `/user/getUser/:userId`
- WebSocket events: `room_joined`, `messages_read`, `receive_message`, `send_message`, `mark_read`, `join_room`

---

## 7. Ads / Banner Module

**Route path:** `/ads`
**View file:** `src/views/Ads/index.jsx`

### Features

- A premium-only screen for buying **module banners** (a sponsored slot shown at the top of a chosen module).
- Pick a module → app fetches that module's categories → user picks a date range, image (cropped to 4:1 banner ratio via `react-easy-crop`), and optional redirect URL.
- On submit, the image is uploaded via the permanent-media pipeline, the banner payload is staged in `localStorage`, and a Stripe checkout session is initiated.
- On Stripe success, the app verifies the payment, creates the banner, clears the URL, and shows a success toast. On cancel, the local pending data is discarded.

### User Flow
Open `/ads` → choose module → upload image (crop to banner ratio) → pick start/end date → submit → redirected to Stripe → return → banner created.

### Tech Used
React, react-redux, Formik, Yup, axios, react-easy-crop, the module mapping JSON, the translation hook, the permanent media pipeline.

### APIs Used
- `/payments/create-checkout-session`
- `/payments/verify-checkout-session`
- `/banner/createBanner`
- `/<each module>/category/getAll` (lazy-loaded based on selected module)
- `/api/upload-plain` (permanent media upload)

---

## 8. Contact Us Module

**Route path:** `/contact`
**View file:** `src/views/ContactUs/index.jsx`

### Features

- Simple form: full name, email, message. Validates locally; POSTs to the contact endpoint on submit.
- Shows success or error messages inline.

### User Flow
Open `/contact` → fill the form → submit → success message.

### Tech Used
React, axios, react-redux (auth state only), the translation hook.

### APIs Used
- `/contact/createMessage`

---

## 9. Static Content Modules

**Route paths:** `/privacy-policy`, `/terms-and-conditions`
**View files:** `src/views/PrivacyPolicy.jsx`, `src/views/TermsConditions.jsx`

### Features

- Render static policy / T&C text fetched from the backend (so the legal copy can be updated without a release).
- Comments under each policy / terms document, similar to module comments.

### Tech Used
React, axios, the translation hook, generic comment list UI.

### APIs Used
- `/policy/get`
- `/policy/comments/:id`
- `/policy/comment`
- `/terms/get`
- `/terms/comments/:id`
- `/terms/comment`

---

## 10. VideoMania Module

**Route path:** `/video-mania`
**View file:** `src/views/VideoMania/index.jsx`
**Service:** `src/services/videomania/index.jsx`

### Features

- Browse videos by main category → sub-category → grid.
- **Top video** of the module (or of the selected category) with a hero play button.
- **Search** by title (debounced; results grouped by sub-category).
- **Video player modal:** HTML5 video with controls, like/unlike (optimistic UI), comment list, add comment, copy link, share.
- **Add video:** Upload via the permanent-media pipeline (image OR video + thumbnail); includes a **special duration guard for the PV ("pi v") category** — videos longer than 3.14 minutes are rejected.
- After upload, a broadcast notification is created for all users.
- Like / comment actions fire per-recipient notifications.

### User Flow
Browse → tap category → see top + grid → tap a video → modal opens → like / comment / share / copy link → close. "Add" → form → upload → toast on success.

### Tech Used
React, react-redux, react-router, Formik, Yup, react-icons, react-toast, react-easy-crop, VideoPlayer UI, UploadTile, custom search.

### APIs Used
- `/videoCategory/getAllVideoCategories`
- `/video/sub_category/getAllByCategory`
- `/xpi/getAllVideosBycategory/:id`
- `/xpi/getAllVideosByUser/:id`
- `/xpi/createXpiVideo`
- `/xpi/getAllLikesByVideo/:id`
- `/xpi/likeUnlikeVideo`
- `/xpi/getAllCommentsByVideo/:id`
- `/xpi/sendComment`
- `/xpi/searchVideo`
- `/api/upload-plain` (image / video / thumbnail)
- `/notification/createNotification` (broadcast / per-recipient)

---

## 11. PicTours Module

**Route path:** `/pic-tours`
**View file:** `src/views/PicTours/index.jsx`
**Service:** `src/services/pictours/index.jsx`

### Features

- Browse **photo tours** by category → sub-category.
- Top-tour hero card, search by title.
- Image preview modal with likes / comments / share.
- Add a PicTour (multiple images, description).
- Like / unlike, comment, report, share.

### User Flow
Browse category → tap image → modal opens → interact (like, comment, share, report). "Add" → multi-image upload.

### Tech Used
React, react-redux, react-router, Formik, Yup, ImageCropper, ImagePreviewer, custom upload tile, the translation hook.

### APIs Used
- `/picCategory/getAllPicCategories`
- `/pic/sub_category/getAllByCategory`
- `/picTour/getAllPicTourByCategory/:id`
- `/picTour/getAllPicToursByUser/:id`
- `/picTour/createPicTour`
- `/picTour/getAllLikesByPicTour/:id`
- `/picTour/likeUnlikePicTour`
- `/picTour/getAllCommentsByPicTour/:id`
- `/picTour/sendComment`
- `/picTour/searchTour`
- `/itemReport/`
- `/api/upload-plain`

---

## 12. MondoMarket Module

**Route path:** `/mondo-market`
**View file:** `src/views/MondoMarket/index.jsx`
**Service:** `src/services/mondomarket/index.jsx`

### Features

- Classifieds marketplace: items for sale by category → sub-category.
- **Top item** hero card per category.
- **Item card grid:** Thumbnail, title, price, condition, location, save (bookmark) icon.
- **Item detail modal:** Multiple image gallery (swipe), seller info, send-offer button, report, share, like, comments.
- **Save / Unsave** items to bookmarks.
- **Toggle Alert** for category to be notified when a new item appears.
- **Add item:** Multi-image upload, price, description, condition, location.
- **Edit item:** Update fields, swap images.
- **Sell item** (mark as sold).
- **Send offer** to the seller via chat (renders an offer card inside the chat conversation).
- **Like / unlike**, **comments**.
- Real-time offer via Socket.IO.

### User Flow
Browse → tap item → modal opens → save / share / like / comment / send offer / report. "Add" → upload images + details → publish.

### Tech Used
React, react-redux, react-router, Formik, Yup, react-icons, Socket.IO client, the offer-card renderer, swiper, image previewer, the translation hook.

### APIs Used
- `/itemCategory/getAllItemCategories`
- `/itemSubCategory/get-all`
- `/item/getAllItemByCategory/:id`
- `/item/getAllItemByUser/:id`
- `/item/saveItem`
- `/item/unSaveItem`
- `/item/sendOffer`
- `/item/sellItem`
- `/item/toggleAlert`
- `/item/checkAlert`
- `/mondonMarket/likeUnlike`
- `/mondonMarket/likes/:id`
- `/mondonMarket/comments/:id`
- `/mondonMarket/comment`
- `/save/toggle`
- `/save`
- `/itemReport/`
- `/api/upload-plain`
- WebSocket: `send_message` (offer)

---

## 13. Cinematic Module

**Route path:** `/cinematic`
**View file:** `src/views/Cinematic/index.jsx`
**Service:** `src/services/cinematic/index.jsx`

### Features

- Same UX pattern as VideoMania: categories → sub-categories → top video hero → grid.
- Add cinematic (video + thumbnail) via the permanent-media pipeline.
- Like / unlike, comments, share, copy link, report.
- Search by title.
- Like / comment actions emit notifications.

### User Flow
Browse → open player → like / comment / share / copy. "Add" → upload → broadcast.

### Tech Used
React, react-redux, react-router, Formik, Yup, UploadTile, VideoPlayer, the translation hook.

### APIs Used
- `/cinematics/category/getAll`
- `/cinematics/sub_category/getAllByCategory`
- `/cinematics/getByCategory/:id`
- `/cinematics/getByUser/:id`
- `/cinematics/create`
- `/cinematics/all-likes/:id`
- `/cinematics/toggleLikeVideo`
- `/cinematics/getComments/:id`
- `/cinematics/addComment`
- `/cinematics/sendComment`
- `/cinematics/comment`
- `/cinematics/searchByTitle`
- `/itemReport/`
- `/api/upload-plain`
- `/notification/createNotification`

---

## 14. FanStarZone Module

**Route path:** `/fan-star-zone`
**View file:** `src/views/FanStarZone/index.jsx`
**Service:** `src/services/fanstarzone/index.jsx`

### Features

- Categories → sub-categories → top video hero → grid of fan videos.
- Add a fan-star post (image OR video).
- Update existing fan-star post (via `buildFanStarUpdatePayload`).
- Like / unlike, comments, share, copy link, report.
- Search by title.

### User Flow
Browse → play → like / comment / share / copy. "Add" → upload image or video.

### Tech Used
React, react-redux, react-router, Formik, Yup, UploadTile, VideoPlayer, the buildFanStarUpdatePayload utility, the translation hook.

### APIs Used
- `/fanStar/category/getAll`
- `/fanstar/sub_category/getAllByCategory`
- `/fanStar/getByCategory/:id`
- `/fanStar/getByUser/:id`
- `/fanstar/create`
- `/fanstar/update`
- `/fanstar/all-likes/:id`
- `/fanstar/toggleLikeVideo`
- `/fanstar/getComments/:id`
- `/fanstar/addComment`
- `/fanstar/searchByTitle`
- `/itemReport/`
- `/api/upload-plain`

---

## 15. KidVids Module

**Route path:** `/kid-vids`
**View file:** `src/views/KidVids/index.jsx`
**Service:** `src/services/kidvids/index.jsx`

### Features

- Children-focused video feed with categories → top video → grid.
- Add kid video (image OR video + optional thumbnail).
- Like / unlike, comments, share, copy link, report.
- Search.

### User Flow
Browse categories → watch videos → like / comment / share. "Add" → upload.

### Tech Used
React, react-redux, react-router, Formik, Yup, UploadTile, VideoPlayer, the translation hook.

### APIs Used
- `/kidVids/category/getAll`
- `/kidVids/getByCategory/:id`
- `/kidvids/all-likes/:id`
- `/kidVids/create`
- `/kidVids/toggleLikeVideo`
- `/kidVids/getComments/:id`
- `/kidVids/addComment`
- `/itemReport/`
- `/api/upload-plain`

---

## 16. TvProgMax Module

**Route path:** `/tv-progmax`
**View file:** `src/views/TvProgMax/index.jsx`
**Service:** `src/services/tvprogmax/index.jsx`

### Features

- TV-program-style video feed: categories → sub-categories → top video → grid.
- Add a TvProgmax video (video + thumbnail).
- Like / unlike, comments, share, copy link, report.
- Search.

### User Flow
Browse categories → tap video → modal opens → interact.

### Tech Used
React, react-redux, react-router, Formik, Yup, UploadTile, VideoPlayer, the translation hook.

### APIs Used
- `/tvProgmax/category/getAll`
- `/tvProgmax/sub_category/getAllByCategory`
- `/tvProgmax/getByCategory/:id`
- `/tvProgmax/getByUser/:id`
- `/tvProgmax/create`
- `/tvProgmax/all-likes/:id`
- `/tvProgmax/toggleLikeVideo`
- `/tvProgmax/getComments/:id`
- `/tvProgmax/addComment`
- `/itemReport/`
- `/api/upload-plain`

---

## 17. LearningAndHobbies Module

**Route path:** `/learning-and-hobbies`
**View file:** `src/views/LearningAndHobbies/index.jsx`
**Service:** `src/services/learninghobbies/index.jsx`

### Features

- Learning & hobby video feed: categories → sub-categories → top video → grid.
- Add a learning/hobby video (image OR video + thumbnail).
- Like / unlike, comments, share, copy link, report.
- Search by title.

### User Flow
Browse categories → watch videos → interact.

### Tech Used
React, react-redux, react-router, Formik, Yup, UploadTile, VideoPlayer, the translation hook.

### APIs Used
- `/learningHobbies/category/getAll`
- `/learningHobbies/sub_category/getAllByCategory`
- `/learningHobbies/getByCategory/:id`
- `/learningHobbies/getByUser/:id`
- `/learningHobbies/create`
- `/learningHobbies/all-likes/:id`
- `/learningHobbies/toggleLikeVideo`
- `/learningHobbies/getComments/:id`
- `/learningHobbies/addComment`
- `/learningHobbies/searchByTitle`
- `/itemReport/`
- `/api/upload-plain`

---

## 18. SportsAndSports Module

**Route path:** `/sports-&-sports`
**View file:** `src/views/SportsAndSports/index.jsx`
**Service:** `src/services/sports/index.jsx`

### Features

- Sports feed: categories → sub-categories → top sports → grid (image or video).
- Add a sports post (image OR video).
- Edit existing post (via `buildSportsUpdatePayload`).
- Get sport by id (deep-link support).
- Like / unlike, comments, share, copy link, report.
- Search by title.

### User Flow
Browse → watch / view → like / comment / share. "Add" → upload.

### Tech Used
React, react-redux, react-router, Formik, Yup, UploadTile, ModulePreviewer, the buildSportsUpdatePayload utility, the translation hook.

### APIs Used
- `/sports/category/getAll`
- `/sports/sub_category/getAllByCategory`
- `/sports/getTopSport/:id`
- `/sports/getByCategory/:id`
- `/sports/getByUserId/:id`
- `/sports/create`
- `/sports/update`
- `/sports/getById/:id`
- `/sports/all-likes/:id`
- `/sports/toggleLikeSport`
- `/sports/getComments/:id`
- `/sports/addComment`
- `/sports/searchByTitle`
- `/itemReport/`
- `/api/upload-plain`

---

## 19. OnNews Module

**Route path:** `/on-news`
**View file:** `src/views/OnNews/index.jsx`
**Service:** `src/services/news/index.jsx`

### Features

- News feed: categories → sub-categories → top news → grid.
- Add news article (image OR video + thumbnail).
- Like / unlike, comments, share, copy link, report.

### User Flow
Browse categories → read news → like / comment / share. "Add" → upload.

### Tech Used
React, react-redux, react-router, Formik, Yup, UploadTile, ModulePreviewer, the translation hook.

### APIs Used
- `/news/category/getAll`
- `/news/sub_category/getAllByCategory`
- `/news/getAllNewsByCategory/:id`
- `/news/getAllNewsByUser/:id`
- `/news/createNews`
- `/news/getAllLikesByNews/:id`
- `/news/likeUnlikeNews`
- `/news/getAllCommentsByNews/:id`
- `/news/sendComment`
- `/itemReport/`
- `/api/upload-plain`

---

## 20. Qafi Module

**Route path:** `/qafi`
**View file:** `src/views/Qafi/index.jsx`
**Service:** `src/services/qafi/index.jsx`

### Features

- Q&A / image-video posts feed: categories → sub-categories → top post → grid.
- Add a Qafi post (image OR video + thumbnail).
- Like / unlike, comments, share, copy link, report.
- Search by title.

### User Flow
Browse → open → like / comment / share. "Add" → upload.

### Tech Used
React, react-redux, react-router, Formik, Yup, UploadTile, ModulePreviewer, the translation hook.

### APIs Used
- `/qafi/category/getAll`
- `/qafi/sub_category/getAllByCategory`
- `/qafi/getTopQafi/:id`
- `/qafi/getAllQafisByCategory/:id`
- `/qafi/getAllQafisByUser/:id`
- `/qafi/createQafi`
- `/qafi/getAllLikesByQafi/:id`
- `/qafi/likeUnlikeQafi`
- `/qafi/getAllCommentsByQafi/:id`
- `/qafi/sendComment`
- `/qafi/searchByTitle`
- `/itemReport/`
- `/api/upload-plain`

---

## 21. Ebic (GEBC) Module

**Route path:** `/ebic`
**View file:** `src/views/Ebic/index.jsx`
**Service:** `src/services/ebic/index.jsx`

### Features

- GEBC posts feed: categories → sub-categories → top post → grid.
- Add a GEBC post (image).
- Like / unlike, comments, share, copy link, report.
- Search.

### User Flow
Browse → open → like / comment / share. "Add" → upload.

### Tech Used
React, react-redux, react-router, Formik, Yup, UploadTile, ModulePreviewer, the translation hook.

### APIs Used
- `/gebc/category/getAll`
- `/gebc/sub_category/getAllByCategory`
- `/gebc/getTopGebc/:id`
- `/gebc/getAllGEBCsByCategory/:id`
- `/gebc/getAllGEBCByUser/:id`
- `/gebc/createGEBC`
- `/gebc/getAllLikesByGEBC/:id`
- `/gebc/likeUnlikeGEBC`
- `/gebc/getAllCommentsByGEBC/:id`
- `/gebc/sendComment`
- `/gebc/searchByTitle`
- `/itemReport/`
- `/api/upload-plain`

---

## 22. OpenLetters Module

**Route path:** `/open-letters`
**View file:** `src/views/OpenLetters/index.jsx`
**Service:** `src/services/openletters/index.jsx`

### Features

- Open letters feed (anonymous or attributed letters to the public).
- Categories → top letter → grid.
- **Multi-step add letter:**
  1. Sender info (name, country, etc.).
  2. Letter body (rich text via Tiptap).
  3. Signature (drawn via `react-signature-canvas`).
  4. Media (up to 3 images OR 1 video).
- Like / unlike, comments, share, copy link, report.
- Search letters; view a specific letter.

### User Flow
Browse letters → open → like / comment / share / copy. "Add" → multi-step wizard → publish.

### Tech Used
React, react-redux, react-router, Formik, Yup, Tiptap rich-text editor, react-signature-canvas, UploadTile, react-easy-crop, the translation hook.

### APIs Used
- `/discCategory/getAllDiscCategories`
- `/letter/getAllLetter`
- `/letter/getAllLetterByUser/:id`
- `/letter/createLetter`
- `/letter/getAllLikesByLetter/:id`
- `/letter/getAllCommentsByLetter/:id`
- `/letter/sendComment`
- `/letter/likeUnlikeLetter`
- `/letter/reportLetter`
- `/letter/getSpecificLetter/:id`
- `/letter/searchLetters`
- `/api/upload-plain`

---

## 23. MassApp Module

**Route path:** `/mass-app`
**View file:** `src/views/MassApp/index.jsx`
**Service:** `src/services/massApp/index.jsx`

### Features

- Browse a directory of apps by category.
- Search apps by name.
- Create a new app entry (name + external link).
- Drag-and-drop to reorder apps in a category.
- Remove an app from the directory.

### User Flow
Browse categories → tap app → opens external link. "Add" → fill name + URL → publish. Admin tools: drag to reorder / remove.

### Tech Used
React, react-redux, Formik, Yup, react-dnd (drag-and-drop), the translation hook.

### APIs Used
- `/app/getAllAppCategories`
- `/massApp/getAllAppsBycategory/:id`
- `/massApp/searchApps`
- `/massApp/createMassApp`
- `/massApp/dragApp`
- `/massApp/removeMassApp/:id`

---

## 24. Generic Post Detail Page

**Route path:** `/post/:module/:id`
**View file:** `src/views/PostDetailPage.jsx`

### Features

- A single deep-link page that renders any module's item in full-screen detail view.
- The route's `module` slug is mapped to a module component; `id` is the item id. Used when notifications are tapped.
- Supports all post types: video, image, multi-image gallery, letter, news, sport, qafi, mondomarket item, etc.
- Provides like, comment, share, copy-link, report, save (MondoMarket), send-offer (MondoMarket).

### User Flow
Tap a notification → app routes to `/post/<module>/<id>` → detail view loads → interact.

### Tech Used
React, react-redux, react-router, the per-module previewers / players, the translation hook, the share modal.

### APIs Used
All per-module "get by id", "like", "comment", "report", "share" endpoints — the page dispatches the right ones based on the `:module` slug:
- `/xpi/getAllVideosByUser/:id` family (videomania)
- `/picTour/getAllPicToursByUser/:id`
- `/news/getAllNewsByUser/:id`
- `/qafi/getAllQafisByUser/:id`
- `/gebc/getAllGEBCByUser/:id`
- `/sports/getByUserId/:id`
- `/cinematics/getByUser/:id`
- `/fanstar/getByUser/:id`
- `/kidVids/getByCategory/:id`
- `/tvProgmax/getByUserId/:id`
- `/learningHobbies/getByUserId/:id`
- `/letter/getAllLetterByUser/:id`
- `/item/getAllItemByUser/:id`
- All per-module "get likes / comments / send comment / like unlike" endpoints.
- `/save/toggle`, `/itemReport/`, `/reported_user/report`.

---

## 25. Notifications (Cross-cutting)

**Slice:** `src/app/features/notification/index.js`

### Features

- A global notification bell in the navbar (`NotificationDropdown`) shows unread count.
- Clicking the bell opens a list of recent notifications (likes, comments, new items, live streams).
- Tapping a notification routes the user to the relevant post detail page or live stream.
- Mark individual notifications as read; "mark all as read".
- Front-end modules also **create** notifications (per-recipient and broadcast for "new X uploaded") via `createNotification`.

### APIs Used
- `/notification/getAllNotificationsByUser/:userId`
- `/notification/createNotification`
- `/notification/readNotification`
- `/notification/unread`
- `/notification/markAllAsRead`

---

## 26. Followers (Cross-cutting)

**Slice:** `src/app/features/follower/index.js`

### Features

- Follow / unfollow other users from their profile.
- View followers / following list in a modal.
- Follower counts shown on the profile page.

### APIs Used
- `/follower/toggle`
- `/follower/followers/:userId`

---

## 27. Payments (Cross-cutting)

**Slice:** `src/app/features/payments/index.js`

### Features

- Create a Stripe checkout session for either the banner plan or the premium plan.
- Front-end verifies payment on return via `?success=true&session_id=...`.
- Premium status gates banner display in the Home page.

### APIs Used
- `/payments/create-checkout-session`
- `/payments/verify-checkout-session`

---

## 28. Media Upload Pipeline

**File:** `src/utils/permanentMedia.js` + legacy `src/utils/common/cloudinary.js`

### Features

- A **non-expiring Storj-backed upload pipeline** at `/api/upload-plain` is the primary path. It accepts multipart uploads and returns a permanent `storage_key` + URL.
- The pipeline exposes `uploadImage`, `uploadVideo`, and a generic `uploadAndGetPermanentUrl`.
- A legacy Cloudinary path is kept for backward compatibility but is being phased out.
- Uploads carry the bearer token and 100 MB guards in staging.

### APIs Used
- `/api/upload-plain`
- `https://api.cloudinary.com/v1_1/{cloudName}/image/upload` (legacy)
- `https://api.cloudinary.com/v1_1/{cloudName}/video/upload` (legacy)

---

## 29. Localization

**Slice:** `src/app/features/language/index.js`
**Hook:** `src/utils/useTranslation.js`
**UI control:** `src/components/language/LanguagePicker.jsx`

### What is used

The project uses a **simple client-side translation map** (not a full internationalization framework). It is a hand-built key-based dictionary lookup with two languages (English and French) wired through a custom React hook.

### How it works

- A single static dictionary of translation keys → strings lives in `src/utils/useTranslation.js`. The same hook exposes:
  - `t(key)` — returns the translated string for the current language, falling back to the key itself if missing.
  - `currentLanguage` — the active language code (`"en"` or `"fr"`).
- A small Redux slice (`src/app/features/language/index.js`) tracks the active language and the list of supported languages. It has only one reducer (`setLanguage(code)`); no async logic.
- `LanguagePicker` (used inside the auth screens and other parts of the app) dispatches `setLanguage` to switch between English and French.
- The persisted Redux store keeps the user's language choice across reloads.

### Currently supported languages
- English (default)
- French

### Features actually wired up
- Per-screen translation of UI labels, buttons, headings, placeholders, validation messages, and toast messages.
- Language switching persists across page reloads via `redux-persist`.
- Fallback behavior: if a key is missing in the active language, the original key string is rendered.

### What is NOT in use (intentionally excluded)
- No automatic pluralization (e.g. `1 like` vs `5 likes`).
- No locale-aware date/time formatters — the app uses plain `moment` helpers (`formatDate`, `formatTime` in `src/utils/common/formateDateTime.jsx`).
- No locale-aware number/currency formatting — prices are formatted with a hand-written `formatMondoPrice` helper.
- No namespace splitting or lazy-loaded translation bundles — all keys live in one dictionary.
- No RTL support, no ICU MessageFormat.

### APIs Used
*(No HTTP — entirely client-side.)*

---

## Cross-Cutting Concerns

- **Auth guard:** Most views bail to the login screen if no JWT exists; deep links preserve a `returnUrl`.
- **JWT decoding** (`jwt-decode`) is used in `App.jsx` and in `Profile` to derive the current user id when Redux hasn't hydrated yet.
- **Redux persistence:** `redux-persist` keeps the auth token, user, language, and feature slices between reloads.
- **Toast notifications:** All async actions surface success / error toasts via the custom `Toast` component (or `react-hot-toast`).
- **Loading spinners** are displayed by every async view while data is fetched.
- **Accent color:** A single fixed yellow-mustard color is used as the brand accent throughout the UI.
- **Optimistic UI:** Like / unlike and add-comment interactions update local state immediately and roll back on failure.

---

## File Map (Quick Reference)

| Concern | Path |
| --- | --- |
| App entry | `src/main.jsx`, `src/App.jsx` |
| Routing | `src/router/Router.jsx`, `src/router/routes/index.jsx` |
| Auth | `src/views/Auth/*`, `src/app/features/auth` |
| Home | `src/views/Home.jsx` |
| Profile | `src/views/Profile/index.jsx`, `src/app/features/user`, `src/app/features/follower` |
| Live Stream | `src/views/LiveStream/index.jsx`, `src/views/StreamList/index.jsx`, `src/services/liveStream/*` |
| Chat | `src/views/Chat/index.jsx`, `src/services/socketService.js` |
| Ads | `src/views/Ads/index.jsx`, `src/app/features/banner`, `src/app/features/payments` |
| Static | `src/views/PrivacyPolicy.jsx`, `src/views/TermsConditions.jsx`, `src/services/policy`, `src/services/terms` |
| Module: VideoMania | `src/views/VideoMania`, `src/services/videomania`, `src/app/features/videomania` |
| Module: PicTours | `src/views/PicTours`, `src/services/pictours`, `src/app/features/pictours` |
| Module: MondoMarket | `src/views/MondoMarket`, `src/services/mondomarket`, `src/app/features/mondomarket` |
| Module: Cinematic | `src/views/Cinematic`, `src/services/cinematic`, `src/app/features/cinematic` |
| Module: FanStar | `src/views/FanStarZone`, `src/services/fanstarzone`, `src/app/features/fanstarzone` |
| Module: KidVids | `src/views/KidVids`, `src/services/kidvids`, `src/app/features/kidvids` |
| Module: TvProgMax | `src/views/TvProgMax`, `src/services/tvprogmax`, `src/app/features/tvprogmax` |
| Module: Learning & Hobbies | `src/views/LearningAndHobbies`, `src/services/learninghobbies`, `src/app/features/learningandhobbies` |
| Module: Sports | `src/views/SportsAndSports`, `src/services/sports`, `src/app/features/sportsandsports` |
| Module: OnNews | `src/views/OnNews`, `src/services/news`, `src/app/features/onnews` |
| Module: Qafi | `src/views/Qafi`, `src/services/qafi`, `src/app/features/qafi` |
| Module: Ebic (GEBC) | `src/views/Ebic`, `src/services/ebic`, `src/app/features/ebic` |
| Module: OpenLetters | `src/views/OpenLetters`, `src/services/openletters`, `src/app/features/openletters` |
| Module: MassApp | `src/views/MassApp`, `src/services/massApp`, `src/app/features/massapp` |
| Post detail | `src/views/PostDetailPage.jsx` |
| Notifications | `src/app/features/notification` |
| Payments | `src/app/features/payments` |
| Localization | `src/app/features/language`, `src/utils/useTranslation.js` |
| Media upload | `src/utils/permanentMedia.js`, `src/utils/common/cloudinary.js` (legacy) |
| API client | `src/configs/client.js` |
| Firebase | `src/configs/firebase.js`, `src/services/push/firebaseLivePush.js` |
| Cloudinary config | `src/configs/cloudinary.js` |

---

*End of document.*

## Top List (all modules)

One endpoint serves the top posts of every module (max 3 per module, set by admins):

- `GET /top/entries/:module` -> `{ module, total, entries: [{ position, item, user, category, sub_category, is_saved, ... }] }`
- Module keys: `video_mania`, `pic_tours`, `open_letters`, `mondo_market`, `on_news`, `qafi`, `gebc`, `sports`, `cinematics`, `fan_star`, `tv_progmax`, `kid_vids`, `learning_hobbies`, `mass_apps`
- Frontend: `useTopEntries(TOP_MODULES.X)` (`src/hooks/useTopEntries.js`). Pin / unpin is browser-only (`useTopPin`, localStorage).
- Full reference: `backend/md/TOP_LIST_API.md`

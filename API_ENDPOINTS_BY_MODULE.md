# API Endpoints by Module

## Auth
- `/user/register`
- `/user/login`
- `/user/forgetPassword`
- `/user/verifyOtp`
- `/user/reset_password`

## User/Profile
- `/user/getUser/:userId`
- `/user/updateUserProfile`
- `/user/likeUserProfile`
- `/user/getProfileLikesCount/:userId`
- `/user/getProfileLikes/:userId`
- `/user/profile-summary/:userId`
- `/user/changePassword`
- `/user/filterUsers`

## Notifications
- `/notification/getAllNotificationsByUser/:userId`
- `/notification/createNotification`
- `/notification/readNotification`
- `/notification/unread`
- `/notification/markAllAsRead`

## Followers
- `/follower/toggle`
- `/follower/followers/:userId`

## Banner
- `/banner/getByModule`
- `/banner/createBanner`

## Payments
- `/payments/create-checkout-session`
- `/payments/verify-checkout-session`

## VideoMania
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

## PicTours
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

## OnNews
- `/news/category/getAll`
- `/news/getAllNewsByCategory/:id`
- `/news/getAllNewsByUser/:id`
- `/news/createNews`
- `/news/getAllLikesByNews/:id`
- `/news/likeUnlikeNews`
- `/news/getAllCommentsByNews/:id`
- `/news/sendComment`

## Qafi
- `/qafi/category/getAll`
- `/qafi/getTopQafi/:id`
- `/qafi/getAllQafisByCategory/:id`
- `/qafi/getAllQafisByUser/:id`
- `/qafi/createQafi`
- `/qafi/getAllLikesByQafi/:id`
- `/qafi/likeUnlikeQafi`
- `/qafi/getAllCommentsByQafi/:id`
- `/qafi/sendComment`

## SportsAndSports
- `/sports/category/getAll`
- `/sports/getTopSport/:id`
- `/sports/getByCategory/:id`
- `/sports/getByUserId/:id`
- `/sports/create`
- `/sports/getById/:id`
- `/sports/all-likes/:id`
- `/sports/toggleLikeSport`
- `/sports/getComments/:id`
- `/sports/addComment`

## TvProgMax
- `/tvProgmax/category/getAll`
- `/tvProgmax/getByCategory/:id`
- `/tvProgmax/getByUserId/:id`
- `/tvProgmax/create`
- `/tvProgmax/all-likes/:id`
- `/tvProgmax/toggleLikeVideo`
- `/tvProgmax/getComments/:id`
- `/tvProgmax/addComment`

## KidVids
- `/kidVids/category/getAll`
- `/kidVids/getByCategory/:id`
- `/kidvids/all-likes/:id`
- `/kidVids/create`
- `/kidVids/toggleLikeVideo`
- `/kidVids/getComments/:id`
- `/kidVids/addComment`

## LearningAndHobbies
- `/learningHobbies/category/getAll`
- `/learningHobbies/sub_category/getAllByCategory`
- `/learningHobbies/getByCategory/:id`
- `/learningHobbies/getByUserId/:id`
- `/learningHobbies/create`
- `/learningHobbies/all-likes/:id`
- `/learningHobbies/toggleLikeVideo`
- `/learningHobbies/getComments/:id`
- `/learningHobbies/addComment`
- `/learningHobbies/searchByTitle`

## FanStarZone
- `/fanStar/category/getAll`
- `/fanstar/sub_category/getAllByCategory`
- `/fanStar/getByCategory/:id`
- `/fanStar/getByUserId/:id`
- `/fanstar/create`
- `/fanstar/all-likes/:id`
- `/fanstar/toggleLikeVideo`
- `/fanstar/getComments/:id`
- `/fanstar/addComment`
- `/fanstar/searchByTitle`

## Cinematic
- `/cinematics/category/getAll`
- `/cinematics/sub_category/getAllByCategory`
- `/cinematics/getByCategory/:id`
- `/cinematics/getByUserId/:id`
- `/cinematics/create`
- `/cinematics/all-likes/:id`
- `/cinematics/toggleLikeVideo`
- `/cinematics/getComments/:id`
- `/cinematics/addComment`
- `/cinematics/sendComment`
- `/cinematics/comment`
- `/cinematics/searchByTitle`

## Ebic (GEBC)
- `/gebc/category/getAll`
- `/gebc/getTopGebc/:id`
- `/gebc/getAllGEBCsByCategory/:id`
- `/gebc/getAllGEBCByUser/:id`
- `/gebc/createGEBC`
- `/gebc/getAllLikesByGEBC/:id`
- `/gebc/likeUnlikeGEBC`
- `/gebc/getAllCommentsByGEBC/:id`
- `/gebc/sendComment`

## MondoMarket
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

## OpenLetters
- `/discCategory/getAllDiscCategories`
- `/letter/getAllLetterByUser/:id`
- `/letter/createLetter`
- `/letter/getAllLikesByLetter/:id`
- `/letter/getAllCommentsByLetter/:id`
- `/letter/sendComment`
- `/letter/likeUnlikeLetter`
- `/letter/reportLetter`
- `/letter/getSpecificLetter/:id`
- `/letter/getAllLetter`

## MassApp
- `/app/getAllAppCategories`
- `/massApp/getAllAppsBycategory/:id`
- `/massApp/searchApps`
- `/massApp/createMassApp`
- `/massApp/dragApp`
- `/massApp/removeMassApp/:id`

## LiveStream / Agora
- `/agora/token`
- `/agora/notify-live`
- `/agora/presence/join`
- `/agora/presence/leave`
- `/agora/presence/:channelName`
- `/agora/push/register`

## Chat
- `/api/v1/chat/list`
- `/api/v1/chat/mark-read`
- `/api/v1/chat/unread-count`

## Static Content / Utility
- `/terms/get`
- `/terms/comments/:id`
- `/terms/comment`
- `/policy/get`
- `/policy/comments/:id`
- `/policy/comment`
- `/contact/createMessage`
- `/save`
- `/save/toggle`
- `/itemReport/`
- `/reported_user/report`

## Top List (all modules)

One endpoint serves the top posts of every module (max 3 per module, set by admins):

- `GET /top/entries/:module` -> `{ module, total, entries: [{ position, item, user, category, sub_category, is_saved, ... }] }`
- Module keys: `video_mania`, `pic_tours`, `open_letters`, `mondo_market`, `on_news`, `qafi`, `gebc`, `sports`, `cinematics`, `fan_star`, `tv_progmax`, `kid_vids`, `learning_hobbies`, `mass_apps`
- Frontend: `useTopEntries(TOP_MODULES.X)` (`src/hooks/useTopEntries.js`). Pin / unpin is browser-only (`useTopPin`, localStorage).
- Full reference: `backend/md/TOP_LIST_API.md`

import React, { lazy } from "react";
import { useSelector, useDispatch } from "react-redux";
import { isUserPremium } from "../configs/subscriptionKeys";
import mondoMarketIcon from "../assets/icons/mondomarket.svg";

import SectionHeading from "../components/ui/SectionHeading";
import ModuleBanner from "../components/ui/ModuleBanner";
import LazySection from "../components/ui/LazySection";
import { getAllAppCategoriesV2 } from "../app/features/categories/v2Categories";
import { useTranslation } from "../utils/useTranslation";

// Code-split all module views so they don't block the initial bundle
const VideoMania = lazy(() => import("./VideoMania"));
const PicTours = lazy(() => import("./PicTours"));
const MondoMarket = lazy(() => import("./MondoMarket"));
const Cinematic = lazy(() => import("./Cinematic"));
const FanStarZone = lazy(() => import("./FanStarZone"));
const TvProgMax = lazy(() => import("./TvProgMax"));
const KidVids = lazy(() => import("./KidVids"));
const LearningAndHobbies = lazy(() => import("./LearningAndHobbies"));
const SportsAndSports = lazy(() => import("./SportsAndSports"));
const OnNews = lazy(() => import("./OnNews"));
const Qafi = lazy(() => import("./Qafi"));
const OpenLetters = lazy(() => import("./OpenLetters"));
const Ebic = lazy(() => import("./Ebic"));

const Home = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { token } = useSelector((state) => state.auth);
  
  // Select categories from all module slices
  const videoCats = useSelector((state) => state.videomania?.categories);
  const picCats = useSelector((state) => state.pictours?.categories);
  const mondoCats = useSelector((state) => state.mondomarket?.categories);
  const cinematicCats = useSelector((state) => state.cinematics?.categories);
  const fanStarCats = useSelector((state) => state.fanstarzone?.categories);
  const tvCats = useSelector((state) => state.tvProgmax?.categories);
  const kidCats = useSelector((state) => state.kidvids?.categories);
  const learningCats = useSelector((state) => state.learningandhobbies?.categories);
  const sportsCats = useSelector((state) => state.sportsandsports?.categories);
  const newsCats = useSelector((state) => state.onnews?.categories);
  const qafiCats = useSelector((state) => state.qafi?.categories);
  const letterCats = useSelector((state) => state.openletter?.categories);
  const ebicCats = useSelector((state) => state.ebic?.categories);

  const user = useSelector((state) => state.user?.user);
  const textColor = useSelector((state) => state.theme?.textColor);
  const isPremium = isUserPremium(user);
  const videoIconStroke = textColor === "text-white" ? "white" : "black";

  React.useEffect(() => {
    if (token) {
      dispatch(getAllAppCategoriesV2({ token }));
    }
  }, [dispatch, token]);

  const getFirstCatId = (cats, label) => {
    if (!cats) return null;
    let list = Array.isArray(cats?.AllCategories) 
        ? cats.AllCategories 
        : Array.isArray(cats?.data) 
            ? cats.data 
            : Array.isArray(cats?.categories)
                ? cats.categories
                : Array.isArray(cats?.items)
                    ? cats.items
                    : Array.isArray(cats) 
                        ? cats 
                        : [];
    
    // Sort by index if available to match module sorting logic
    if (Array.isArray(list) && list.length > 0) {
      list = [...list].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000));
    }

    const id = list[0]?.id || null;
    return id;
  };

  return (
    <div className="my-5">
      {/* Video Mania - Above fold: initially visible */}
      <LazySection initiallyVisible={true} minHeight="320px">
        {!isPremium && (
          <ModuleBanner moduleName="video_category" />
        )}
        <SectionHeading
          title={t("videoMania")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <rect x="15.2679" y="30.375" width="45.3214" height="35.25" rx="7.55357" stroke={videoIconStroke} strokeWidth="5.03571" />
              <path d="M78.2102 35.0846L70.3089 38.521C68.9936 39.093 68.1429 40.3907 68.1429 41.8249V54.1749C68.9936 55.6092 68.9936 56.9069 70.3089 57.4789L78.2102 60.9152C80.5898 61.9501 83.25 60.2061 83.25 57.6113V38.3886C83.25 35.7937 80.5898 34.0497 78.2102 35.0846Z" stroke={videoIconStroke} strokeWidth="5.03571" />
            </svg>
          }
        />
        <VideoMania isDashboard={true} />
      </LazySection>

      {/* Pic Tours - Near fold: initially visible */}
      <LazySection initiallyVisible={true} minHeight="320px">
        {!isPremium && getFirstCatId(picCats, "PicTours") && (
          <ModuleBanner moduleName="pic_category" /* categoryId={getFirstCatId(picCats, "PicTours")} */ />
        )}
        <SectionHeading
          title={t("picTours")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <rect x="12.905" y="22.2175" width="70.19" height="51.565" rx="3.07307" stroke={videoIconStroke} strokeWidth="4.31" />
              <path d="M30.9274 30.9268C34.356 30.9269 37.1354 33.7071 37.1354 37.1357C37.1353 40.5643 34.3559 43.3436 30.9274 43.3438C27.4988 43.3438 24.7186 40.5644 24.7184 37.1357C24.7184 33.707 27.4987 30.9268 30.9274 30.9268Z" stroke={videoIconStroke} strokeWidth="3.10417" />
              <path d="M20.0625 63.5208V60.8318C20.0625 60.0649 20.3464 59.3252 20.8594 58.7552L28.7017 50.0415C29.7508 48.8759 31.5044 48.6758 32.7891 49.5751L40.178 54.7472C41.3524 55.5693 42.9369 55.4803 44.0119 54.5318L59.9727 40.4487C61.1212 39.4354 62.8371 39.4111 64.0137 40.3917L74.8206 49.3974C75.5283 49.9871 75.9375 50.8608 75.9375 51.782V63.5208C75.9375 65.2352 74.5477 66.625 72.8333 66.625H23.1667C21.4523 66.625 20.0625 65.2352 20.0625 63.5208Z" stroke={videoIconStroke} strokeWidth="3.10417" />
            </svg>
          }
        />
        <PicTours isDashboard={true} />
      </LazySection>

      {/* On News - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(newsCats, "OnNews") && (
          <ModuleBanner moduleName="news_category" /* categoryId={getFirstCatId(newsCats, "OnNews")} */ />
        )}
        <SectionHeading
          title={t("onNewsTitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <path d="M69.4643 36.6364C70.0894 36.6364 70.689 36.8758 71.131 37.302C71.5731 37.7283 71.8214 38.3063 71.8214 38.9091C71.8214 39.5119 71.5731 40.0899 71.131 40.5161C70.689 40.9424 70.0894 41.1818 69.4643 41.1818H36.4643C35.8391 41.1818 35.2396 40.9424 34.7975 40.5161C34.3555 40.0899 34.1071 39.5119 34.1071 38.9091C34.1071 38.3063 34.3555 37.7283 34.7975 37.302C35.2396 36.8758 35.8391 36.6364 36.4643 36.6364H69.4643ZM69.4643 45.7273C70.0894 45.7273 70.689 45.9667 71.131 46.3929C71.5731 46.8192 71.8214 47.3972 71.8214 48V57.0909C71.8214 57.6937 71.5731 58.2718 71.131 58.698C70.689 59.1242 70.0894 59.3636 69.4643 59.3636H60.0357C59.4106 59.3636 58.811 59.1242 58.369 58.698C57.9269 58.2718 57.6786 57.6937 57.6786 57.0909V48C57.6786 47.3972 57.9269 46.8192 58.369 46.3929C58.811 45.9667 59.4106 45.7273 60.0357 45.7273H69.4643ZM67.1071 54.8182V50.2727H62.3929V54.8182H67.1071ZM50.6071 45.7273C51.2323 45.7273 51.8318 45.9667 52.2739 46.3929C52.7159 46.8192 52.9643 47.3972 52.9643 48C52.9643 48.6028 52.7159 49.1808 52.2739 49.6071C51.8318 50.0333 51.2323 50.2727 50.6071 50.2727H36.4643C35.8391 50.2727 35.2396 50.0333 34.7975 49.6071C34.3555 49.1808 34.1071 48.6028 34.1071 48C34.1071 47.3972 34.3555 46.8192 34.7975 46.3929C35.2396 45.9667 35.8391 45.7273 36.4643 45.7273H50.6071ZM50.6071 54.8182C51.2323 54.8182 51.8318 55.0576 52.2739 55.4838C52.7159 55.9101 52.9643 56.4881 52.9643 57.0909C52.9643 57.6937 52.7159 58.2718 52.2739 58.698C51.8318 59.1242 51.2323 59.3636 50.6071 59.3636H36.4643C35.8391 59.3636 35.2396 59.1242 34.7975 58.698C34.3555 58.2718 34.1071 57.6937 34.1071 57.0909C34.1071 56.4881 34.3555 55.9101 34.7975 55.4838C35.2396 55.0576 35.8391 54.8182 36.4643 54.8182H50.6071ZM81.25 32.0909C81.25 29.6798 80.2566 27.3675 78.4884 25.6627C76.7202 23.9578 74.322 23 71.8214 23H34.1071C31.6065 23 29.2083 23.9578 27.4401 25.6627C25.6719 27.3675 24.6786 29.6798 24.6786 32.0909C22.178 32.0909 19.7798 33.0487 18.0116 34.7536C16.2434 36.4585 15.25 38.7708 15.25 41.1818V61.6364C15.25 64.6502 16.4917 67.5406 18.702 69.6717C20.9122 71.8028 23.91 73 27.0357 73H69.4643C72.5901 73 75.5878 71.8028 77.798 69.6717C80.0083 67.5406 81.25 64.6502 81.25 61.6364V32.0909ZM27.0357 61.6364C27.6609 61.6364 28.2604 61.3969 28.7025 60.9707C29.1445 60.5445 29.3929 59.9664 29.3929 59.3636V32.0909C29.3929 30.8854 29.8895 29.7292 30.7736 28.8768C31.6577 28.0243 32.8568 27.5455 34.1071 27.5455H71.8214C73.0717 27.5455 74.2708 28.0243 75.1549 28.8768C76.039 29.7292 76.5357 30.8854 76.5357 32.0909V61.6364C76.5357 63.4447 75.7907 65.1789 74.4645 66.4575C73.1384 67.7362 71.3397 68.4545 69.4643 68.4545H27.0357C25.1603 68.4545 23.3616 67.7362 22.0355 66.4575C20.7093 65.1789 19.9643 63.4447 19.9643 61.6364V41.1818C19.9643 39.9763 20.461 38.8201 21.3451 37.9677C22.2292 37.1153 23.4283 36.6364 24.6786 36.6364V59.3636C24.6786 59.9664 24.9269 60.5445 25.369 60.9707C25.811 61.3969 26.4106 61.6364 27.0357 61.6364Z" fill={videoIconStroke} />
            </svg>
          }
        />
        <OnNews isDashboard={true} />
      </LazySection>

      {/* Sport And Sport - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(sportsCats, "SportsAndSports") && (
          <ModuleBanner moduleName="sports_category" /* categoryId={getFirstCatId(sportsCats, "SportsAndSports")} */ />
        )}
        <SectionHeading
          title={t("sportsAndSportsTitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <path d="M79.1436 33.2812C81.1188 34.9896 82.6244 36.9271 83.6602 39.0938C84.696 41.2604 85.2259 43.5625 85.25 46C85.25 46.7292 85.2259 47.6042 85.1777 48.625C85.1296 49.6458 85.0332 50.75 84.8887 51.9375C84.7441 53.125 84.5153 54.3438 84.2021 55.5938C83.889 56.8438 83.4915 58.0833 83.0098 59.3125C82.2871 61.1042 81.444 62.5625 80.4805 63.6875C79.5169 64.8125 78.5173 65.6979 77.4814 66.3438C76.4456 66.9896 75.3978 67.4271 74.3379 67.6562C73.278 67.8854 72.2904 68 71.375 68C70.5801 68 69.8574 67.8854 69.207 67.6562C68.5566 67.4271 67.9303 67.1146 67.3281 66.7188C66.7259 66.3229 66.1719 65.8958 65.666 65.4375C65.1602 64.9792 64.6423 64.4792 64.1123 63.9375C63.6064 63.4375 63.1126 62.9583 62.6309 62.5C62.1491 62.0417 61.6312 61.6354 61.0771 61.2812C60.5231 60.9271 59.9691 60.625 59.415 60.375C58.861 60.125 58.2106 60 57.4639 60H39.0361C38.3376 60.0208 37.6992 60.1458 37.1211 60.375C36.543 60.6042 35.9769 60.8958 35.4229 61.25C34.8688 61.6042 34.363 62.0208 33.9053 62.5C33.4476 62.9792 32.9417 63.4583 32.3877 63.9375C31.8818 64.4375 31.376 64.9271 30.8701 65.4062C30.3643 65.8854 29.8102 66.3229 29.208 66.7188C28.6058 67.1146 27.9795 67.4167 27.3291 67.625C26.6787 67.8333 25.944 67.9583 25.125 68C24.2096 68 23.222 67.8854 22.1621 67.6562C21.1022 67.4271 20.0544 67 19.0186 66.375C17.9827 65.75 16.9831 64.8646 16.0195 63.7188C15.056 62.5729 14.2129 61.1042 13.4902 59.3125C13.0085 58.1042 12.623 56.875 12.334 55.625C12.0449 54.375 11.8161 53.1458 11.6475 51.9375C11.4788 50.7292 11.3704 49.625 11.3223 48.625C11.2741 47.625 11.25 46.75 11.25 46C11.25 43.5833 11.7679 41.2917 12.8037 39.125C13.8395 36.9583 15.3571 35.0104 17.3564 33.2812C19.3076 31.5729 21.5479 30.2708 24.0771 29.375C26.6064 28.4792 29.2682 28.0208 32.0625 28H64.4375C67.2318 28 69.8815 28.4479 72.3867 29.3438C74.8919 30.2396 77.1442 31.5521 79.1436 33.2812ZM78.6377 58C79.0954 56.8958 79.4567 55.75 79.7217 54.5625C79.9867 53.375 80.1794 52.2396 80.2998 51.1562C80.4202 50.0729 80.5046 49.0729 80.5527 48.1562C80.6009 47.2396 80.625 46.5208 80.625 46C80.625 44.0625 80.2035 42.25 79.3604 40.5625C78.5173 38.875 77.361 37.3958 75.8916 36.125C74.4222 34.8542 72.7119 33.8542 70.7607 33.125C68.8096 32.3958 66.7018 32.0208 64.4375 32H32.0625C29.8223 32 27.7266 32.3646 25.7754 33.0938C23.8242 33.8229 22.1139 34.8229 20.6445 36.0938C19.1751 37.3646 18.0189 38.8438 17.1758 40.5312C16.3327 42.2188 15.8991 44.0417 15.875 46C15.875 46.5417 15.887 47.2604 15.9111 48.1562C15.9352 49.0521 16.0195 50.0417 16.1641 51.125C16.3086 52.2083 16.5133 53.3542 16.7783 54.5625C17.0433 55.7708 17.4046 56.9167 17.8623 58C18.4645 59.5 19.127 60.6562 19.8496 61.4688C20.5723 62.2812 21.2708 62.875 21.9453 63.25C22.6198 63.625 23.2461 63.8438 23.8242 63.9062C24.4023 63.9688 24.8359 64 25.125 64C25.6549 64 26.2331 63.7292 26.8594 63.1875C27.4857 62.6458 28.1602 62.0208 28.8828 61.3125C29.4609 60.7292 30.0752 60.1354 30.7256 59.5312C31.376 58.9271 32.1107 58.3646 32.9297 57.8438C33.7487 57.3229 34.652 56.8958 35.6396 56.5625C36.6273 56.2292 37.7233 56.0417 38.9277 56H57.5723C58.7767 56.0417 59.8727 56.2292 60.8604 56.5625C61.848 56.8958 62.7393 57.3125 63.5342 57.8125C64.3291 58.3125 65.0638 58.875 65.7383 59.5C66.4128 60.125 67.0391 60.7292 67.6172 61.3125C68.3158 62 68.9782 62.6146 69.6045 63.1562C70.2308 63.6979 70.821 63.9792 71.375 64C71.6641 64 72.0856 63.9688 72.6396 63.9062C73.1937 63.8438 73.82 63.625 74.5186 63.25C75.2171 62.875 75.9277 62.2812 76.6504 61.4688C77.373 60.6562 78.0355 59.5 78.6377 58ZM29.75 44H34.375V48H29.75V52H25.125V48H20.5V44H25.125V40H29.75V44ZM71.375 48C72.0254 48 72.6276 48.1042 73.1816 48.3125C73.7357 48.5208 74.2174 48.8021 74.627 49.1562C75.0365 49.5104 75.3737 49.9375 75.6387 50.4375C75.9036 50.9375 76.0241 51.4583 76 52C76 52.5625 75.8796 53.0833 75.6387 53.5625C75.3978 54.0417 75.0726 54.4583 74.6631 54.8125C74.2536 55.1667 73.7598 55.4583 73.1816 55.6875C72.6035 55.9167 72.0013 56.0208 71.375 56C70.7246 56 70.1224 55.8958 69.5684 55.6875C69.0143 55.4792 68.5326 55.1979 68.123 54.8438C67.7135 54.4896 67.3763 54.0625 67.1113 53.5625C66.8464 53.0625 66.7259 52.5417 66.75 52C66.75 51.4375 66.8704 50.9167 67.1113 50.4375C67.3522 49.9583 67.6774 49.5417 68.0869 49.1875C68.4964 48.8333 68.9902 48.5417 69.5684 48.3125C70.1465 48.0833 70.7487 47.9792 71.375 48ZM62.125 40C62.7754 40 63.3776 40.1042 63.9316 40.3125C64.4857 40.5208 64.9674 40.8021 65.377 41.1562C65.7865 41.5104 66.1237 41.9375 66.3887 42.4375C66.6536 42.9375 66.7741 43.4583 66.75 44C66.75 44.5625 66.6296 45.0833 66.3887 45.5625C66.1478 46.0417 65.8226 46.4583 65.4131 46.8125C65.0036 47.1667 64.5098 47.4583 63.9316 47.6875C63.3535 47.9167 62.7513 48.0208 62.125 48C61.4746 48 60.8724 47.8958 60.3184 47.6875C59.7643 47.4792 59.2826 47.1979 58.873 46.8438C58.4635 46.4896 58.1263 46.0625 57.8613 45.5625C57.5964 45.0625 57.4759 44.5417 57.5 44C57.5 43.4375 57.6204 42.9167 57.8613 42.4375C58.1022 41.9583 58.4274 41.5417 58.8369 41.1875C59.2464 40.8333 59.7402 40.5417 60.3184 40.3125C60.8965 40.0833 61.4987 39.9792 62.125 40Z" fill={videoIconStroke} />
            </svg>
          }
        />
        <SportsAndSports isDashboard={true} />
      </LazySection>

      {/* Open Letters - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(letterCats, "OpenLetters") && (
          <ModuleBanner moduleName="disc_category" /* categoryId={getFirstCatId(letterCats, "OpenLetters")} */ />
        )}
        <SectionHeading
          title={t("openLettersTitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <path d="M16.25 72V41.3333L46.0312 21.4792C47.3748 20.5835 49.1252 20.5835 50.4688 21.4792L80.25 41.3333V72C80.25 74.2091 78.4591 76 76.25 76H20.25C18.0409 76 16.25 74.2091 16.25 72Z" stroke={videoIconStroke} strokeWidth="4.57143" />
              <path d="M28.25 48L46.25 58.3924C47.4876 59.1069 49.0124 59.1069 50.25 58.3924L68.2502 48" stroke={videoIconStroke} strokeWidth="4.57143" strokeLinecap="round" />
            </svg>
          }
        />
        <OpenLetters isDashboard={true} />
      </LazySection>

      {/* Tv ProgMax - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(tvCats, "TvProgMax") && (
          <ModuleBanner moduleName="tv_progmax_category" /* categoryId={getFirstCatId(tvCats, "TvProgMax")} */ />
        )}
        <SectionHeading
          title={t("tvProgmaxTitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <path d="M36.5833 79.5555V71.7778H19.5344C17.743 71.7778 16.2483 71.1789 15.0506 69.9811C13.8528 68.7833 13.2526 67.2874 13.25 65.4933V23.6178C13.25 21.8263 13.8502 20.3316 15.0506 19.1339C16.2509 17.9361 17.7443 17.3359 19.5306 17.3333H76.9694C78.7583 17.3333 80.2517 17.9335 81.4494 19.1339C82.6472 20.3342 83.2474 21.8289 83.25 23.6178V65.4972C83.25 67.2861 82.6498 68.7807 81.4494 69.9811C80.2491 71.1815 78.7557 71.7804 76.9694 71.7778H59.9167V79.5555H36.5833ZM19.5344 67.8889H76.9694C77.5657 67.8889 78.1141 67.64 78.6144 67.1422C79.1148 66.6444 79.3637 66.0948 79.3611 65.4933V23.6178C79.3611 23.0189 79.1122 22.4692 78.6144 21.9689C78.1167 21.4685 77.5683 21.2196 76.9694 21.2222H19.5306C18.9343 21.2222 18.3859 21.4711 17.8856 21.9689C17.3852 22.4666 17.1363 23.0163 17.1389 23.6178V65.4972C17.1389 66.0935 17.3878 66.6418 17.8856 67.1422C18.3833 67.6426 18.9317 67.8915 19.5306 67.8889" fill={videoIconStroke} />
            </svg>
          }
        />
        <TvProgMax isDashboard={true} />
      </LazySection>

      {/* Qafi - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(qafiCats, "Qafi") && (
          <ModuleBanner moduleName="qafi_category" /* categoryId={getFirstCatId(qafiCats, "Qafi")} */ />
        )}
        <SectionHeading
          title={t("qATitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <path d="M48.08 68.4C49.27 68.4 50.2764 67.9885 51.0992 67.1657C51.922 66.3429 52.3322 65.3377 52.33 64.15C52.3277 62.9622 51.9174 61.9558 51.0992 61.1308C50.2809 60.3057 49.2745 59.8954 48.08 59.9C46.8854 59.9045 45.8802 60.3159 45.0642 61.1342C44.2482 61.9524 43.8368 62.9577 43.83 64.15C43.8232 65.3422 44.2346 66.3486 45.0642 67.1692C45.8938 67.9897 46.899 68.4 48.08 68.4ZM45.02 55.31H51.31C51.31 53.44 51.523 51.9666 51.9492 50.89C52.3753 49.8133 53.5789 48.34 55.56 46.47C57.0333 44.9966 58.195 43.5936 59.045 42.2608C59.895 40.928 60.32 39.3277 60.32 37.46C60.32 34.2867 59.1583 31.85 56.835 30.15C54.5116 28.45 51.7633 27.6 48.59 27.6C45.36 27.6 42.7397 28.45 40.7292 30.15C38.7187 31.85 37.3156 33.89 36.52 36.27L42.13 38.48C42.4133 37.46 43.0514 36.355 44.0442 35.165C45.037 33.975 46.5522 33.38 48.59 33.38C50.4033 33.38 51.7633 33.8764 52.67 34.8692C53.5766 35.862 54.03 36.9523 54.03 38.14C54.03 39.2733 53.69 40.3364 53.01 41.3292C52.33 42.322 51.48 43.2422 50.46 44.09C47.9666 46.3 46.4366 47.9716 45.87 49.105C45.3033 50.2383 45.02 52.3066 45.02 55.31ZM48.25 81.9999C43.5466 81.9999 39.1267 81.108 34.99 79.3241C30.8533 77.5403 27.255 75.1172 24.195 72.055C21.135 68.9927 18.7131 65.3944 16.9292 61.26C15.1453 57.1256 14.2523 52.7056 14.25 48C14.2477 43.2944 15.1408 38.8744 16.9292 34.74C18.7176 30.6056 21.1395 27.0073 24.195 23.945C27.2505 20.8827 30.8488 18.4608 34.99 16.6792C39.1312 14.8976 43.5512 14.0046 48.25 14C52.9488 13.9955 57.3688 14.8885 61.51 16.6792C65.6512 18.4699 69.2495 20.8918 72.305 23.945C75.3604 26.9982 77.7835 30.5965 79.5742 34.74C81.3648 38.8835 82.2568 43.3034 82.25 48C82.2432 52.6965 81.3501 57.1165 79.5708 61.26C77.7914 65.4034 75.3695 69.0018 72.305 72.055C69.2404 75.1081 65.6421 77.5312 61.51 79.3241C57.3778 81.1171 52.9578 82.009 48.25 81.9999ZM48.25 75.1999C55.8433 75.1999 62.275 72.5649 67.545 67.2949C72.815 62.025 75.45 55.5933 75.45 48C75.45 40.4067 72.815 33.975 67.545 28.705C62.275 23.435 55.8433 20.8 48.25 20.8C40.6567 20.8 34.225 23.435 28.955 28.705C23.685 33.975 21.05 40.4067 21.05 48C21.05 55.5933 23.685 62.025 28.955 67.2949C34.225 72.5649 40.6567 75.1999 48.25 75.1999Z" fill={videoIconStroke} />
            </svg>
          }
        />
        <Qafi isDashboard={true} />
      </LazySection>

      {/* Learning And Hobbies - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(learningCats, "LearningAndHobbies") && (
          <ModuleBanner moduleName="learning_hobbies_category" /* categoryId={getFirstCatId(learningCats, "LearningAndHobbies")} */ />
        )}
        <SectionHeading
          title={t("learningAndHobbiesTitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <path d="M25.4639 17.2741H74.833V78.7263H25.4639C23.3667 78.726 21.667 77.0256 21.667 74.9284V21.071C21.6672 18.9739 23.3668 17.2743 25.4639 17.2741Z" stroke={videoIconStroke} strokeWidth="4.83333" />
              <rect x="28.9166" y="64.5714" width="40.745" height="6.21429" fill={videoIconStroke} />
              <rect x="38.5834" y="29.3574" width="30.4017" height="4.14286" fill={videoIconStroke} />
              <rect x="38.5834" y="35.5711" width="30.4017" height="4.14286" fill={videoIconStroke} />
            </svg>
          }
        />
        <LearningAndHobbies isDashboard={true} />
      </LazySection>

      {/* Kid Vids - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(kidCats, "KidVids") && (
          <ModuleBanner moduleName="kid_vids_category" /* categoryId={getFirstCatId(kidCats, "KidVids")} */ />
        )}
        <SectionHeading
          title={t("kidVidsTitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <g>
                <circle cx="48" cy="30" r="7" stroke={videoIconStroke} strokeWidth="4.5" fill="none" />
                <path d="M48 36 L48 52" stroke={videoIconStroke} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d="M36 44 L48 38 L60 44" stroke={videoIconStroke} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d="M42 60 L48 52 L54 60" stroke={videoIconStroke} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </g>
            </svg>
          }
        />
        <KidVids isDashboard={true} />
      </LazySection>

      {/* Fan Star Zone - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(fanStarCats, "FanStarZone") && (
          <ModuleBanner moduleName="fan_star_category" /* categoryId={getFirstCatId(fanStarCats, "FanStarZone")} */ />
        )}
        <SectionHeading
          title={t("fanStarZoneTitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <path d="M66.5833 75.0349C66.5833 68.9593 58.3737 64.0349 48.25 64.0349C38.1263 64.0349 29.9167 68.9593 29.9167 75.0349M81.25 64.0349C81.25 59.5249 76.7253 55.6493 70.25 53.9516M15.25 64.0349C15.25 59.5249 19.7747 55.6493 26.25 53.9516M70.25 39.2336C71.3363 38.2733 72.222 37.1077 72.8562 35.8038C73.4904 34.4999 73.8606 33.0836 73.9455 31.6361C74.0303 30.1887 73.8282 28.7388 73.3507 27.3697C72.8732 26.0007 72.1298 24.7395 71.1631 23.6589C70.1965 22.5782 69.0257 21.6992 67.7182 21.0726C66.4107 20.446 64.9922 20.0841 63.5443 20.0076C62.0964 19.9312 60.6477 20.1417 59.2814 20.6272C57.9152 21.1126 56.6584 21.8634 55.5833 22.8363M26.25 39.2336C24.0951 37.2835 22.7995 34.5598 22.6463 31.6575C22.493 28.7553 23.4946 25.9103 25.4322 23.7441C27.3697 21.5779 30.0859 20.2665 32.9872 20.0964C35.8885 19.9263 38.7392 20.9113 40.9167 22.8363M48.25 53.0349C45.3326 53.0349 42.5347 51.876 40.4718 49.8131C38.4089 47.7502 37.25 44.9523 37.25 42.0349C37.25 39.1175 38.4089 36.3197 40.4718 34.2568C42.5347 32.1939 45.3326 31.0349 48.25 31.0349C51.1674 31.0349 53.9653 32.1939 56.0282 34.2568C58.0911 36.3197 59.25 39.1175 59.25 42.0349C59.25 44.9523 58.0911 47.7502 56.0282 49.8131C53.9653 51.876 51.1674 53.0349 48.25 53.0349Z" stroke={videoIconStroke} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <FanStarZone isDashboard={true} />
      </LazySection>

      {/* Cinematic - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(cinematicCats, "Cinematic") && (
          <ModuleBanner moduleName="cinematics_category" /* categoryId={getFirstCatId(cinematicCats, "Cinematic")} */ />
        )}
        <SectionHeading
          title={t("cinematicTitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <path d="M13.25 15V80H16.3843V74.9475H24.3943V80H72.1057V74.9475H80.1157V80H83.25V15H80.1157V20.0525H72.1057V15H68.9714V23.1933H48.25H27.5286V15H24.3943V20.0525H16.3843V15H13.25ZM16.3843 22.5105H24.3943V28.792H16.3843V22.5105ZM72.1057 22.5105H80.1157V28.792H72.1057V22.5105ZM27.5286 28.1092H68.9714V49.4118H27.5286V28.1092ZM16.3843 31.25H24.3943V37.5315H16.3843V31.25ZM72.1057 31.25H80.1157V37.5315H72.1057V31.25ZM16.3843 39.9895H24.3943V46.271H16.3843V39.9895ZM72.1057 39.9895H80.1157V46.271H72.1057V39.9895ZM16.3843 48.729H24.3943V55.0105H16.3843V48.729ZM72.1057 48.729H80.1157V55.0105H72.1057V48.729ZM27.5286 54.3277H68.9714V75.6303H27.5286V54.3277ZM16.3843 57.4685H24.3943V63.75H16.3843V57.4685ZM72.1057 57.4685H80.1157V63.75H72.1057V57.4685ZM16.3843 66.208H24.3943V72.4895H16.3843V66.208ZM72.1057 66.208H80.1157V72.4895H72.1057V66.208Z" fill={videoIconStroke} />
            </svg>
          }
        />
        <Cinematic isDashboard={true} />
      </LazySection>

      {/* Ebic - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(ebicCats, "Ebic") && (
          <ModuleBanner moduleName="gebc_category" /* categoryId={getFirstCatId(ebicCats, "Ebic")} */ />
        )}
        <SectionHeading
          title={t("ebicTitle")}
          textColorClass={textColor}
          icon={
            <svg width="64" height="64" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="92" height="92" rx="6" fill="currentColor" />
              <rect x="2" y="2" width="92" height="92" rx="6" stroke={videoIconStroke} strokeWidth="4" />
              <path d="M48.25 81.5C67.0277 81.5 82.25 66.2777 82.25 47.5C82.25 28.7223 67.0277 13.5 48.25 13.5C29.4723 13.5 14.25 28.7223 14.25 47.5C14.25 66.2777 29.4723 81.5 48.25 81.5Z" stroke={videoIconStroke} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M37.223 42.9048C39.7605 42.9048 41.8176 40.8477 41.8176 38.3102C41.8176 35.7726 39.7605 33.7156 37.223 33.7156C34.6855 33.7156 32.6284 35.7726 32.6284 38.3102C32.6284 40.8477 34.6855 42.9048 37.223 42.9048Z" fill={videoIconStroke} />
              <path d="M59.277 42.9048C61.8146 42.9048 63.8716 40.8477 63.8716 38.3102C63.8716 35.7726 61.8146 33.7156 59.277 33.7156C56.7395 33.7156 54.6824 35.7726 54.6824 38.3102C54.6824 40.8477 56.7395 42.9048 59.277 42.9048Z" fill={videoIconStroke} />
              <path d="M60.9826 55.7699C59.6921 58.0048 57.8361 59.8607 55.6011 61.151C53.3661 62.4413 50.8308 63.1206 48.2501 63.1206C45.6693 63.1206 43.134 62.4413 40.899 61.151C38.664 59.8607 36.808 58.0048 35.5175 55.7699" stroke={videoIconStroke} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <Ebic isDashboard={true} />
      </LazySection>

      {/* Mondo Market - Lazy loaded on scroll */}
      <LazySection minHeight="320px">
        {!isPremium && getFirstCatId(mondoCats, "MondoMarket") && (
          <ModuleBanner moduleName="item_category" /* categoryId={getFirstCatId(mondoCats, "MondoMarket")} */ />
        )}
        <SectionHeading
          title={t("mondoMarketTitle")}
          textColorClass={textColor}
          icon={<img src={mondoMarketIcon} alt="Mondo Market" />}
        />
        <MondoMarket isDashboard={true} />
      </LazySection>
    </div>
  );
};

export default Home;

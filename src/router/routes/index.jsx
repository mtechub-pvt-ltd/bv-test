import React, { lazy } from "react";
import Home from "../../views/Home";

import { Navigate, useParams } from "react-router-dom";

const PostModuleRedirect = () => {
  const { module } = useParams();
  const target = module ? `/${module}` : "/";
  return <Navigate to={target} replace />;
};

// Lazy-loaded route views for code-splitting
const Cinematic = lazy(() => import("../../views/Cinematic"));
const FanStarZone = lazy(() => import("../../views/FanStarZone"));
const KidVids = lazy(() => import("../../views/KidVids"));
const MondoMarket = lazy(() => import("../../views/MondoMarket"));
const PicTours = lazy(() => import("../../views/PicTours"));
const VideoMania = lazy(() => import("../../views/VideoMania"));
const MassApp = lazy(() => import("../../views/MassApp"));
const GenericPostDetail = lazy(() => import("../../views/PostDetailPage"));
const TvProgMax = lazy(() => import("../../views/TvProgMax"));
const LearningAndHobbies = lazy(() => import("../../views/LearningAndHobbies"));
const SportsAndSports = lazy(() => import("../../views/SportsAndSports"));
const OnNews = lazy(() => import("../../views/OnNews"));
const Qafi = lazy(() => import("../../views/Qafi"));
const Ebic = lazy(() => import("../../views/Ebic"));
const OpenLetters = lazy(() => import("../../views/OpenLetters"));
const ContactUs = lazy(() => import("../../views/ContactUs"));
const Profile = lazy(() => import("../../views/Profile"));
const PrivacyPolicy = lazy(() => import("../../views/PrivacyPolicy"));
const TermsConditions = lazy(() => import("../../views/TermsConditions"));
const Ads = lazy(() => import("../../views/Ads"));
const Chat = lazy(() => import("../../views/Chat"));
const LiveStream = lazy(() => import("../../views/LiveStream"));
const StreamList = lazy(() => import("../../views/StreamList"));
const CreatorAnalytics = lazy(() => import("../../views/CreatorAnalytics"));
const Leaderboard = lazy(() => import("../../views/Leaderboard"));
const VideoPlayer = lazy(() => import("../../views/VideoPlayer"));

export default [
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/leaderboard",
    element: <Leaderboard />,
  },
  {
    path: "/profile/analytics",
    element: <CreatorAnalytics />,
  },
  {
    path: "/profile/:userId?",
    element: <Profile />,
  },
  {
    path: "/chat/:userId?",
    element: <Chat />,
  },
  {
    path: "/live-stream/:channelName?",
    element: <LiveStream />,
  },
  {
    path: "/streams",
    element: <StreamList />,
  },
  {
    path: "/play",
    element: <VideoPlayer />,
  },
  {
    path: "/video-mania",
    element: <VideoMania />,
  },
  {
    path: "/mass-app",
    element: <MassApp />,
  },
  {
    path: "/post/:module/:id",
    element: <GenericPostDetail />,
  },
  {
    path: "/post/:module",
    element: <PostModuleRedirect />,
  },
  {
    path: "/post/:module/",
    element: <PostModuleRedirect />,
  },
  {
    path: "/pic-tours",
    element: <PicTours />,
  },
  {
    path: "/mondo-market",
    element: <MondoMarket />,
  },
  {
    path: "/cinematic",
    element: <Cinematic />,
  },
  {
    path: "/fan-star-zone",
    element: <FanStarZone />,
  },
  {
    path: "/kid-vids",
    element: <KidVids />,
  },
  {
    path: "/tv-progmax",
    element: <TvProgMax />,
  },
  {
    path: "/learning-and-hobbies",
    element: <LearningAndHobbies />,
  },
  {
    path: "/sports-&-sports",
    element: <SportsAndSports />,
  },
  {
    path: "/on-news",
    element: <OnNews />,
  },
  {
    path: "/qafi",
    element: <Qafi />,
  },
  {
    path: "/ebic",
    element: <Ebic />,
  },
  {
    path: "/open-letters",
    element: <OpenLetters />,
  },
  {
    path: "/privacy-policy",
    element: <PrivacyPolicy />,
  },
  {
    path: "/terms-and-conditions",
    element: <TermsConditions />,
  },
  {
    path: "/contact",
    element: <ContactUs />,
  },
  {
    path: "/ads",
    element: <Ads />,
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
];

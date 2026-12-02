import {
  FaTachometerAlt,
  FaVideo,
  FaImage,
  FaNewspaper,
  FaGamepad,
  FaEnvelopeOpen,
  FaQuestionCircle,
  FaBook,
  FaFileAlt,
  FaLock,
  FaFileContract,
  FaPhone,
  FaChild,
  FaUsers,
  FaFilm,
  FaSmile,
  FaStore,
  FaAd,
  FaAppStore,
  FaBroadcastTower,
  FaTrophy,
} from "react-icons/fa";

const FilledTv = ({ size = 22, className = "" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    className={className}
  >
    <rect x="2" y="4" width="20" height="14" rx="2" />
    <path d="M8 20h8v2H8z" />
  </svg>
);

const FileLockIcon = ({ size = 22, className = "" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
  >
    <g>
      <path fill="currentColor" d="M14 2H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
      <path fill="currentColor" d="M13 3.5V9a1 1 0 0 0 1 1h5.5L13 3.5z" />
      <rect x="2.8" y="12" width="4.5" height="4.5" rx="0.9" fill="#fff" />
      <path fill="#fff" d="M4.8 13.5a1.2 1.2 0 0 0-1.2 1.2V15h2.4v-.3A1.2 1.2 0 0 0 4.8 13.5z" />
    </g>
  </svg>
);

export default [
  {
    id: "home",
    titleKey: "dashboard",
    path: "/",
    icon: <FaTachometerAlt size={22} />,
  },
  {
    id: "streams",
    titleKey: "streams",
    path: "/streams",
    icon: <FaBroadcastTower size={22} />,
  },

  {
    id: "video-mania",
    titleKey: "videoMania",
    path: "/video-mania",
    icon: <FaVideo size={22} />,
  },
  {
    id: "pic-tours",
    titleKey: "picTours",
    path: "/pic-tours",
    icon: <FaImage size={22} />,
  },
  {
    id: "onnews",
    titleKey: "onNews",
    path: "/on-news",
    icon: <FaNewspaper size={22} />,
  },
  {
    id: "sportsandsports",
    titleKey: "sportsAndSports",
    path: "/sports-&-sports",
    icon: <FaGamepad size={22} />,
  },
  {
    id: "openletters",
    titleKey: "openLetters",
    path: "/open-letters",
    icon: <FaEnvelopeOpen size={22} />,
  },
  {
    id: "tvprogmax",
    titleKey: "tvProgmax",
    path: "/tv-progmax",
    icon: <FilledTv size={22} />,
  },
  {
    id: "qafi",
    titleKey: "qafi",
    path: "/qafi",
    icon: <FaQuestionCircle size={22} />,
  },
  {
    id: "learningandhobbies",
    titleKey: "learningAndHobbies",
    path: "/learning-and-hobbies",
    icon: <FaBook size={22} />,
  },
  {
    id: "kidvids",
    titleKey: "kidVids",
    path: "/kid-vids",
    icon: <FaChild size={22} />,
  },
  {
    id: "fanstarzone",
    titleKey: "fanStarZone",
    path: "/fan-star-zone",
    icon: <FaUsers size={22} />,
  },
  {
    id: "cinematic",
    titleKey: "cinematic",
    path: "/cinematic",
    icon: <FaFilm size={22} />,
  },
  {
    id: "ebic",
    titleKey: "ebic",
    path: "/ebic",
    icon: <FaSmile size={22} />,
  },
  {
    id: "mondo-market",
    titleKey: "mondoMarket",
    path: "/mondo-market",
    icon: <FaStore size={22} />,
  },
  // {
  //   id: "mass-apps",
  //   titleKey: "massApp",
  //   path: "/mass-app",
  //   icon: <FaAppStore size={22} />,
  // },
  {
    id: "privacy",
    titleKey: "privacyPolicy",
    path: "/privacy-policy",
    icon: <FaFileAlt size={22} />,
  },
  {
    id: "contact",
    titleKey: "contactUs",
    path: "/contact",
    icon: <FaPhone size={22} />,
  },
  {
    id: "terms",
    titleKey: "termsAndConditions",
    path: "/terms-and-conditions",
    icon: <FaFileContract size={22} />,
  },
  {
    id: "ads",
    titleKey: "bannerAdvertisement",
    path: "/ads",
    icon: <FaAd size={22} />,
  },
];

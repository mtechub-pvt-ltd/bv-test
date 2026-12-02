import React from "react";
import { useLocation, Navigate, useNavigate } from "react-router-dom";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import extractCaptionUrl from "../../utils/common/extractCaptionUrl";
import CustomVideoPlayer from "../../components/ui/CustomVideoPlayer";
import { FaArrowLeft } from "react-icons/fa";

export default function VideoPlayer() {
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  const videoUrl = searchParams.get("url");

  if (!videoUrl) {
    return <Navigate to="/" />;
  }

  const resolvedUrl = resolveMediaUrl(videoUrl);
  const detectedCaption = searchParams.get("caption") || searchParams.get("caption_url") || extractCaptionUrl(videoUrl);

  return (
    <div className="w-full h-screen bg-black relative flex items-center justify-center">
      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="absolute top-4 left-4 z-40 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-105 border border-white/10 shadow-xl"
        title="Go Back"
      >
        <FaArrowLeft />
      </button>

      <div className="w-full h-full flex items-center justify-center">
        <CustomVideoPlayer
          src={resolvedUrl}
          captions={detectedCaption ? [{ src: resolveMediaUrl(detectedCaption), srclang: "en", label: "English" }] : []}
          autoPlay
          className="w-full h-full"
          videoClassName="w-full h-full object-cover"
          hideCast
        />
      </div>
    </div>
  );
}

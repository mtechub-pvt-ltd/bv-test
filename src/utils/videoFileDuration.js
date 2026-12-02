export function getVideoDurationFromFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file provided"));
      return;
    }
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";

    const cleanup = () => {
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("error", onError);
      try {
        URL.revokeObjectURL(url);
      } catch {
        /* ignore */
      }
    };

    const onLoaded = () => {
      const duration = Number(video.duration);
      cleanup();
      if (Number.isFinite(duration) && duration >= 0) {
        resolve(duration);
      } else {
        reject(new Error("Could not read video duration"));
      }
    };

    const onError = () => {
      cleanup();
      reject(new Error("Could not read video metadata"));
    };

    video.addEventListener("loadedmetadata", onLoaded);
    video.addEventListener("error", onError);
    video.src = url;
  });
}

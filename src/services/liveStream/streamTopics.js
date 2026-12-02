const STREAM_TOPICS_KEY = "wg_live_stream_topics";

const readTopics = () => {
  try {
    const raw = localStorage.getItem(STREAM_TOPICS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
};

const writeTopics = (topics) => {
  try {
    localStorage.setItem(STREAM_TOPICS_KEY, JSON.stringify(topics));
  } catch (error) {
    // ignore storage write failures
  }
};

export const getLiveStreamTopics = () => readTopics();

export const upsertLiveStreamTopic = ({
  channelName,
  topic,
  hostId,
  hostName,
  hostImage,
}) => {
  if (!channelName) return;
  const all = readTopics();
  const now = new Date().toISOString();
  const cleanedTopic = String(topic || "").trim() || "Untitled Stream";

  const next = all.filter((item) => item.channelName !== channelName);
  next.unshift({
    channelName,
    topic: cleanedTopic,
    hostId: hostId || null,
    hostName: hostName || "Host",
    hostImage: hostImage || null,
    updatedAt: now,
  });

  // keep only latest 100 entries
  writeTopics(next.slice(0, 100));
};

import { client } from "../../configs/client";

export const fetchAgoraRtcToken = async ({ token, channelName, role, uid }) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await client.post(
    "/agora/token",
    { channelName, role, uid },
    { headers }
  );
  return data;
};

export const notifyLiveStarted = async ({ token, sender_id, channelName }) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await client.post(
    "/agora/notify-live",
    { sender_id, channelName },
    { headers }
  );
  return data;
};

export const joinLivePresence = async ({ token, channelName, userId }) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await client.post(
    "/agora/presence/join",
    { channelName, userId },
    { headers }
  );
  return data;
};

export const leaveLivePresence = async ({ token, channelName, userId }) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await client.post(
    "/agora/presence/leave",
    { channelName, userId },
    { headers }
  );
  return data;
};

export const getLivePresence = async ({ token, channelName }) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await client.get(
    `/agora/presence/${encodeURIComponent(channelName)}`,
    { headers }
  );
  return data;
};

export const registerLivePushToken = async ({ token, pushToken, platform = "web" }) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await client.post(
    "/agora/push/register",
    { pushToken, platform },
    { headers }
  );
  return data;
};

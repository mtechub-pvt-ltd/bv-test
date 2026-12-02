import { client } from "../../configs/client";

export const fetchCreatorAnalyticsSummary = async ({ token, days = 30 }) => {
  const { data } = await client.get(`/user/creator-analytics/summary?days=${days}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
};

export const fetchCreatorAnalyticsPosts = async ({
  token,
  days = 30,
  module = "all",
  limit = 20,
  offset = 0,
}) => {
  const { data } = await client.get(
    `/user/creator-analytics/posts?days=${days}&module=${module}&limit=${limit}&offset=${offset}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return data;
};

export const fetchCreatorPostAnalytics = async ({ token, module, postId, days = 30 }) => {
  const { data } = await client.get(
    `/user/creator-analytics/posts/${module}/${postId}?days=${days}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return data;
};

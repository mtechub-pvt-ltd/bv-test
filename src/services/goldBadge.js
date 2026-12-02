import { client } from "../configs/client";

export const fetchGoldBadgeStatus = async ({ token }) => {
  const { data } = await client.get("/user/gold-badge/status", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data?.result || data;
};

export const submitGoldBadgeApplication = async ({ token, payload }) => {
  const { data } = await client.post("/user/gold-badge/apply", payload, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
};

import { client } from "../../configs/client";

export const getPolicy = async () => {
  const res = await client.get(`/policy/get`);
  return res.data;
};

export const getPolicyComments = async ({ token, payload }) => {
  const id = payload?.item_id || payload?.id || "policy";
  const { data } = await client.get(`/policy/comments/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
};

export const addPolicyComment = async ({ token, payload }) => {
  const body = {
    policy_id: payload?.item_id || payload?.id || "policy",
    user_id: payload?.user_id,
    comment: payload?.comment,
  };
  const { data } = await client.post(`/policy/comment`, body, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
};

export default { getPolicy, getPolicyComments, addPolicyComment };

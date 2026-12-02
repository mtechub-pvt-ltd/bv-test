import { client } from "../../configs/client";

export const getTerms = async () => {
  const res = await client.get(`/terms/get`);
  return res.data;
};

export const getTermsComments = async ({ token, payload }) => {
  const id = payload?.item_id || payload?.id || "terms";
  const { data } = await client.get(`/terms/comments/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
};

export const addTermsComment = async ({ token, payload }) => {
  const body = {
    terms_id: payload?.item_id || payload?.id || "terms",
    user_id: payload?.user_id,
    comment: payload?.comment,
  };
  const { data } = await client.post(`/terms/comment`, body, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
};

export default { getTerms, getTermsComments, addTermsComment };

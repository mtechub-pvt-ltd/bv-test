import { client } from "../../configs/client";

export const createContactMessage = async (payload) => {
  // payload should be { fullname, email_address, message }
  const res = await client.post(`/contact/createMessage`, payload);
  return res.data;
};

export default { createContactMessage };

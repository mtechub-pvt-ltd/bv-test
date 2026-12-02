// Decouples the axios client from the redux store (avoids a circular import).
// The store registers its handlers via configureAuthBridge().
let tokenGetter = () => null;
let unauthorizedHandler = () => {};

export const configureAuthBridge = ({ getToken, onUnauthorized } = {}) => {
  if (typeof getToken === "function") tokenGetter = getToken;
  if (typeof onUnauthorized === "function") unauthorizedHandler = onUnauthorized;
};

export const getAuthToken = () => {
  try {
    return tokenGetter();
  } catch {
    return null;
  }
};

export const notifyUnauthorized = () => {
  try {
    unauthorizedHandler();
  } catch {
    /* ignore */
  }
};

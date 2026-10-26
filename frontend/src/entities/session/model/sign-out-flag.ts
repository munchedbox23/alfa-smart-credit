let signedOutByUser = false;

export const wasSignedOutByUser = () => signedOutByUser;

export const setSignedOutByUser = (value: boolean) => {
  signedOutByUser = value;
};

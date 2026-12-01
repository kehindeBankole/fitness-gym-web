// The one-time password a new staff member just signed in with. Memory only, never stored:
// POST /me/password needs it as currentPassword on the forced "Set your password" screen.
let oneTime: string | null = null;

export const rememberOneTimePassword = (password: string) => {
  oneTime = password;
};
export const oneTimePassword = () => oneTime;
export const forgetOneTimePassword = () => {
  oneTime = null;
};

export const awsPortal = false;
export const uploadLimitMB = 5;

export function afterSignOut() {
  location.assign('/signout-with-chatgpt?return_to=/');
}

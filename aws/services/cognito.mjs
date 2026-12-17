import {
  CognitoIdentityProviderClient,
  AdminGetUserCommand,
  AdminDeleteUserCommand,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  GetUserCommand,
  ResendConfirmationCodeCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { fail as reject } from '../../app/api/portal/http';
const pool = new CognitoIdentityProviderClient({});
const ClientId = process.env.CLIENT;
async function cognito(command) {
  try {
    return await pool.send(command);
  } catch (e) {
    if (e.name === 'UsernameExistsException')
      reject('This account already exists. Sign in or request a new verification code.', 409);
    if (e.name === 'UserNotConfirmedException')
      reject('Confirm your email. Use the verification link on the sign-in form.', 403);
    if (e.name === 'InvalidPasswordException')
      reject('Use 12 or more characters with upper and lowercase letters, a number and a symbol.');
    if (['NotAuthorizedException', 'UserNotFoundException'].includes(e.name))
      reject('Check your email and password.', 401);
    if (['CodeMismatchException', 'ExpiredCodeException'].includes(e.name))
      reject('Check the verification code or request another.');
    if (['LimitExceededException', 'TooManyRequestsException'].includes(e.name))
      reject('Try again later. The request limit was reached.', 429);
    reject('Account service unavailable. Check the email and try again.', 503);
  }
}
export const identity = {
  async deleteIdentity(subject, email) {
    const target = { UserPoolId: process.env.POOL_ID, Username: subject };
    try {
      const user = await pool.send(new AdminGetUserCommand(target));
      const attrs = Object.fromEntries(user.UserAttributes.map(a => [a.Name, a.Value]));
      if (attrs.sub !== subject || attrs.email?.toLowerCase() !== email || user.Username !== subject)
        reject('Cognito identity mismatch. No account was deleted.', 409);
      await pool.send(new AdminDeleteUserCommand(target));
    } catch (e) {
      if (e.name === 'UserNotFoundException') return;
      if (e.code === 409) throw e;
      reject('Cognito deletion could not be verified. Refresh and retry from Removed members.', 503);
    }
  },
  signup(Username, Password, name) {
    return cognito(
      new SignUpCommand({
        ClientId,
        Username,
        Password,
        UserAttributes: [
          { Name: 'email', Value: Username },
          { Name: 'name', Value: name },
        ],
      }),
    );
  },
  confirm(Username, ConfirmationCode) {
    return cognito(new ConfirmSignUpCommand({ ClientId, Username, ConfirmationCode }));
  },
  resend(Username) {
    return cognito(new ResendConfirmationCodeCommand({ ClientId, Username }));
  },
  async signin(USERNAME, PASSWORD) {
    const r = await cognito(
      new InitiateAuthCommand({
        ClientId,
        AuthFlow: 'USER_PASSWORD_AUTH',
        AuthParameters: { USERNAME, PASSWORD },
      }),
    );
    if (!r.AuthenticationResult?.AccessToken) reject('Unable to complete sign-in.', 401);
    const u = await cognito(new GetUserCommand({ AccessToken: r.AuthenticationResult.AccessToken }));
    const attrs = Object.fromEntries(u.UserAttributes.map((a) => [a.Name, a.Value]));
    return { ...attrs, verified: attrs.email_verified === 'true' };
  },
};

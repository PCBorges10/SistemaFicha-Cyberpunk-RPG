import type { UserSignupEvent } from "@netlify/functions";

/**
 * Netlify Identity event handler.
 * Automatically assigns the default "player" role to every newly registered user
 * in appMetadata (which cannot be edited by the client).
 *
 * Note: Role changes (via signup or the Netlify Dashboard) take effect on the
 * user's next login or token refresh (refreshSession()), not mid-session.
 */
export default {
  userSignup(event: UserSignupEvent) {
    const existingRoles = Array.isArray(event.user.appMetadata?.roles)
      ? event.user.appMetadata.roles
      : [];

    const roles = existingRoles.length > 0 ? existingRoles : ["player"];

    return {
      user: {
        ...event.user,
        appMetadata: {
          ...event.user.appMetadata,
          roles,
        },
      },
    };
  },
};

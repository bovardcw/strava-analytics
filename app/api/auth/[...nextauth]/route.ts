import NextAuth, { AuthOptions } from "next-auth";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export const authOptions: AuthOptions = {
  providers: [
    {
      id: "strava",
      name: "Strava",
      type: "oauth",
      authorization: {
        url: "https://www.strava.com/oauth/authorize",
        params: {
          scope: "read,activity:read_all",
          response_type: "code",
          approval_prompt: "auto",
        },
      },
      token: "https://www.strava.com/oauth/token",
      userinfo: "https://www.strava.com/api/v3/athlete",
      profile(profile) {
        return {
          id: String(profile.id),
          name: `${profile.firstname} ${profile.lastname}`,
          email: (profile.email as string) ?? null,
          image: (profile.profile_medium as string) ?? null,
        };
      },
      clientId: process.env.STRAVA_CLIENT_ID,
      clientSecret: process.env.STRAVA_CLIENT_SECRET,
    },
  ],

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async signIn({ user, account }) {
      if (!account || account.provider !== "strava") return true;

      const { error } = await supabase.from("athletes").upsert(
        {
          strava_id: user.id,
          name: user.name,
          access_token: account.access_token,
          refresh_token: account.refresh_token,
          token_expires_at: account.expires_at,
        },
        { onConflict: "strava_id" }
      );

      if (error) {
        console.error("Supabase upsert error:", error.message);
        return false;
      }

      return true;
    },

    async jwt({ token, account, user }) {
      // Runs on initial sign-in; persist tokens into the JWT
      if (account && user) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt = account.expires_at;
        token.stravaId = user.id;
      }
      return token;
    },

    async session({ session, token }) {
      session.accessToken = token.accessToken as string;
      session.stravaId = token.stravaId as string;
      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };

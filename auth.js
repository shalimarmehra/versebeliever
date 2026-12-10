import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

const googleAuthEnabled = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true";
const googleClientId = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID || "";
const googleClientSecret = process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET || "";
const authSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "";
const googleConfigured = Boolean(googleAuthEnabled && googleClientId && googleClientSecret);

export function getAuthConfigStatus() {
  return {
    googleEnabled: googleAuthEnabled,
    googleConfigured,
    hasSecret: Boolean(authSecret),
  };
}

const providers = googleConfigured
  ? [
      Google({
        clientId: googleClientId,
        clientSecret: googleClientSecret,
        authorization: {
          params: {
            prompt: "select_account",
          },
        },
      }),
    ]
  : [];

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  trustHost: true,
  secret: authSecret || (!googleConfigured ? "versebeliever-guest-preview-secret" : undefined),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account?.providerAccountId) {
        token.userId = account.providerAccountId;
      } else if (profile?.sub) {
        token.userId = profile.sub;
      } else if (!token.userId && token.sub) {
        token.userId = token.sub;
      }
      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        session.user.id = String(token.userId || token.sub || session.user.email || "");
      }
      return session;
    },
  },
});

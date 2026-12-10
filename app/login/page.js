import { getAuthConfigStatus } from "@/auth";
import LoginClient from "@/components/auth/LoginClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign in with Google | VerseBeliever",
  description:
    "Sign in with Google to save and sync your Liked Moments, bookmarks, notes, prayers, and Scripture reading progress.",
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const { googleEnabled, googleConfigured } = getAuthConfigStatus();

  const callbackUrl = typeof params?.callbackUrl === "string" ? params.callbackUrl : "/moments";
  const authError = typeof params?.error === "string" ? params.error : null;

  return (
    <LoginClient
      googleEnabled={googleEnabled}
      googleConfigured={googleConfigured}
      callbackUrl={callbackUrl}
      authError={authError}
    />
  );
}

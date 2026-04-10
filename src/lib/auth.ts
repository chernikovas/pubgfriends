import type { NextAuthOptions } from "next-auth";
import Discord from "next-auth/providers/discord";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  providers: [
    Discord({
      clientId: process.env.AUTH_DISCORD_ID ?? "",
      clientSecret: process.env.AUTH_DISCORD_SECRET ?? "",
    }),
  ],
};

type SessionUser = {
  name?: string | null;
  email?: string | null;
};

export function resolveSessionUserName(user?: SessionUser | null): string | null {
  const name = user?.name?.trim();
  if (name) return name;

  const emailPrefix = user?.email?.split("@")[0]?.trim();
  if (emailPrefix) return emailPrefix;

  return null;
}

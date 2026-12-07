// Shared list of permissions, safe to import in client components.
export const PERMISSIONS = [
  ["users", "Users"], ["listings", "Listings"], ["reports", "Reports"], ["verifications", "Verification requests"],
  ["payments", "Payments"], ["content", "Landing page content"], ["settings", "Settings"], ["team", "Admins and moderators"],
] as const;

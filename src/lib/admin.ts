// The admin manages usernames and changes cover links for everyone.
// The admin is a username, and usernames have no sign-in, so this check only decides what the app shows.
// The Firestore rules can't enforce it; see firestore.rules.
export const ADMIN_NAME = "lionsibi";

export const isAdminName = (name: string | undefined | null) => (name ?? "").toLowerCase() === ADMIN_NAME;

import { apiGet, apiRequest } from "./client";

export type Profile = { fullName: string; storeName: string; email: string; photo: string };

export async function requestProfile(signal: AbortSignal, changes?: Profile): Promise<Profile> {
  const value = await apiRequest<unknown>("/api/v1/auth/profile",
    changes ? { method: "PUT", body: JSON.stringify(changes), signal } : { signal });
  if (!value || typeof value !== "object" ||
      !("fullName" in value) || typeof value.fullName !== "string" ||
      !("storeName" in value) || typeof value.storeName !== "string" ||
      !("email" in value) || typeof value.email !== "string" ||
      !("photo" in value) || typeof value.photo !== "string" ||
      (value.photo && !value.photo.startsWith("data:image/jpeg;base64,"))) {
    throw new Error("Invalid account profile");
  }
  return { fullName: value.fullName, storeName: value.storeName, email: value.email, photo: value.photo };
}

export function changePassword(currentPassword: string, newPassword: string, signal: AbortSignal) {
  return apiRequest<void>("/api/v1/auth/password", {
    method: "PUT", body: JSON.stringify({ currentPassword, newPassword }), signal,
  });
}

export async function readSession(signal: AbortSignal): Promise<string> {
  const user = await apiGet<unknown>("/api/v1/auth/session", signal);
  if (!user || typeof user !== "object" || !("username" in user) ||
      typeof user.username !== "string" || !user.username.trim()) {
    throw new Error("Invalid session response");
  }
  return user.username;
}

type Credentials = { username: string; password: string };
type Registration = Credentials & { fullName: string; storeName: string; updates: boolean };

export async function startSession(input: Credentials | Registration, signal: AbortSignal) {
  const action = "fullName" in input ? "register" : "login";
  await apiRequest<unknown>(`/api/v1/auth/${action}`, {
    method: "POST",
    body: JSON.stringify(input),
    signal,
  });
  // Confirm that the browser can use the session cookie before showing success.
  return readSession(signal);
}

export async function signOut(signal: AbortSignal) {
  await apiRequest<void>("/api/v1/auth/logout", { method: "POST", body: "{}", signal });
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("chops-session");
    channel.postMessage("logout");
    channel.close();
  }
}

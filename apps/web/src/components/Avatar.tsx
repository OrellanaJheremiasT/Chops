import type { Profile } from "../api/session";

export default function Avatar({ profile }: { profile: Profile }) {
  return profile.photo
    ? <img className="account-avatar" src={profile.photo} alt="" />
    : <span className="account-avatar" aria-hidden="true">{profile.fullName.charAt(0).toUpperCase()}</span>;
}

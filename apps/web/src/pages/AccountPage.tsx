import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ApiError } from "../api/client";
import { changePassword, requestProfile, type Profile } from "../api/session";
import Avatar from "../components/Avatar";
import Workspace from "../components/Workspace";
import { useLanguage } from "../i18n/languageHook";

type Props = { profile: Profile; onSave: (profile: Profile) => void; logout: ReactNode };

async function avatarPhoto(file: File) {
  if (file.size > 5 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Invalid photo");
  }
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image unavailable");
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.88);
}

export default function AccountPage({ profile, onSave, logout }: Props) {
  const { t } = useLanguage();
  const [photo, setPhoto] = useState(profile.photo);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ section: string; text: string; error?: boolean }>();
  const picker = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function choosePhoto(file: File) {
    setBusy(true);
    setNotice(undefined);
    try {
      setPhoto(await avatarPhoto(file));
    } catch {
      setNotice({ section: "profile", text: "Choose a JPG, PNG or WebP up to 5 MB.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const section = form.name;
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? "");
    if (section === "password" && field("newPassword") !== field("confirm")) {
      setNotice({ section, text: "Passwords do not match.", error: true });
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setNotice(undefined);
    try {
      if (section === "profile") {
        const saved = await requestProfile(controller.signal, {
          fullName: field("fullName"), storeName: field("storeName"), email: field("email"), photo,
        });
        if (controller.signal.aborted) return;
        onSave(saved);
        setNotice({ section, text: "Profile saved." });
      } else {
        await changePassword(field("currentPassword"), field("newPassword"), controller.signal);
        form.reset();
        setNotice({ section, text: "Password updated." });
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      let text = "Could not save changes. Please try again.";
      if (error instanceof ApiError) {
        if (error.status === 409) text = "This email is already registered.";
        if (error.status === 400) text = error.message === "Incorrect current password"
          ? "Incorrect current password" : "Check the account details.";
      }
      setNotice({ section, text, error: true });
    } finally {
      setBusy(false);
    }
  }

  function feedback(section: string) {
    return notice?.section === section && <span role={notice.error ? "alert" : "status"}>{t(notice.text)}</span>;
  }

  return <Workspace className="account-page" panel={<>
    <h3>{t("Signed in as")}</h3>
    <div className="account-card">
      <Avatar profile={profile} />
      <strong>{profile.fullName}</strong>
      <small>{profile.email}</small>
      <small>{profile.storeName}</small>
    </div>
  </>}>
    <header><h1>{t("Account")}</h1><p>{t("Manage your profile and security")}</p></header>
    <form name="profile" className="account-card" onSubmit={submit}>
      <h2>{t("Profile")}</h2>
      <div className="account-photo">
        <Avatar profile={{ ...profile, photo }} />
        <input hidden ref={picker} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
          const file = event.target.files?.[0];
          if (file) void choosePhoto(file);
          event.target.value = "";
        }} />
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => picker.current?.click()}>
          {t("Change photo")}
        </button>
      </div>
      <div className="account-fields">
        <label>{t("Full name")}<input name="fullName" defaultValue={profile.fullName} autoComplete="name" maxLength={120} required /></label>
        <label>{t("Store name")}<input name="storeName" defaultValue={profile.storeName} autoComplete="organization" maxLength={120} required /></label>
        <label>{t("Email")}<input name="email" defaultValue={profile.email} type="email" autoComplete="email" maxLength={254} required /></label>
      </div>
      <footer>{feedback("profile")}<button disabled={busy} className="btn btn-primary">{t("Save changes")}</button></footer>
    </form>
    <form name="password" className="account-card" onSubmit={submit}>
      <h2>{t("Password")}</h2>
      <div className="account-fields">
        <label>{t("Current password")}<input type="password" name="currentPassword" autoComplete="current-password" required /></label>
        <label>{t("New password")}<input type="password" name="newPassword" autoComplete="new-password" placeholder={t("Use 12–128 characters.")} minLength={12} maxLength={128} required /></label>
        <label>{t("Confirm new password")}<input type="password" name="confirm" autoComplete="new-password" required /></label>
      </div>
      <footer>{feedback("password")}<button disabled={busy} className="btn btn-secondary">{t("Update password")}</button></footer>
    </form>
    <section className="account-card account-session">
      <div><h2>{t("Session")}</h2><p>{t("Sign out of Chops on this device")}</p></div>
      {logout}
    </section>
  </Workspace>;
}

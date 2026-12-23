import RouteFallback from "../components/RouteFallback";
import { Skeleton } from "../components/Skeleton";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { readSession, startSession } from "../api/session";
import AccessHeader from "../components/AccessHeader";
import { useLanguage } from "../i18n/languageHook";
import "./LoginPage.css";

export default function LoginPage() {
  const { t } = useLanguage();
  const { state, pathname } = useLocation();
  const register = pathname === "/register";
  const navigate = useNavigate();
  const destination = typeof state?.returnTo === "string" &&
    ["/", "/dashboard", "/checkout", "/inventory", "/inventory/count", "/stock-movements",
      "/losses", "/products", "/locations", "/reports", "/account"].includes(state.returnTo) ? state.returnTo : "/dashboard";
  const [identity, setIdentity] = useState("");
  const [passwordStep, setPasswordStep] = useState(false);
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [operator, setOperator] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);

  useEffect(() => {
    if (passwordStep) document.querySelector<HTMLInputElement>("#access-password")?.focus();
  }, [passwordStep]);

  useEffect(() => {
    const request = new AbortController();
    pending.current = request;
    readSession(request.signal).then(name => {
      if (!request.signal.aborted) setOperator(name);
    }).catch((cause: unknown) => {
      if (!request.signal.aborted && !(cause instanceof ApiError && cause.status === 401)) {
        setError("Could not reach development sign-in. Check that the API is running with the dev profile.");
      }
    }).finally(() => {
      if (!request.signal.aborted) setCheckingSession(false);
    });
    return () => pending.current?.abort();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const username = identity.trim();
    if (!username) return;
    if (!register && !passwordStep) {
      setPasswordStep(true);
      setError("");
      return;
    }
    const credentials = { username, password };
    const input = register ? {
      ...credentials,
      fullName: String(fields.get("fullName")).trim(),
      storeName: String(fields.get("storeName")).trim(),
      updates: fields.has("updates"),
    } : credentials;
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    setError("");
    setBusy(true);
    try {
      await startSession(input, request.signal);
      if (!request.signal.aborted) navigate(destination === "/" ? "/dashboard" : destination, { replace: true });
    } catch (cause) {
      if (!request.signal.aborted) {
        setError(cause instanceof ApiError && cause.status === 400 ? "Check the account details." :
          register && cause instanceof ApiError && cause.status === 409 ? "This email is already registered." :
          cause instanceof ApiError && cause.status === 401 && cause.message === "Invalid credentials"
          ? "Incorrect username or password."
          : "Could not confirm your session. Check the connection and try again.");
      }
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }

  if (checkingSession) return <RouteFallback />;
  if (operator) return <Navigate replace to={destination === "/" ? "/dashboard" : destination} />;

  function changeIdentity() {
    setPasswordStep(false);
    setPassword("");
    setVisible(false);
    setError("");
  }

  return <main className="auth-screen">
    <div className="access-column">
      <AccessHeader />
      <section className="login-card" aria-labelledby="login-title">
        <form onSubmit={submit}>
          {passwordStep ? <>
            <button type="button" className="access-back" disabled={busy} onClick={changeIdentity}>← {t("Back")}</button>
            <h1 id="login-title" className="access-person"><span>{identity[0].toUpperCase()}</span>{identity}</h1>
          </> : <>
            <div>
              <h1 id="login-title">{t(register ? "Create your account" : "Welcome back")}</h1>
              <p>{t(register ? "Start managing your store with Chops" : "Sign in to your Chops account")}</p>
            </div>
            {register && <div className="profile-fields">
              <label>{t("Full name")}<input name="fullName" autoComplete="name" placeholder={t("Your name")} maxLength={120} required /></label>
              <label>{t("Store name")}<input name="storeName" autoComplete="organization" placeholder={t("e.g. QA Centro")} maxLength={120} required /></label>
            </div>}
            <label>{t(register ? "Email" : "Email or username")}
              <input name="username" type={register ? "email" : "text"} autoComplete="username" value={identity}
                onChange={event => setIdentity(event.target.value)} maxLength={254} placeholder="you@store.com" required />
            </label>
          </>}
          {(register || passwordStep) && <div>
            <div className="password-label">
              <label htmlFor="access-password">{t("Password")}</label>
              <button type="button" onClick={() => setVisible(!visible)}>{t(visible ? "Hide" : "Show")}</button>
            </div>
            <input id="access-password" name="password" type={visible ? "text" : "password"} value={password}
              onChange={event => setPassword(event.target.value)} autoComplete={register ? "new-password" : "current-password"}
              minLength={register ? 12 : undefined} maxLength={register ? 128 : undefined} required />
            {register && <>
              <progress value={Math.min(password.length, 12)} max="12" aria-label={t("Password length")} />
              <small>{t("Use 12–128 characters.")}</small>
            </>}
          </div>}
          {register && <label className="access-check"><input name="updates" type="checkbox" />{t("Send me product updates")}</label>}
          <button className="access-submit" disabled={busy} aria-label={busy ? t("Checking session…") : undefined}>
            {busy ? <Skeleton width={80} /> : t(register ? "Create account" : passwordStep ? "Sign in" : "Continue")}
          </button>
        </form>
        {error && <p role="alert">{t(error)}</p>}
        <p className="auth-switch">
          {passwordStep ? <button type="button" onClick={changeIdentity} disabled={busy}>{t("Use another email")}</button> : <>
            {t(register ? "Already have an account?" : "New to CHOPS?")}{" "}
            <Link to={register ? "/login" : "/register"} state={state}>{t(register ? "Sign in" : "Create account")}</Link>
          </>}
        </p>
      </section>
    </div>
    <aside className="orbit access-art" aria-hidden="true">
      <div className="orbit-rings"><i /><i /><i /><i /></div>
      <p>{t("Your store, at a glance.")}</p>
    </aside>
  </main>;
}

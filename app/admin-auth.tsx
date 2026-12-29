import { useState } from "react";
import { ShieldCheck } from "lucide-react";
export default function AdminAuth({ enrolled }: { enrolled: boolean }) {
  const [setup, setSetup] = useState<{ image: string; factor: string }>();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const enroll = !enrolled && !setup;
  return (
    <form
      className="panel manageForm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget;
        const value = new FormData(form).get("value");
        form.reset();
        setBusy(true);
        setError("");
        try {
          const r = await fetch("/api", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(
              enroll
                ? { action: "enroll", adminView: true, password: value }
                : {
                    action: "challenge",
                    adminView: true,
                    otp: value,
                    factor: setup?.factor,
                  },
            ),
          });
          const data = await r.json();
          if (!r.ok) throw Error(data.error || "Try again.");
          if (data.verified) {
            location.reload();
            return;
          }
          if (!data.image) throw Error("Please reload and try again.");
          setSetup(data);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <ShieldCheck size={32} />
      <h2>{enrolled ? "Verify admin access" : "Set up admin protection"}</h2>
      {enroll ? (
        <p>
          Confirm your password and have an authenticator app ready. Open this
          page on a second screen so you can scan the QR code.
        </p>
      ) : setup ? (
        <>
          <p>
            Scan this private QR code with your authenticator app. Keep the app
            on your phone for future sign-ins.
          </p>
          <img
            style={{ width: 220, height: 220, maxWidth: "100%" }}
            src={setup.image}
            alt="Private authenticator setup QR code"
          />
        </>
      ) : (
        <p>Enter your current Basketly code from your authenticator app.</p>
      )}
      <label>
        {enroll ? "Account password" : "6-digit code"}
        <input
          key={enroll ? "password" : "otp"}
          type={enroll ? "password" : "text"}
          name="value"
          required
          inputMode={enroll ? "text" : "numeric"}
          autoComplete={enroll ? "current-password" : "one-time-code"}
          minLength={enroll ? 8 : 6}
          maxLength={enroll ? 128 : 6}
          pattern={enroll ? undefined : "[0-9]{6}"}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {enroll ? "Set up authenticator" : "Verify and continue"}
      </button>
      <a href="/account">Back to account</a>
    </form>
  );
}

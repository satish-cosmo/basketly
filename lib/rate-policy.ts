import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export function policy(
  action: string,
  ip: string,
  session: string,
  email: string,
  secret: string,
) {
  const limits: { key: string; max: number; seconds: number }[] = [];
  const add = (scope: string, subject: string, max: number, seconds = 60) => {
    limits.push({
      key: createHmac("sha256", secret)
        .update(JSON.stringify([scope, subject]))
        .digest("hex"),
      max,
      seconds,
    });
  };
  const source = isIP(ip) ? ip : "unknown";
  const account = email.trim().toLowerCase();
  switch (action) {
    case "login":
    case "signup":
    case "resend":
      add("auth-network", source, 30);
      if (account) add("auth-email", account, 12, 300);
      if (action !== "login") {
        add("mail-network", source, 8, 300);
        if (account) add("mail-email", account, 1, 60);
      }
      break;
    case "enroll":
    case "challenge":
      add("factor-network", source, 24, 300);
      add("factor-session", session || source, 6, 300);
      break;
    case "order":
    case "verify":
    case "status":
      add("order-network", source, 120);
      add("order-session", session || source, 30);
      break;
    case "product":
    case "stock":
      add("admin-network", source, 180);
      add("admin-session", session || source, 90);
      break;
    case "vision":
      add("vision-network", source, 30);
      add("vision-session", session || source, 1, 5);
      break;
    case "sync":
      add("sync-network", source, 1200);
      add("sync-session", session || source, 240);
      break;
    default:
      add("general-network", source, 600);
      if (session) add("general-session", session, 180);
  }
  return limits;
}

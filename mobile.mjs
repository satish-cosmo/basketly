import http from "node:http";
import { networkInterfaces } from "node:os";
import { randomBytes } from "node:crypto";
import next from "next";
const addresses = Object.values(networkInterfaces())
  .flat()
  .filter(
    (n) =>
      n &&
      !n.internal &&
      n.family === "IPv4" &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address),
  )
  .map((n) => n.address);
const hostname = process.argv[2] || addresses[0];
if (!hostname || !addresses.includes(hostname))
  throw Error(
    "Connect to a trusted private Wi-Fi network. Available IPv4 addresses: " +
      addresses.join(", "),
  );
const port = 3126;
const token = randomBytes(24).toString("hex");
process.env.BASKETLY_MOBILE_HOST = hostname;
process.env.BASKETLY_LIVE = "false";
process.env.OPENAI_API_KEY = "";
const app = next({ dev: false, hostname, port });
await app.prepare();
const handle = app.getRequestHandler();
http
  .createServer((req, res) => {
    if (req.headers.host !== hostname + ":" + port) {
      res.writeHead(403);
      res.end();
      return;
    }
    if (req.url === "/pair/" + token) {
      res.writeHead(303, {
        "set-cookie": "paired=" + token + "; Path=/; HttpOnly; SameSite=Strict",
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
        location: "/",
      });
      res.end();
      return;
    }
    if (!req.headers.cookie?.split(/;\s*/).includes("paired=" + token)) {
      res.writeHead(403, { "content-type": "text/plain" });
      res.end("Open the private pairing link shown on your PC.");
      return;
    }
    handle(req, res);
  })
  .listen(port, hostname, () =>
    console.log(
      "Open on a phone on this private Wi-Fi: http://" +
        hostname +
        ":" +
        port +
        "/pair/" +
        token +
        "\nDemo only. Do not use real credentials on HTTP. Press Ctrl+C to stop.",
    ),
  );

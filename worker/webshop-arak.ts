// Bolti PDF árösszehasonlító – Cloudflare Worker belépési pont.
// Ezt NEM kell bemásolni: az `npm run build:worker` ebből készíti a worker/webshop-arak.js fájlt (az SDK-val együtt),
// azt kell a Cloudflare szerkesztőjébe másolni. Beállítás: README, „Webshop árak” szakasz.

import { kezelo, type Kornyezet } from "../server/kezelo.ts";

export default {
  fetch: (request: Request, env: Kornyezet): Promise<Response> => kezelo(request, env, "worker"),
};

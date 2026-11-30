import { json } from "../_shared/auth.js";
export function onRequestGet() {
  return json({ ok: true, service: "Equilibrium API", version: "1.0.0" });
}

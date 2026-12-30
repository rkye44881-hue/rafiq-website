// Where Claude finds the sign-in of the owner's private connector (functions/api/omar). Anything else: the static site.
import { site, ready } from "../_lib/office-auth.js";

const out = o => new Response(JSON.stringify(o), { headers: { "content-type": "application/json", "cache-control": "no-store", "access-control-allow-origin": "*" } });

export async function onRequest({ env, params, next }) {
  const path = [].concat(params.path || []).join("/"), base = site(env);
  if (!ready(env)) return next();
  if (path === "oauth-protected-resource/api/omar/mcp") return out({ resource: base + "/api/omar/mcp", authorization_servers: [base], scopes_supported: ["read"], bearer_methods_supported: ["header"], resource_name: "محادثات عمر على الواتساب" });
  if (path === "oauth-authorization-server") return out({ issuer: base, authorization_endpoint: base + "/api/omar/authorize", token_endpoint: base + "/api/omar/token", registration_endpoint: base + "/api/omar/register",
    response_types_supported: ["code"], grant_types_supported: ["authorization_code", "refresh_token"], token_endpoint_auth_methods_supported: ["none"], code_challenge_methods_supported: ["S256"], scopes_supported: ["read"], authorization_response_iss_parameter_supported: true });
  return next();
}

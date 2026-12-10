const authBase = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const dataConnectUrl =
  "http://127.0.0.1:9399/v1/projects/demo-comprice/locations/us-central1/services/comprice:executeGraphql";
const email = `auth-${Date.now()}@example.com`;
const password = `Local-${Date.now()}-Comprice`;

async function authPost(path, body) {
  const response = await fetch(`${authBase}/${path}?key=demo-api-key`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`${path} ${response.status} ${JSON.stringify(payload)}`);
  }
  return payload;
}

function authClaims(idToken) {
  const payload = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString());
  return {
    sub: payload.sub ?? payload.user_id,
    email: payload.email,
    email_verified: payload.email_verified ?? false,
  };
}

async function graphql(idToken, query, variables) {
  const response = await fetch(dataConnectUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      variables,
      extensions: { impersonate: { authClaims: authClaims(idToken) } },
    }),
  });
  const payload = await response.json();
  if (!response.ok || payload.errors?.length) {
    throw new Error(JSON.stringify(payload.errors ?? payload));
  }
  return payload.data;
}

const signedUp = await authPost("accounts:signUp", {
  email,
  password,
  returnSecureToken: true,
});
if (!signedUp.idToken || !signedUp.localId) {
  throw new Error("cadastro sem sessão");
}

const signedIn = await authPost("accounts:signInWithPassword", {
  email,
  password,
  returnSecureToken: true,
});
if (signedIn.localId !== signedUp.localId || !signedIn.idToken) {
  throw new Error("login não repetiu a mesma sessão");
}

await authPost("accounts:sendOobCode", {
  requestType: "PASSWORD_RESET",
  email,
});

await graphql(
  signedIn.idToken,
  `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
    user_insert(data: {
      firebaseUid_expr: "auth.uid"
      email_expr: "auth.token.email"
      displayName: $displayName
    })
  }`,
  { displayName: "Conta local" },
);

const current = await graphql(
  signedIn.idToken,
  `query CurrentUser @auth(level: USER) {
    users(where: { firebaseUid: { eq_expr: "auth.uid" } }) { firebaseUid email }
  }`,
  {},
);
const row = current.users?.[0];
if (row?.firebaseUid !== signedIn.localId) {
  throw new Error(`uid divergente: ${JSON.stringify(current)}`);
}

console.log("auth-session-ok");

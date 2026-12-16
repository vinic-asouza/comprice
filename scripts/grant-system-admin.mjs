const email = process.argv[2]?.trim();
const password = process.argv[3] ?? "";
if (!email || !password) {
  console.error("informe o e-mail e a senha da conta local");
  process.exit(1);
}

const authBase = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const url =
  "http://127.0.0.1:9399/v1/projects/demo-comprice/locations/us-central1/services/comprice:executeGraphql";

const signed = await fetch(`${authBase}/accounts:signInWithPassword?key=demo-api-key`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, returnSecureToken: true }),
}).then((response) => response.json());
if (!signed.idToken) {
  console.error(JSON.stringify(signed));
  process.exit(1);
}

const token = JSON.parse(Buffer.from(signed.idToken.split(".")[1], "base64url").toString());
const claims = { sub: token.sub ?? token.user_id, email: token.email, email_verified: false };

const ensured = await fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
      user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
    }`,
    variables: { displayName: "Administração" },
    extensions: { impersonate: { authClaims: claims } },
  }),
}).then((response) => response.json());
const ensureMessage = JSON.stringify(ensured.errors ?? "");
if (ensured.errors?.length && !/already exists|duplicate|unique/i.test(ensureMessage)) {
  console.error(ensureMessage);
  process.exit(1);
}

let payload = null;
for (let attempt = 0; attempt < 8; attempt += 1) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer owner",
    },
    body: JSON.stringify({
      query: `mutation GrantSystemAdmin($email: String!) @auth(level: NO_ACCESS) {
        user_updateMany(where: { email: { eq: $email } }, data: { systemAdmin: true })
      }`,
      variables: { email },
    }),
  });
  payload = await response.json();
  if (response.ok && !payload.errors?.length && payload.data?.user_updateMany === 1) {
    console.log("grant-system-admin-ok");
    process.exit(0);
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}

console.error(JSON.stringify(payload));
process.exit(1);

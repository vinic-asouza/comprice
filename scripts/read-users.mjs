const response = await fetch(
  "http://127.0.0.1:9399/v1/projects/demo-comprice/locations/us-central1/services/comprice:executeGraphql",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `query MyFamilies @auth(level: USER) {
        familyMembers(where: { user: { firebaseUid: { eq_expr: "auth.uid" } } }) { role }
      }`,
      extensions: {
        impersonate: {
          authClaims: { sub: "nobody", email: "nobody@example.com", email_verified: false },
        },
      },
    }),
  },
);

const payload = await response.json();
if (payload.errors?.length || payload.data?.users || payload.data?.familyMembers?.length) {
  console.error(JSON.stringify(payload.errors ?? { leaked: true }));
  process.exit(1);
}

console.log("users-list-closed");

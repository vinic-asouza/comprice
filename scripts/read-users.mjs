const response = await fetch("http://127.0.0.1:9399/v1/projects/demo-comprice/locations/us-central1/services/comprice:executeGraphql", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: "query ListUsers { users { id firebaseUid email displayName } }",
  }),
});

const body = await response.text();
if (!response.ok) {
  console.error(body);
  process.exit(1);
}

const payload = JSON.parse(body);
if (payload.errors?.length) {
  console.error(JSON.stringify(payload.errors, null, 2));
  process.exit(1);
}

if (!Array.isArray(payload.data?.users)) {
  console.error(body);
  process.exit(1);
}

console.log("users-read-ok");

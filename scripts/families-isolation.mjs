const authBase = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const dataConnectUrl =
  "http://127.0.0.1:9399/v1/projects/demo-comprice/locations/us-central1/services/comprice:executeGraphql";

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
    email_verified: false,
  };
}

async function graphql(idToken, query, variables) {
  const response = await fetch(dataConnectUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      variables,
      extensions: idToken ? { impersonate: { authClaims: authClaims(idToken) } } : undefined,
    }),
  });
  const payload = await response.json();
  return { ok: response.ok && !payload.errors?.length, payload };
}

async function must(idToken, query, variables) {
  const result = await graphql(idToken, query, variables);
  if (!result.ok) {
    throw new Error(JSON.stringify(result.payload.errors ?? result.payload));
  }
  return result.payload.data;
}

async function account(label) {
  const email = `${label}-${Date.now()}@example.com`;
  const password = `Local-${Date.now()}-Comprice`;
  const signedUp = await authPost("accounts:signUp", { email, password, returnSecureToken: true });
  await must(
    signedUp.idToken,
    `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
      user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
    }`,
    { displayName: label },
  );
  return { email, uid: signedUp.localId, idToken: signedUp.idToken };
}

const alice = await account("alice");
const bob = await account("bob");

const createFamily = `mutation CreateFamily($name: String!) @auth(level: USER) @transaction {
  query @redact {
    users(where: { firebaseUid: { eq_expr: "auth.uid" } }) { id }
  }
  family_insert(data: { name: $name })
  familyMember_insert(data: {
    familyId_expr: "response.family_insert.id"
    userId_expr: "response.query.users[0].id"
    role: ADMIN
  })
}`;

const aliceFamily = await must(alice.idToken, createFamily, { name: "Família da Alice" });

const bobFamilies = await must(
  bob.idToken,
  `query MyFamilies @auth(level: USER) {
    familyMembers(where: { user: { firebaseUid: { eq_expr: "auth.uid" } } }) { family { name } }
  }`,
  {},
);
if (bobFamilies.familyMembers?.length) {
  throw new Error(`Bob leu família da Alice: ${JSON.stringify(bobFamilies)}`);
}

const bobFamily = await must(bob.idToken, createFamily, { name: "Família do Bob" });

const aliceView = await must(
  alice.idToken,
  `query MyFamilies @auth(level: USER) {
    familyMembers(where: { user: { firebaseUid: { eq_expr: "auth.uid" } } }) { role family { id name } }
  }`,
  {},
);
if (aliceView.familyMembers?.length !== 1 || aliceView.familyMembers[0].role !== "ADMIN") {
  throw new Error(`Alice sem admin: ${JSON.stringify(aliceView)}`);
}
if (aliceView.familyMembers[0].family.name !== "Família da Alice") {
  throw new Error(`Alice leu outra família: ${JSON.stringify(aliceView)}`);
}

const aliceFamilyId = aliceView.familyMembers[0].family.id;
const invite = await graphql(
  bob.idToken,
  `mutation AddFamilyMember($familyId: UUID!, $memberUid: String!) @auth(level: USER) @transaction {
    query @redact {
      familyMembers(where: {
        familyId: { eq: $familyId }
        user: { firebaseUid: { eq_expr: "auth.uid" } }
        role: { eq: ADMIN }
      }) @check(expr: "this.size() > 0", message: "Só o administrador convida.") { role }
      users(where: { firebaseUid: { eq: $memberUid } }) { id }
    }
    familyMember_insert(data: {
      familyId: $familyId
      userId_expr: "response.query.users[0].id"
      role: MEMBER
    })
  }`,
  { familyId: aliceFamilyId, memberUid: alice.uid },
);
if (invite.ok) {
  throw new Error("Bob convidou na família da Alice");
}

const location = await graphql(
  bob.idToken,
  `mutation SetFamilyLocation($familyId: UUID!, $city: String!, $state: String!) @auth(level: USER) @transaction {
    query @redact {
      familyMembers(where: {
        familyId: { eq: $familyId }
        user: { firebaseUid: { eq_expr: "auth.uid" } }
        role: { eq: ADMIN }
      }) @check(expr: "this.size() > 0", message: "Só o administrador altera a localização.") { role }
    }
    familyLocationSettings_upsert(data: { familyId: $familyId, city: $city, state: $state, country: "BR" })
  }`,
  { familyId: aliceFamilyId, city: "Marília", state: "SP" },
);
if (location.ok) {
  throw new Error("Bob alterou a localização da família da Alice");
}

if (!aliceFamily?.family_insert && !aliceFamily) {
  throw new Error(`criação da Alice sem retorno: ${JSON.stringify(aliceFamily)}`);
}
if (!bobFamily) {
  throw new Error("criação do Bob falhou");
}

console.log("families-isolation-ok");

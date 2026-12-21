import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const authBase = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const dataConnectUrl =
  "http://127.0.0.1:9399/v1/projects/demo-comprice/locations/us-central1/services/comprice:executeGraphql";

async function authPost(endpoint, body) {
  const response = await fetch(`${authBase}/${endpoint}?key=demo-api-key`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(`${endpoint} ${response.status} ${JSON.stringify(payload)}`);
  return payload;
}

function authClaims(idToken) {
  const payload = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString());
  return { sub: payload.sub ?? payload.user_id, email: payload.email, email_verified: false };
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
  return { ok: response.ok && !payload.errors?.length, payload };
}

async function serverGraphql(query, variables) {
  const response = await fetch(dataConnectUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer owner" },
    body: JSON.stringify({ query, variables }),
  });
  const payload = await response.json();
  if (!response.ok || payload.errors?.length) throw new Error(JSON.stringify(payload.errors ?? payload));
  return payload.data;
}

const stamp = Date.now();
const adminAccount = await authPost("accounts:signUp", {
  email: `sysadmin-${stamp}@example.com`,
  password: `Local-${stamp}-Comprice`,
  returnSecureToken: true,
});
const familyMember = await authPost("accounts:signUp", {
  email: `member-${stamp}@example.com`,
  password: `Local-${stamp}-Comprice`,
  returnSecureToken: true,
});
const outsider = await authPost("accounts:signUp", {
  email: `outsider-${stamp}@example.com`,
  password: `Local-${stamp}-Comprice`,
  returnSecureToken: true,
});

for (const [token, name] of [
  [adminAccount.idToken, "SysAdmin"],
  [familyMember.idToken, "Membro"],
  [outsider.idToken, "Fora"],
]) {
  const res = await graphql(
    token,
    `mutation U($displayName: String) @auth(level: USER) {
      user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
    }`,
    { displayName: name },
  );
  if (!res.ok) throw new Error(JSON.stringify(res.payload));
}

const adminRow = await serverGraphql(
  `query A($email: String!) @auth(level: NO_ACCESS) { users(where: { email: { eq: $email } }, limit: 1) { id } }`,
  { email: adminAccount.email },
);
await serverGraphql(
  `mutation Promote($id: UUID!) @auth(level: NO_ACCESS) { user_update(id: $id, data: { systemAdmin: true }) }`,
  { id: adminRow.users[0].id },
);

const family = await serverGraphql(
  `mutation F($name: String!) @auth(level: NO_ACCESS) { family_insert(data: { name: $name }) }`,
  { name: `Família sec ${stamp}` },
);
const memberRow = await serverGraphql(
  `query M($email: String!) @auth(level: NO_ACCESS) { users(where: { email: { eq: $email } }, limit: 1) { id } }`,
  { email: familyMember.email },
);
await serverGraphql(
  `mutation FM($familyId: UUID!, $userId: UUID!) @auth(level: NO_ACCESS) {
    familyMember_insert(data: { family: { id: $familyId }, user: { id: $userId }, role: ADMIN })
  }`,
  { familyId: family.family_insert.id, userId: memberRow.users[0].id },
);

const list = await serverGraphql(
  `mutation L($familyId: UUID!, $name: String!) @auth(level: NO_ACCESS) {
    shoppingList_insert(data: { family: { id: $familyId }, name: $name })
  }`,
  { familyId: family.family_insert.id, name: `Lista sec ${stamp}` },
);
const search = await serverGraphql(
  `mutation PS($familyId: UUID!, $listId: UUID!, $userId: UUID!) @auth(level: NO_ACCESS) {
    priceSearch_insert(data: { family: { id: $familyId }, list: { id: $listId }, requestedBy: { id: $userId }, status: RUNNING })
  }`,
  { familyId: family.family_insert.id, listId: list.shoppingList_insert.id, userId: memberRow.users[0].id },
);
const searchId = search.priceSearch_insert.id;

const sup = await serverGraphql(
  `mutation S($name: String!) @auth(level: NO_ACCESS) { supermarket_insert(data: { name: $name }) }`,
  { name: `Rede sec ${stamp}` },
);
const store = await serverGraphql(
  `mutation St($s: UUID!, $name: String!) @auth(level: NO_ACCESS) {
    supermarketStore_insert(data: { supermarket: { id: $s }, name: $name })
  }`,
  { s: sup.supermarket_insert.id, name: `Filial sec ${stamp}` },
);
const config = await serverGraphql(
  `mutation C($s: UUID!) @auth(level: NO_ACCESS) {
    collectorConfig_insert(data: { supermarket: { id: $s }, collectorKey: "example-fail", maxAttempts: 1, timeoutMs: 5000, concurrency: 1, enabled: true })
  }`,
  { s: sup.supermarket_insert.id },
);
const exec = await serverGraphql(
  `mutation E($s: UUID!, $st: UUID!, $c: UUID!, $searchId: UUID!, $key: String!) @auth(level: NO_ACCESS) {
    collectorExecution_insert(data: {
      supermarket: { id: $s }
      store: { id: $st }
      config: { id: $c }
      searchId: $searchId
      collectorKey: "example-fail"
      idempotencyKey: $key
      status: PENDING
      attemptCount: 0
    })
  }`,
  {
    s: sup.supermarket_insert.id,
    st: store.supermarketStore_insert.id,
    c: config.collectorConfig_insert.id,
    searchId,
    key: `sec-fail-${stamp}`,
  },
);
const executionId = exec.collectorExecution_insert.id;

const logDir = mkdtempSync(path.join(os.tmpdir(), "comprice-sec-log-"));
const logFile = path.join(logDir, "collectors.ndjson");

try {
  const worker = spawnSync(process.execPath, ["workers/collectors/src/index.js", "--once"], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: { ...process.env, WORKER_ONCE: "1", COLLECTOR_LOG_FILE: logFile },
  });
  if (worker.status !== 0) throw new Error(worker.stderr || worker.stdout || "worker falhou");

  const lines = readFileSync(logFile, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  const failEvent = lines.find((entry) => entry.event === "collector.failed" && entry.executionId === executionId && entry.searchId === searchId);
  if (!failEvent) throw new Error(`evento de falha não encontrado no log estruturado: ${JSON.stringify(lines)}`);

  const adminQuery = `query ListCollectorExecutionsBySearch($searchId: UUID!) @auth(level: USER) {
    users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
      @check(expr: "this.size() > 0", message: "Só o administrador do sistema consulta as execuções.") { id }
    collectorExecutions(where: { searchId: { eq: $searchId } }, limit: 10) {
      id status failureReason collectorExecutionLogs_on_execution { level message }
    }
  }`;
  const adminOk = await graphql(adminAccount.idToken, adminQuery, { searchId });
  if (!adminOk.ok || adminOk.payload.data.collectorExecutions[0]?.status !== "FAILED") {
    throw new Error(`admin não rastreou falha: ${JSON.stringify(adminOk)}`);
  }

  const memberBlockedAdmin = await graphql(familyMember.idToken, adminQuery, { searchId });
  if (memberBlockedAdmin.ok) throw new Error("admin de família conseguiu ler execuções administrativas");

  const outsiderBlockedSearch = await graphql(
    outsider.idToken,
    `query ListFamilyPriceSearches($familyId: UUID!) @auth(level: USER) {
      familyMembers(where: { family: { id: { eq: $familyId } }, user: { firebaseUid: { eq_expr: "auth.uid" } } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Acesso negado à família.") { role }
      priceSearches(where: { family: { id: { eq: $familyId } } }, limit: 10) { id }
    }`,
    { familyId: family.family_insert.id },
  );
  if (outsiderBlockedSearch.ok) throw new Error("usuário de outra família leu a pesquisa");

  console.log("security-observability-ok");
} finally {
  rmSync(logDir, { recursive: true, force: true });
}

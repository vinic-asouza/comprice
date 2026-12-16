import { packagesNeeded, targetCost } from "../catalog/packages-needed.mjs";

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
  if (!response.ok) throw new Error(`${path} ${response.status}`);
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

async function must(idToken, query, variables) {
  const result = await graphql(idToken, query, variables);
  if (!result.ok) throw new Error(JSON.stringify(result.payload.errors ?? result.payload));
  return result.payload.data;
}

async function account(label) {
  const email = `${label}-${Date.now()}@example.com`;
  const signedUp = await authPost("accounts:signUp", {
    email,
    password: `Local-${Date.now()}-Comprice`,
    returnSecureToken: true,
  });
  await must(
    signedUp.idToken,
    `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
      user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
    }`,
    { displayName: label },
  );
  return { email, uid: signedUp.localId, idToken: signedUp.idToken };
}

const alice = await account("alice-lista");
const bob = await account("bob-lista");
const stamp = Date.now();

const aliceFamily = await must(
  alice.idToken,
  `mutation CreateFamily($name: String!) @auth(level: USER) @transaction {
    query @redact { users(where: { firebaseUid: { eq_expr: "auth.uid" } }) { id } }
    family_insert(data: { name: $name })
    familyMember_insert(data: { familyId_expr: "response.family_insert.id", userId_expr: "response.query.users[0].id", role: ADMIN })
  }`,
  { name: `Família lista ${stamp}` },
);
await must(
  bob.idToken,
  `mutation CreateFamily($name: String!) @auth(level: USER) @transaction {
    query @redact { users(where: { firebaseUid: { eq_expr: "auth.uid" } }) { id } }
    family_insert(data: { name: $name })
    familyMember_insert(data: { familyId_expr: "response.family_insert.id", userId_expr: "response.query.users[0].id", role: ADMIN })
  }`,
  { name: `Família bob ${stamp}` },
);

const brand = await must(
  alice.idToken,
  `mutation CreateBrand($name: String!) @auth(level: USER) { brand_insert(data: { name: $name }) }`,
  { name: `Marca lista ${stamp}` },
);
const category = await must(
  alice.idToken,
  `mutation CreateCategory($name: String!) @auth(level: USER) { category_insert(data: { name: $name }) }`,
  { name: `Categoria lista ${stamp}` },
);
const product = await must(
  alice.idToken,
  `mutation CreateProduct($name: String!, $brandId: UUID!, $categoryId: UUID!) @auth(level: USER) {
    product_insert(data: { name: $name, brand: { id: $brandId }, category: { id: $categoryId }, status: ACTIVE })
  }`,
  { name: `Arroz lista ${stamp}`, brandId: brand.brand_insert.id, categoryId: category.category_insert.id },
);
const alt = await must(
  alice.idToken,
  `mutation CreateProduct($name: String!, $brandId: UUID!, $categoryId: UUID!) @auth(level: USER) {
    product_insert(data: { name: $name, brand: { id: $brandId }, category: { id: $categoryId }, status: ACTIVE })
  }`,
  { name: `Arroz alt ${stamp}`, brandId: brand.brand_insert.id, categoryId: category.category_insert.id },
);

await must(
  alice.idToken,
  `mutation SetProductUnit($productId: UUID!, $dimension: MeasureDimension!, $packageQuantity: Float!, $packagePrice: Float!)
    @auth(expr: "auth.uid != '' && vars.packageQuantity > 0 && vars.packagePrice >= 0") {
    productUnit_insert(data: {
      product: { id: $productId }
      dimension: $dimension
      packageQuantity: $packageQuantity
      packagePrice: $packagePrice
      unitPrice_expr: "vars.packagePrice / vars.packageQuantity"
    })
  }`,
  { productId: product.product_insert.id, dimension: "WEIGHT", packageQuantity: 5000, packagePrice: 27.5 },
);

const list = await must(
  alice.idToken,
  `mutation CreateShoppingList($familyId: UUID!, $name: String!) @auth(level: USER) @transaction {
    query @redact {
      familyMembers(where: { familyId: { eq: $familyId }, user: { firebaseUid: { eq_expr: "auth.uid" } } })
        @check(expr: "this.size() > 0", message: "Só membro da família cria a lista.") { role }
    }
    shoppingList_insert(data: { family: { id: $familyId }, name: $name })
  }`,
  { familyId: aliceFamily.family_insert.id, name: "Lista da semana" },
);

const quantity = 6000;
const packages = packagesNeeded(quantity, 5000);
const item = await must(
  alice.idToken,
  `mutation AddShoppingListItem($listId: UUID!, $productId: UUID!, $quantity: Float!, $packagesNeeded: Int!, $preferredBrandId: UUID)
    @auth(expr: "auth.uid != '' && vars.quantity > 0 && vars.packagesNeeded > 0") @transaction {
    query @redact {
      shoppingLists(where: { id: { eq: $listId }, family: { familyMembers_on_family: { exist: { user: { firebaseUid: { eq_expr: "auth.uid" } } } } } })
        @check(expr: "this.size() > 0", message: "Lista fora da família.") { id }
      productUnits(where: { productId: { eq: $productId } }, limit: 1)
        @check(expr: "this.size() > 0 && double(vars.packagesNeeded) * this[0].packageQuantity >= vars.quantity && double(vars.packagesNeeded - 1) * this[0].packageQuantity < vars.quantity", message: "A quantidade pede outro número de embalagens.") {
        packageQuantity
        packagePrice
      }
    }
    shoppingListItem_insert(data: {
      list: { id: $listId }
      product: { id: $productId }
      preferredBrand: { id: $preferredBrandId }
      quantity: $quantity
      packagesNeeded: $packagesNeeded
      targetCost_expr: "double(vars.packagesNeeded) * response.query.productUnits[0].packagePrice"
    })
  }`,
  {
    listId: list.shoppingList_insert.id,
    productId: product.product_insert.id,
    quantity,
    packagesNeeded: packages,
    preferredBrandId: brand.brand_insert.id,
  },
);

await must(
  alice.idToken,
  `mutation AddShoppingListItemAlternative($itemId: UUID!, $productId: UUID!) @auth(level: USER) @transaction {
    query @redact {
      shoppingListItems(where: { id: { eq: $itemId }, list: { family: { familyMembers_on_family: { exist: { user: { firebaseUid: { eq_expr: "auth.uid" } } } } } } })
        @check(expr: "this.size() > 0 && this[0].product.id != vars.productId", message: "Alternativa inválida para este item.") { product { id } }
    }
    shoppingListItemAlternative_insert(data: { item: { id: $itemId }, product: { id: $productId } })
  }`,
  { itemId: item.shoppingListItem_insert.id, productId: alt.product_insert.id },
);

const aliceView = await must(
  alice.idToken,
  `query ShoppingListDetail($listId: UUID!) @auth(level: USER) {
    shoppingLists(where: { id: { eq: $listId }, family: { familyMembers_on_family: { exist: { user: { firebaseUid: { eq_expr: "auth.uid" } } } } } }, limit: 1) {
      name
      shoppingListItems_on_list(limit: 50) {
        quantity
        packagesNeeded
        targetCost
        preferredBrand { name }
        shoppingListItemAlternatives_on_item(limit: 20) { product { name } }
      }
    }
  }`,
  { listId: list.shoppingList_insert.id },
);
const saved = aliceView.shoppingLists[0]?.shoppingListItems_on_list?.[0];
if (!saved || saved.packagesNeeded !== 2 || Number(saved.targetCost) !== targetCost(2, 27.5)) {
  throw new Error(`conta da lista inesperada: ${JSON.stringify(aliceView)}`);
}
if (saved.shoppingListItemAlternatives_on_item?.length !== 1) {
  throw new Error("alternativa não gravada");
}

const bobView = await must(
  bob.idToken,
  `query ShoppingListDetail($listId: UUID!) @auth(level: USER) {
    shoppingLists(where: { id: { eq: $listId }, family: { familyMembers_on_family: { exist: { user: { firebaseUid: { eq_expr: "auth.uid" } } } } } }, limit: 1) {
      name
    }
  }`,
  { listId: list.shoppingList_insert.id },
);
if (bobView.shoppingLists.length !== 0) {
  throw new Error("outra família leu a lista");
}

const bobWrite = await graphql(
  bob.idToken,
  `mutation RenameShoppingList($listId: UUID!, $name: String!) @auth(level: USER) @transaction {
    query @redact {
      shoppingLists(where: { id: { eq: $listId }, family: { familyMembers_on_family: { exist: { user: { firebaseUid: { eq_expr: "auth.uid" } } } } } })
        @check(expr: "this.size() > 0", message: "Lista fora da família.") { id }
    }
    shoppingList_update(id: $listId, data: { name: $name })
  }`,
  { listId: list.shoppingList_insert.id, name: "Lista invadida" },
);
if (bobWrite.ok) {
  throw new Error("outra família alterou a lista");
}

const wrongPackages = await graphql(
  alice.idToken,
  `mutation AddShoppingListItem($listId: UUID!, $productId: UUID!, $quantity: Float!, $packagesNeeded: Int!)
    @auth(expr: "auth.uid != '' && vars.quantity > 0 && vars.packagesNeeded > 0") @transaction {
    query @redact {
      shoppingLists(where: { id: { eq: $listId }, family: { familyMembers_on_family: { exist: { user: { firebaseUid: { eq_expr: "auth.uid" } } } } } })
        @check(expr: "this.size() > 0", message: "Lista fora da família.") { id }
      productUnits(where: { productId: { eq: $productId } }, limit: 1)
        @check(expr: "this.size() > 0 && double(vars.packagesNeeded) * this[0].packageQuantity >= vars.quantity && double(vars.packagesNeeded - 1) * this[0].packageQuantity < vars.quantity", message: "A quantidade pede outro número de embalagens.") {
        packagePrice
      }
    }
    shoppingListItem_insert(data: {
      list: { id: $listId }
      product: { id: $productId }
      quantity: $quantity
      packagesNeeded: $packagesNeeded
      targetCost_expr: "double(vars.packagesNeeded) * response.query.productUnits[0].packagePrice"
    })
  }`,
  { listId: list.shoppingList_insert.id, productId: product.product_insert.id, quantity: 6000, packagesNeeded: 1 },
);
if (wrongPackages.ok) {
  throw new Error("aceitou embalagem insuficiente");
}

console.log("lists-isolation-ok");

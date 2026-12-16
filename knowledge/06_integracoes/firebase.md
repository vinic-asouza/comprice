# Firebase

Plataforma principal de aplicação. O dia a dia usa o emulador `demo-comprice`. O projeto `comprice-dev` existe e fica separado de produção. Produção ainda não foi criada.

| Produto | Uso no Comprice |
| --- | --- |
| Authentication | Cadastro, e-mail e senha, recuperação, sessão e UID |
| App Check | Verificação das chamadas do cliente |
| SQL Connect | Schema, queries, mutations, SDK tipado e autorização sobre o PostgreSQL |
| App Hosting | Deploy do Next.js, integração com GitHub, ambientes e variáveis |
| Emulator Suite | Auth, SQL Connect e fluxo local |
| CLI | Administração a partir do ambiente de desenvolvimento |

Firestore não é o banco principal.

A ferramenta Firebase MCP do Cursor serve para consultar projeto, Auth, SQL Connect e App Hosting durante o desenvolvimento. A lista exata de ferramentas depende da versão instalada. Escrita em produção por essa via exige aprovação.

# Módulo — Usuários e famílias

**Status:** especificado, sem código  
**Responsabilidade:** identidade da pessoa, família, membros e preferências de localização.

## Faz

- Cadastro, login, recuperação de senha e perfil.
- Associação do UID do Firebase ao registro `users`.
- Criação de família, convite e papéis de administrador e membro.
- Preferências familiares de localização.

## Não faz

- Autorizar só na interface.
- Comparar preços, coletar ou administrar supermercados.

## Dados

`users`, `families`, `family_members`, `family_location_settings`. `users.systemAdmin` é o administrador do sistema e não se confunde com o `ADMIN` da família.

## Telas previstas

Login, cadastro, recuperação de senha, dashboard, perfil, configurações da família e gerenciamento de membros.

## Depende de

Firebase Authentication, App Check e SQL Connect.

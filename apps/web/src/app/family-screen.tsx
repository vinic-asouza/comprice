"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { runMutation, runQuery } from "@/lib/firebase";

type Member = { role: string; user?: { email?: string | null; displayName?: string | null } | null };
type Location = { city?: string | null; state?: string | null } | null;
type Home = {
  familyMembers: Array<{
    role: string;
    family: {
      id: string;
      name: string;
      familyMembers_on_family?: Member[] | null;
      familyLocationSettings_on_family?: Location | Location[] | null;
    };
  }>;
};

function roleLabel(role: string) {
  return role === "ADMIN" ? "Administrador" : "Membro";
}

function locationOf(value: Location | Location[] | null | undefined) {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export function FamilyScreen() {
  const [home, setHome] = useState<Home | null>(null);
  const [familyName, setFamilyName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const request = useRef(0);
  const load = useCallback(async () => {
    const id = ++request.current;
    const data = await runQuery<Home>("MyFamilyHome");
    if (id !== request.current) return;
    setHome(data);
    const place = locationOf(data.familyMembers[0]?.family.familyLocationSettings_on_family);
    setCity(place?.city ?? "");
    setStateName(place?.state ?? "");
  }, []);

  useEffect(() => {
    void load().catch((caught: unknown) => {
      setError(caught instanceof Error ? caught.message : "Não foi possível carregar a família.");
    });
  }, [load]);

  const membership = home?.familyMembers[0];
  const isAdmin = membership?.role === "ADMIN";

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!familyName.trim()) {
      setError("Informe o nome da família.");
      return;
    }
    setPending(true);
    try {
      await runMutation("CreateFamily", { name: familyName.trim() });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível criar a família.");
    } finally {
      setPending(false);
    }
  }

  async function onInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!inviteEmail.trim() || !membership) {
      setError("Informe o e-mail do membro.");
      return;
    }
    setPending(true);
    try {
      const found = await runQuery<{ users: Array<{ firebaseUid: string }> }>("FindUserByEmail", {
        email: inviteEmail.trim(),
      });
      const uid = found.users[0]?.firebaseUid;
      if (!uid) {
        setError("Não encontramos uma conta com esse e-mail.");
        return;
      }
      await runMutation("AddFamilyMember", { familyId: membership.family.id, memberUid: uid });
      setInviteEmail("");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível convidar.");
    } finally {
      setPending(false);
    }
  }

  async function onLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!membership) return;
    if (!city.trim() || !stateName.trim()) {
      setError("Informe a cidade e a sigla do estado.");
      return;
    }
    setPending(true);
    try {
      await runMutation("SetFamilyLocation", {
        familyId: membership.family.id,
        city: city.trim(),
        state: stateName.trim(),
      });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar a localização.");
    } finally {
      setPending(false);
    }
  }

  if (!home) {
    return <p className="text-neutral-600">Carregando a família…</p>;
  }

  if (!membership) {
    return (
      <form className="flex flex-col gap-3" onSubmit={onCreate}>
        <h2 className="text-xl font-semibold">Criar família</h2>
        <label className="flex flex-col gap-1 text-sm" htmlFor="family-name">
          Nome da família
          <input
            id="family-name"
            className="rounded-md border border-neutral-300 px-3 py-2"
            value={familyName}
            onChange={(event) => setFamilyName(event.target.value)}
          />
        </label>
        {error ? <p className="text-sm text-red-700" role="alert">{error}</p> : null}
        <button className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-60" disabled={pending} type="submit">
          Criar família
        </button>
      </form>
    );
  }

  const members = membership.family.familyMembers_on_family ?? [];
  const place = locationOf(membership.family.familyLocationSettings_on_family);

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold">{membership.family.name}</h2>
        <p className="text-sm text-neutral-600">{roleLabel(membership.role)}</p>
        {place?.city ? (
          <p className="text-sm text-neutral-700">
            {place.city}
            {place.state ? ` / ${place.state}` : ""}
          </p>
        ) : null}
      </div>
      <div>
        <h3 className="text-sm font-semibold">Membros</h3>
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {members.map((member) => (
            <li key={`${member.user?.email}-${member.role}`}>
              {member.user?.email ?? "Sem e-mail"} · {roleLabel(member.role)}
            </li>
          ))}
        </ul>
      </div>
      {isAdmin ? (
        <>
          <form className="flex flex-col gap-3" onSubmit={onInvite}>
            <label className="flex flex-col gap-1 text-sm" htmlFor="invite-email">
              E-mail do membro
              <input
                id="invite-email"
                className="rounded-md border border-neutral-300 px-3 py-2"
                type="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
            </label>
            <button className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-60" disabled={pending} type="submit">
              Convidar
            </button>
          </form>
          <form className="flex flex-col gap-3" onSubmit={onLocation}>
            <label className="flex flex-col gap-1 text-sm" htmlFor="city">
              Cidade
              <input id="city" className="rounded-md border border-neutral-300 px-3 py-2" value={city} onChange={(event) => setCity(event.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm" htmlFor="state">
              Estado
              <input id="state" className="rounded-md border border-neutral-300 px-3 py-2" maxLength={2} value={stateName} onChange={(event) => setStateName(event.target.value)} />
            </label>
            <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
              Salvar localização
            </button>
          </form>
        </>
      ) : null}
      {error ? <p className="text-sm text-red-700" role="alert">{error}</p> : null}
    </section>
  );
}

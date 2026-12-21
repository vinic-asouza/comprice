"use client";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { FormEvent, useEffect, useState } from "react";
import { AdminObservabilityScreen } from "./admin-observability-screen";
import { CatalogScreen } from "./catalog-screen";
import { ComparatorScreen } from "./comparator-screen";
import { FamilyScreen } from "./family-screen";
import { HistoryScreen } from "./history-screen";
import { ListsScreen } from "./lists-screen";
import { SupermarketsScreen } from "./supermarkets-screen";
import { auth, linkCurrentUser, prepareLocalAppCheck } from "@/lib/firebase";

type Mode = "entrar" | "criar" | "recuperar";

const authErrors: Record<string, string> = {
  "auth/invalid-email": "E-mail inválido.",
  "auth/email-already-in-use": "Já existe uma conta com esse e-mail.",
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
  "auth/user-not-found": "Não encontramos uma conta com esse e-mail.",
};

function readableAuthError(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
  return authErrors[code] ?? "Não foi possível concluir. Tente de novo.";
}

export function AccessScreen() {
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (next) => {
      setUser(next);
      setReady(true);
    });
    try {
      prepareLocalAppCheck();
    } catch {
      // O App Check de debug não pode impedir o acesso local.
    }
    return unsubscribe;
  }, []);

  function choose(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
  }

  async function rememberUser(displayName: string) {
    try {
      await linkCurrentUser(displayName);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      if (/already exists|duplicate|unique/i.test(message)) {
        return;
      }
      if (auth.currentUser) {
        setNotice(`Você entrou. O vínculo interno não foi refeito: ${message}`);
      }
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!email.trim() || (mode !== "recuperar" && !password)) {
      setError(mode === "recuperar" ? "Informe o e-mail." : "Informe o e-mail e a senha.");
      return;
    }

    setPending(true);
    try {
      if (mode === "criar") {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await rememberUser(credential.user.email ?? email.trim());
      } else if (mode === "entrar") {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        await rememberUser(credential.user.email ?? email.trim());
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setNotice("Pedido de recuperação enviado ao emulador.");
      }
    } catch (caught) {
      setError(readableAuthError(caught));
    } finally {
      setPending(false);
    }
  }

  if (!ready) {
    return <p className="text-neutral-600">Carregando a sessão…</p>;
  }

  if (user) {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Você entrou</h1>
        <p>
          Sessão de <span className="font-medium">{user.email}</span>.
        </p>
        {notice ? <p>{notice}</p> : null}
        <FamilyScreen />
        <CatalogScreen />
        <ListsScreen />
        <ComparatorScreen />
        <HistoryScreen />
        <SupermarketsScreen />
        <AdminObservabilityScreen />
        <button
          className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-white"
          type="button"
          onClick={() => {
            setError("");
            setNotice("");
            setMode("entrar");
            void signOut(auth);
          }}
        >
          Sair
        </button>
      </section>
    );
  }

  const title = mode === "criar" ? "Criar conta" : mode === "recuperar" ? "Recuperar senha" : "Entrar";

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <div className="flex gap-3 text-sm">
        <button type="button" className={mode === "entrar" ? "font-semibold underline" : ""} onClick={() => choose("entrar")}>
          Entrar
        </button>
        <button type="button" className={mode === "criar" ? "font-semibold underline" : ""} onClick={() => choose("criar")}>
          Criar conta
        </button>
        <button type="button" className={mode === "recuperar" ? "font-semibold underline" : ""} onClick={() => choose("recuperar")}>
          Recuperar senha
        </button>
      </div>
      <form className="flex flex-col gap-3" onSubmit={onSubmit}>
        <label className="flex flex-col gap-1 text-sm" htmlFor="email">
          E-mail
          <input
            id="email"
            className="rounded-md border border-neutral-300 px-3 py-2"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        {mode === "recuperar" ? null : (
          <label className="flex flex-col gap-1 text-sm" htmlFor="password">
            Senha
            <input
              id="password"
              className="rounded-md border border-neutral-300 px-3 py-2"
              type="password"
              autoComplete={mode === "criar" ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        )}
        {error ? (
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? <p className="text-sm text-neutral-700">{notice}</p> : null}
        <button className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-60" type="submit" disabled={pending}>
          {pending ? "Aguarde…" : title}
        </button>
      </form>
    </section>
  );
}

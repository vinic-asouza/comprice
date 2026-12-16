import { AccessScreen } from "./access-screen";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 px-6 py-10">
      <p className="text-sm font-medium text-neutral-500">Comprice</p>
      <AccessScreen />
    </main>
  );
}

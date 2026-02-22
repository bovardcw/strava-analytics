"use client";

import { signIn } from "next-auth/react";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-4">
      <div className="flex flex-col items-center gap-6 text-center">
        <h1 className="text-5xl font-bold tracking-tight text-white sm:text-6xl">
          Strava Analytics Pro
        </h1>
        <p className="max-w-md text-lg text-zinc-400">
          Deeper insights into your training history
        </p>
        <button
          onClick={() => signIn("strava")}
          className="mt-4 rounded-lg bg-[#FC4C02] px-8 py-3 text-base font-semibold text-white transition-opacity hover:opacity-90 active:opacity-75"
        >
          Connect with Strava
        </button>
      </div>
    </main>
  );
}

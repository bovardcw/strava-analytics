import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import SignOutButton from "./SignOutButton";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <nav className="border-b border-zinc-800 bg-zinc-900">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <span className="text-sm font-semibold text-zinc-100">
            {session.user?.name}
          </span>
          <SignOutButton />
        </div>
      </nav>

      <main className="flex flex-1 items-center justify-center">
        <p className="text-zinc-500">Dashboard coming soon</p>
      </main>
    </div>
  );
}

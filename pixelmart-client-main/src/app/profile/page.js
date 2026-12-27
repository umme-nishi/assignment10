"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";

export default function SharedProfileRedirect() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (!isPending) {
      if (!session?.user) router.push("/login?redirect=/profile");
      else router.push(`/dashboard/${session.user.role || "buyer"}/profile`);
    }
  }, [session, isPending, router]);
  return <div className="p-16 text-center">Redirecting to your profile...</div>;
}

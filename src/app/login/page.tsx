// src/app/login/page.tsx
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { LoginPage } from "@/src/components/login-page";

function LoginFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}

export default function LoginRoutePage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginPage />
    </Suspense>
  );
}
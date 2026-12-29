import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "로그인",
};

export default function LoginPage() {
  return <LoginForm isConfigured={isSupabaseConfigured()} />;
}

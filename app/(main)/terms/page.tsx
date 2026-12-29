import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";

export const metadata: Metadata = {
  title: "이용약관 | Terms of Service",
};

export default function TermsPage() {
  return <LegalDocument kind="terms" />;
}

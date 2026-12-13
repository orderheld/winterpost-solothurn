import { notFound } from "next/navigation";
import HomePage from "@/components/HomePage";
import { isLocale } from "@/lib/i18n";

// Stündlich neu erzeugen (Vercel ISR), damit z. B. vergangene Events ohne neuen Deploy wandern.
export const revalidate = 3600;

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <HomePage lang={lang} />;
}

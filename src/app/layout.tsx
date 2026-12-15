import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { isAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data";

const heading = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-heading", weight: ["600", "700", "800"] });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Resenha dos Primos", template: "%s | Resenha dos Primos" },
  description: "Organização da viagem e reunião da família — 13 a 15 de novembro de 2027.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#435B47",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const configured = isSupabaseConfigured();
  const admin = configured ? await isAdmin() : false;
  let tripName = "Resenha dos Primos";
  if (configured) {
    try {
      tripName = (await getSettings()).trip_name;
    } catch {
      /* a página mostrará o erro */
    }
  }

  return (
    <html lang="pt-BR" className={`${heading.variable} ${body.variable}`}>
      <body className="min-h-dvh antialiased">
        <Nav admin={admin} tripName={tripName} />
        <div className="min-w-0 overflow-x-clip lg:pl-64">
          {admin ? (
            <div className="bg-sage-dark px-4 py-1.5 text-center text-xs font-medium text-white">
              Modo administradora: os botões de edição estão visíveis só para você.
            </div>
          ) : null}
          <main className="mx-auto w-full min-w-0 max-w-5xl px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
            {configured ? children : <SetupNotice />}
          </main>
        </div>
      </body>
    </html>
  );
}

function SetupNotice() {
  return (
    <div className="card max-w-2xl">
      <h1 className="text-2xl font-bold text-sage-dark">Falta conectar o banco de dados</h1>
      <p className="mt-3 text-ink-soft">
        Configure as variáveis <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>,{" "}
        <code>SUPABASE_SERVICE_ROLE_KEY</code>, <code>ADMIN_PASSWORD_HASH</code> e <code>ADMIN_SESSION_SECRET</code>.
        O passo a passo está no arquivo README.md do projeto.
      </p>
    </div>
  );
}

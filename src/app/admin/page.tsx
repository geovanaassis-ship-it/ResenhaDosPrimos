import type { Metadata } from "next";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { FormAction } from "@/components/FormAction";
import { FormFields } from "@/components/FormFields";
import { NAV_ITEMS } from "@/components/nav-items";
import { PageHeader, SectionTitle } from "@/components/ui";
import { login, logout, saveSettings } from "@/app/actions";
import { isAdmin, isAuthConfigured } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { SETTINGS_FIELDS } from "@/lib/entities";

export const metadata: Metadata = { title: "Administração" };

export default async function AdminPage() {
  const admin = await isAdmin();
  if (!admin) {
    return (
      <div className="mx-auto max-w-md">
        <PageHeader title="Área da administradora" intro="Somente a organização pode editar. A família pode ver tudo sem precisar entrar." />
        {!isAuthConfigured() ? (
          <p className="mb-4 rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
            A senha ainda não foi configurada no servidor. Cadastre a variável ADMIN_PASSWORD na Vercel (veja o README).
          </p>
        ) : null}
        <div className="card">
          <FormAction action={login} submitLabel="Entrar">
            <div>
              <label htmlFor="password" className="label">Senha</label>
              <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
            </div>
          </FormAction>
        </div>
      </div>
    );
  }

  const settings = await getSettings();
  return (
    <div>
      <PageHeader
        title="Administração"
        intro="Você está conectada. Em todas as páginas aparecem botões para adicionar, editar e excluir."
        actions={
          <form action={logout}>
            <button type="submit" className="btn-secondary"><LogOut size={17} /> Sair</button>
          </form>
        }
      />

      <SectionTitle id="viagem">Informações da viagem</SectionTitle>
      <div className="card max-w-2xl">
        <FormAction action={saveSettings} submitLabel="Salvar informações">
          <FormFields fields={SETTINGS_FIELDS} values={settings} />
        </FormAction>
      </div>

      <SectionTitle>Editar cada seção</SectionTitle>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {NAV_ITEMS.filter((i) => i.href !== "/").map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 font-medium hover:bg-sage-light">
              <Icon size={20} className="text-sage-dark" /> {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

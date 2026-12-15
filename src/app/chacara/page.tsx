import type { Metadata } from "next";
import { BedDouble, Bath, Car, ChefHat, Clock, ExternalLink, Flame, KeyRound, MapPin, Users, Waves, Wifi, DoorOpen } from "lucide-react";
import { FeaturedGallery } from "@/components/PhotoGrid";
import { PropertyAdmin } from "@/components/PropertyAdmin";
import { Empty, MultiLine, PageHeader, SectionTitle } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { getProperty, getPropertyPhotos } from "@/lib/data";

export const metadata: Metadata = { title: "A Chácara" };

export default async function ChacaraPage() {
  const [property, photos, admin] = await Promise.all([getProperty(), getPropertyPhotos(), isAdmin()]);
  const p = property ?? ({} as NonNullable<typeof property>);

  const facts = [
    { icon: DoorOpen, label: "Quartos", value: p.bedrooms },
    { icon: BedDouble, label: "Camas", value: p.beds },
    { icon: Bath, label: "Banheiros", value: p.bathrooms },
    { icon: Users, label: "Hóspedes", value: p.guests },
  ].filter((f) => f.value);

  const amenities = [
    { icon: Waves, label: "Piscina", value: p.pool },
    { icon: Flame, label: "Churrasqueira", value: p.barbecue },
    { icon: ChefHat, label: "Cozinha e utensílios", value: p.kitchen },
    { icon: Car, label: "Estacionamento", value: p.parking },
    { icon: Wifi, label: "Wi-Fi", value: p.wifi },
  ].filter((a) => a.value);
  const extra = (p.amenities ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const hasInfo = Boolean(p.name || p.description || facts.length || amenities.length || extra.length || p.rules || p.address);

  return (
    <div>
      <PageHeader
        title={p.name || "A Chácara"}
        intro={p.address ? <span className="inline-flex items-start gap-1.5"><MapPin size={18} className="mt-0.5 shrink-0" /> {p.address}</span> : "Onde a família vai se reunir."}
        actions={p.airbnb_url ? (
          <a href={p.airbnb_url} target="_blank" rel="noopener noreferrer" className="btn-primary">
            <ExternalLink size={17} /> Ver anúncio original no Airbnb
          </a>
        ) : null}
      />

      {admin ? <div className="mb-6"><PropertyAdmin property={property} /></div> : null}

      {photos.length > 0 ? (
        <FeaturedGallery photos={photos} admin={admin} />
      ) : (
        <Empty>As fotos da chácara serão publicadas em breve. Enquanto isso, veja o anúncio no Airbnb.</Empty>
      )}

      {!hasInfo && !admin ? (
        <div className="mt-8"><Empty>As informações detalhadas da chácara ainda estão sendo preenchidas.</Empty></div>
      ) : null}

      {facts.length > 0 ? (
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {facts.map(({ icon: Icon, label, value }) => (
            <li key={label} className="card-soft">
              <Icon size={22} className="text-sage-dark" />
              <p className="mt-2 font-display text-xl font-bold">{value}</p>
              <p className="text-sm text-ink-soft">{label}</p>
            </li>
          ))}
        </ul>
      ) : null}

      {p.description ? (
        <>
          <SectionTitle>Sobre o lugar</SectionTitle>
          <MultiLine text={p.description} className="max-w-prose text-ink" />
        </>
      ) : null}

      {amenities.length > 0 || extra.length > 0 ? (
        <>
          <SectionTitle>Comodidades</SectionTitle>
          <ul className="grid gap-3 sm:grid-cols-2">
            {amenities.map(({ icon: Icon, label, value }) => (
              <li key={label} className="card flex gap-3">
                <Icon size={22} className="mt-0.5 shrink-0 text-sage-dark" />
                <div>
                  <p className="font-semibold">{label}</p>
                  <MultiLine text={value} className="text-sm text-ink-soft" />
                </div>
              </li>
            ))}
          </ul>
          {extra.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {extra.map((e) => <li key={e} className="rounded-full bg-sage-light px-3 py-1 text-sm text-sage-dark">{e}</li>)}
            </ul>
          ) : null}
        </>
      ) : null}

      {p.check_in || p.check_out ? (
        <>
          <SectionTitle>Check-in e check-out</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {p.check_in ? <div className="card flex gap-3"><KeyRound className="text-sage-dark" /><div><p className="font-semibold">Check-in</p><MultiLine text={p.check_in} className="text-ink-soft" /></div></div> : null}
            {p.check_out ? <div className="card flex gap-3"><Clock className="text-sage-dark" /><div><p className="font-semibold">Check-out</p><MultiLine text={p.check_out} className="text-ink-soft" /></div></div> : null}
          </div>
        </>
      ) : null}

      {p.rules ? (<><SectionTitle>Regras da propriedade</SectionTitle><MultiLine text={p.rules} className="card max-w-prose" /></>) : null}
      {p.important_info ? (<><SectionTitle>Informações importantes</SectionTitle><MultiLine text={p.important_info} className="card max-w-prose" /></>) : null}
      {p.family_notes ? (
        <>
          <SectionTitle>Recados da família</SectionTitle>
          <MultiLine text={p.family_notes} className="card-soft max-w-prose border-l-4 border-sage" />
        </>
      ) : null}
    </div>
  );
}

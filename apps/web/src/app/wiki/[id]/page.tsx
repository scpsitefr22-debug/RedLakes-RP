import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { classHex, SCPClass } from "@/data/scp";
import { formatDate } from "@/lib/utils";
import { API_URL } from "@/lib/api";
import { ScpAccessDenied } from "@/components/wiki/ScpAccessDenied";
import { ClassifiedPlaceholder } from "@/components/wiki/ClassifiedPlaceholder";
import { RecordScpView } from "@/components/wiki/RecordScpView";
import { OfficialReportView } from "@/components/wiki/OfficialReportView";
import { DiscordMarkdown } from "@/components/ui/DiscordMarkdown";
import { EditableText } from "@/components/staff/EditableText";

interface Props {
  params: Promise<{ id: string }>;
}

interface ApiScpDetail {
  id: string;
  number: string;
  name: string;
  class: SCPClass;
  threatLevel: number;
  containment: string;
  history: string;
  description: string;
  incidents: { date: string; summary: string }[];
  tests: { date: string; researcher: string; result: string }[];
  addendums: { author: string; content?: string; redacted?: boolean }[];
  containmentCost: string | null;
  personnelAssigned: number | null;
  breachCount: number | null;
  restrictedDepartmentIds: string[];
  linkedDocuments: { id: string; slug: string; title: string; excerpt: string | null }[];
  linkedEvents: { id: string; slug: string; title: string; date: string; type: string }[];
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  breach: "Brèche",
  invasion: "Invasion",
  guerre: "Guerre",
  "crise-xk": "Crise XK",
  experience: "Expérience",
};

type ScpFetchResult =
  | { status: "found"; scp: ApiScpDetail }
  | { status: "denied" }
  | { status: "not-found" };

async function getScpObject(slug: string): Promise<ScpFetchResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get("redlakes_token")?.value;

  try {
    const res = await fetch(`${API_URL}/scp/${slug}`, {
      cache: "no-store",
      headers: token ? { Cookie: `redlakes_token=${token}` } : undefined,
    });
    if (res.ok) return { status: "found", scp: await res.json() };
    if (res.status === 404) {
      const body = await res.json().catch(() => null);
      if (typeof body?.message === "string" && body.message.includes("restreint")) {
        return { status: "denied" };
      }
    }
    return { status: "not-found" };
  } catch {
    return { status: "not-found" };
  }
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const result = await getScpObject(id);
  if (result.status !== "found") return { title: "SCP introuvable" };
  return { title: `${result.scp.number} — ${result.scp.name}` };
}

export default async function SCPDetailPage({ params }: Props) {
  const { id } = await params;
  const result = await getScpObject(id);

  if (result.status === "not-found") notFound();
  if (result.status === "denied") return <ScpAccessDenied />;

  const scp = result.scp;
  const ref = scp.number.toLowerCase();
  const classColor = classHex[scp.class] ?? "#cdd4dd";
  const restricted = scp.restrictedDepartmentIds.length > 0;
  const h2 = "mb-3 font-sans text-[15px] font-semibold tracking-normal text-gray-100";
  const facts: { label: string; value: React.ReactNode }[] = [
    { label: "Classe", value: <span style={{ color: classColor }}>{scp.class}</span> },
    { label: "Menace", value: `${scp.threatLevel} sur 5` },
    { label: "Personnel affecté", value: scp.personnelAssigned != null ? `${scp.personnelAssigned} agents` : "—" },
    { label: "Coût de confinement", value: scp.containmentCost ?? "—" },
    { label: "Brèches recensées", value: scp.breachCount ?? "—" },
    { label: "Diffusion", value: restricted ? "Restreinte (département)" : "Interne" },
  ];
  let n = 0;
  const num = () => ++n;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <RecordScpView slug={ref} number={scp.number} name={scp.name} scpClass={scp.class} />

      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-line pb-3 font-mono text-xs text-gray-500">
        <nav aria-label="Fil d'Ariane">
          <Link href="/wiki" className="hover:text-white">
            Encyclopédie
          </Link>{" "}
          / {scp.number}
        </nav>
        <span>Fondation SCP · Site-12 · Archives des anomalies</span>
      </div>

      <header className="flex flex-wrap items-end justify-between gap-6 pb-8 pt-10">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-sm text-gray-400">Objet n°</p>
          <p className="mt-1 font-display text-[clamp(3.75rem,15vw,6.5rem)] font-bold leading-[0.9] text-[#ece8de]">
            {scp.number}
          </p>
          <EditableText
            as="h1"
            className="mt-3 font-serif text-[1.75rem] font-normal italic normal-case leading-snug text-[#d6d2c8]"
            value={scp.name}
            endpoint={`/scp/${scp.id}`}
            field="name"
          />
        </div>
        <div
          className="-rotate-[4deg] select-none border-2 px-5 py-2 font-display text-3xl font-bold tracking-[0.12em]"
          style={{ borderColor: classColor, color: classColor }}
        >
          {scp.class.toUpperCase()}
        </div>
      </header>

      <dl className="mb-14 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] border-l border-t border-line">
        {facts.map((f) => (
          <div key={f.label} className="border-b border-r border-line px-4 py-3.5">
            <dt className="text-xs text-gray-500">{f.label}</dt>
            <dd className="mt-1 font-mono text-[15px] text-gray-100">{f.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-12 lg:flex-row lg:gap-16">
        <article className="prose-redlake min-w-0 flex-1 space-y-10 font-serif text-[1.075rem] leading-[1.75] text-[#d6d2c8]">
          <section>
            <h2 className={h2}>§ {num()} — Procédures de confinement spéciales</h2>
            <EditableText value={scp.containment} endpoint={`/scp/${scp.id}`} field="containment" multiline markdown scpRefsSlug={ref} />
          </section>

          <section>
            <h2 className={h2}>§ {num()} — Description</h2>
            <EditableText value={scp.description} endpoint={`/scp/${scp.id}`} field="description" multiline markdown scpRefsSlug={ref} />
          </section>

          <section>
            <h2 className={h2}>§ {num()} — Historique</h2>
            <EditableText value={scp.history} endpoint={`/scp/${scp.id}`} field="history" multiline markdown scpRefsSlug={ref} />
          </section>

          {(scp.incidents.length > 0 || scp.tests.length > 0) && (
            <section>
              <h2 className={h2}>§ {num()} — Journal des incidents et des tests</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse font-sans text-[15px] leading-relaxed">
                  <thead>
                    <tr className="border-y border-line-strong text-left font-mono text-xs text-gray-500">
                      <th className="w-28 px-3 py-2.5 font-medium">Date</th>
                      <th className="w-24 px-3 py-2.5 font-medium">Type</th>
                      <th className="px-3 py-2.5 font-medium">Compte rendu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ...scp.incidents.map((i) => ({ date: i.date, kind: "Incident", text: i.summary, by: null as string | null })),
                      ...scp.tests.map((t) => ({ date: t.date, kind: "Test", text: t.result, by: t.researcher })),
                    ]
                      .sort((a, b) => a.date.localeCompare(b.date))
                      .map((row, i) => (
                        <tr key={`${row.kind}-${row.date}-${i}`} className="border-b border-line align-top">
                          <td className="whitespace-nowrap px-3 py-3 font-mono text-gray-400">{formatDate(row.date)}</td>
                          <td className={row.kind === "Incident" ? "px-3 py-3 text-[#ef5b52]" : "px-3 py-3 text-gray-400"}>
                            {row.kind}
                          </td>
                          <td className="px-3 py-3 text-gray-300">
                            <DiscordMarkdown text={row.text} scpRefsSlug={ref} />
                            {row.by && <p className="mt-1 text-sm text-gray-500">— {row.by}</p>}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {scp.addendums.map((add, i) => (
            <section key={i}>
              <h2 className={h2}>
                Addendum {scp.number.replace("SCP-", "")}-{i + 1}
              </h2>
              <blockquote className="border border-line bg-surface px-6 py-5 italic">
                {add.redacted ? (
                  <ClassifiedPlaceholder />
                ) : (
                  <DiscordMarkdown text={add.content!} scpRefsSlug={ref} />
                )}
                <footer className="mt-3 font-mono text-[13px] not-italic text-gray-500">— {add.author}</footer>
              </blockquote>
            </section>
          ))}

          <OfficialReportView
            number={scp.number}
            scpClass={scp.class}
            containment={scp.containment}
            description={scp.description}
            history={scp.history}
            addendums={scp.addendums}
          />
        </article>

        <aside className="space-y-8 lg:w-72 lg:shrink-0">
          <div className="border-t border-line-strong pt-3 text-sm">
            <p className="mb-2 font-mono text-xs text-gray-200">Circulation du dossier</p>
            <p className="flex justify-between gap-3 py-1 text-gray-400">
              <span>Habilitation</span>
              <span className="font-mono text-gray-200">{restricted ? "Département" : "Interne"}</span>
            </p>
            <p className="flex justify-between gap-3 py-1 text-gray-400">
              <span>Documents liés</span>
              <span className="font-mono text-gray-200">{scp.linkedDocuments.length || "aucun"}</span>
            </p>
            <p className="flex justify-between gap-3 py-1 text-gray-400">
              <span>Événements liés</span>
              <span className="font-mono text-gray-200">{scp.linkedEvents.length || "aucun"}</span>
            </p>
          </div>

          {scp.linkedDocuments.length > 0 && (
            <div className="border-t border-line-strong pt-3">
              <p className="mb-2 font-mono text-xs text-gray-200">Documents classifiés liés</p>
              <ul className="divide-y divide-line">
                {scp.linkedDocuments.map((doc) => (
                  <li key={doc.id}>
                    <Link href={`/documents/${doc.slug}`} className="block py-2.5 text-sm text-gray-200 hover:text-white">
                      {doc.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {scp.linkedEvents.length > 0 && (
            <div className="border-t border-line-strong pt-3">
              <p className="mb-2 font-mono text-xs text-gray-200">Événements liés</p>
              <ul className="divide-y divide-line">
                {scp.linkedEvents.map((event) => (
                  <li key={event.id}>
                    <Link href={`/evenements/${event.slug}`} className="block py-2.5 text-sm text-gray-200 hover:text-white">
                      {event.title}
                      <span className="mt-0.5 block font-mono text-xs text-gray-500">
                        {EVENT_TYPE_LABELS[event.type] ?? event.type} · {new Date(event.date).toLocaleDateString("fr-FR")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

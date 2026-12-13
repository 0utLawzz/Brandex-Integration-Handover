import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import {
  ClientDirectoryData,
  ClientProfile,
  LedgerClientIdentity,
  getStaffRole,
  linkLedgerClientToClient,
  listClientDirectory,
  saveClientProfile,
  unlinkLedgerClientFromClient,
} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { ArrowUpRight, FolderOpen, Link2, Pencil, Plus, Save, Users, X } from "lucide-react";

const EMPTY_PROFILE: ClientProfile = {
  code: "",
  name: "",
  client_prefix: "",
  folder_reference: "",
  city: "",
  phone: "",
  email: "",
  father_name: "",
  trading_as: "",
  cnic: "",
  address: "",
  consultant_name: "BRANDEX LAW ASSOCIATES",
  drive_folder_id: "",
  is_active: true,
};

function normalizeFolderId(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^[A-Za-z0-9_-]{10,200}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" || url.hostname !== "drive.google.com" || url.username || url.password) return trimmed;
    return url.pathname.match(/^\/drive\/folders\/([A-Za-z0-9_-]{10,200})\/?$/)?.[1] ?? trimmed;
  } catch {
    return trimmed;
  }
}

function profileFromCase(data: ClientDirectoryData, caseCode: string): ClientProfile {
  const existing = data.clients.find((client) => client.code === caseCode);
  if (existing) return existing;
  const sourceCase = data.cases.find((record) => record.client_code === caseCode);
  return {
    ...EMPTY_PROFILE,
    code: caseCode,
    name: sourceCase?.client_name ?? "",
  };
}

export function ClientsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<ClientProfile | null>(null);
  const [linkingCode, setLinkingCode] = useState<string | null>(null);
  const [ledgerSelection, setLedgerSelection] = useState<Record<string, string>>({});
  const [linkReasons, setLinkReasons] = useState<Record<string, string>>({});
  const [unlinkingCode, setUnlinkingCode] = useState<string | null>(null);
  const [unlinkReasons, setUnlinkReasons] = useState<Record<string, string>>({});

  const directoryQuery = useQuery({
    queryKey: ["client-directory"],
    queryFn: listClientDirectory,
  });
  const roleQuery = useQuery({
    queryKey: ["staff-role"],
    queryFn: getStaffRole,
  });
  const directory = directoryQuery.data;
  const isAdmin = roleQuery.data === "admin";

  const visibleRows = useMemo(() => {
    if (!directory) return [];
    const codes = new Set([
      ...directory.clients.map((client) => client.code),
      ...directory.cases.map((record) => record.client_code),
    ]);
    const filter = search.trim().toLowerCase();
    return [...codes].map((code) => {
      const profile = profileFromCase(directory, code);
      const cases = directory.cases.filter((record) => record.client_code === code);
      const link = directory.ledgerLinks.find((item) => item.cms_client_code === code && !item.unlinked_at);
      const previousLink = directory.ledgerLinks
        .filter((item) => item.cms_client_code === code && item.unlinked_at)
        .sort((a, b) => b.unlinked_at!.localeCompare(a.unlinked_at!))[0];
      const ledgerClient = link
        ? directory.ledgerClients.find((item) => item.id === link.ledger_client_id)
        : undefined;
      return { code, profile, cases, link, previousLink, ledgerClient };
    }).filter(({ code, profile, ledgerClient, cases }) => !filter || [
      code, profile.name, profile.client_prefix, profile.city, profile.phone,
      ledgerClient?.client_code, ledgerClient?.client_name,
      ...cases.map((item) => `${item.case_number} ${item.application_name}`),
    ].some((value) => String(value ?? "").toLowerCase().includes(filter)))
      .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
  }, [directory, search]);

  const saveMutation = useMutation({
    mutationFn: saveClientProfile,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["client-directory"] });
      setEditor(null);
      toast({ title: "Client profile saved", description: "The CMS client profile is available to linked cases." });
    },
    onError: (error: Error) => toast({ title: "Could not save client profile", description: error.message, variant: "destructive" }),
  });

  const linkMutation = useMutation({
    mutationFn: linkLedgerClientToClient,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["client-directory"] });
      setLinkingCode(null);
      toast({ title: "Client identities linked", description: "The CMS client and Ledger account remain separate records." });
    },
    onError: (error: Error) => toast({ title: "Could not link identities", description: error.message, variant: "destructive" }),
  });

  const unlinkMutation = useMutation({
    mutationFn: unlinkLedgerClientFromClient,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["client-directory"] });
      setUnlinkingCode(null);
      toast({ title: "Identity link ended", description: "The link history remains available for audit." });
    },
    onError: (error: Error) => toast({ title: "Could not end identity link", description: error.message, variant: "destructive" }),
  });

  const linkedLedgerIds = new Set(directory?.ledgerLinks.filter((item) => !item.unlinked_at).map((item) => item.ledger_client_id) ?? []);
  const availableLedgerClients = (directory?.ledgerClients ?? []).filter((item) => !linkedLedgerIds.has(item.id));

  const openEditor = (profile: ClientProfile) =>
    setEditor({ ...profile, drive_folder_id: profile.drive_folder_id ?? "" });

  const submitProfile = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor) return;
    saveMutation.mutate({
      ...editor,
      code: editor.code.trim(),
      name: editor.name.trim(),
      client_prefix: editor.client_prefix?.trim().toUpperCase() || null,
      drive_folder_id: normalizeFolderId(editor.drive_folder_id ?? "") || null,
    });
  };

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto bg-[#F0E8D0] p-4 sm:p-6">
        <div className="mx-auto max-w-7xl space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-sm font-bold uppercase tracking-[0.18em] text-[#6C1C1F]">Brandex / Shared records</p>
              <h1 className="mt-1 font-serif text-3xl font-bold uppercase text-[#0C0C0C]">Clients and Cases</h1>
              <p className="mt-1 max-w-3xl text-sm text-[#6d6658]">
                Review Workflow client profiles, CMS cases and Ledger accounts together. Similar names and codes are not linked automatically.
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => openEditor({ ...EMPTY_PROFILE })}
                className="inline-flex items-center justify-center gap-2 border-2 border-[#0C0C0C] bg-[#E14E27] px-4 py-2 font-mono text-xs font-bold uppercase text-white shadow-[3px_3px_0_#0C0C0C]"
              >
                <Plus className="h-4 w-4" /> Add client profile
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Client profiles" value={directory?.clients.length ?? "—"} />
            <Stat label="Cases in CMS" value={directory?.cases.length ?? "—"} />
            <Stat label="Ledger accounts" value={directory?.ledgerClients.length ?? "—"} />
          </div>

          <label className="block">
            <span className="sr-only">Search clients and cases</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search client, case number, mark, city or phone…"
              className="h-11 w-full border-2 border-[#0C0C0C] bg-white px-3 font-mono text-sm"
            />
          </label>

          {directoryQuery.isLoading ? (
            <div className="border-2 border-[#0C0C0C] bg-white p-8 text-center font-mono text-sm">Loading client and case records…</div>
          ) : directoryQuery.error ? (
            <div role="alert" className="border-2 border-[#9B2525] bg-white p-4 font-mono text-sm text-[#9B2525]">
              Client data could not be loaded: {(directoryQuery.error as Error).message}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleRows.map(({ code, profile, cases, ledgerClient, link, previousLink }) => (
                <article key={code} className="border-2 border-[#0C0C0C] bg-white shadow-[3px_3px_0_#0C0C0C]">
                  <div className="flex flex-col gap-3 border-b border-[#0C0C0C]/15 bg-[#F8F4EC] p-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-serif text-xl font-bold uppercase text-[#0C0C0C]">{profile.name || "Client profile missing"}</h2>
                        <span className="border border-[#0C0C0C]/40 bg-white px-2 py-0.5 font-mono text-xs font-bold">Client code: {code}</span>
                        {!directory?.clients.some((item) => item.code === code) && (
                          <span className="border border-[#B0740E] bg-[#FFF0D0] px-2 py-0.5 font-mono text-xs font-bold text-[#6C1C1F]">Profile needed</span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-[#6d6658]">
                        {[profile.client_prefix && `Client prefix: ${profile.client_prefix}`, profile.city, profile.phone, profile.email].filter(Boolean).join(" · ") || "No contact details saved"}
                      </p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openEditor(profile)}
                        className="inline-flex shrink-0 items-center justify-center gap-1 border border-[#0C0C0C] px-3 py-2 font-mono text-xs font-bold uppercase hover:bg-[#E8DFC7]"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit profile
                      </button>
                    )}
                  </div>

                  <div className="grid gap-4 p-4 lg:grid-cols-[1.4fr_1fr]">
                    <section>
                      <h3 className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#6C1C1F]">
                        <FolderOpen className="h-4 w-4" /> Cases ({cases.length})
                      </h3>
                      {cases.length ? (
                        <ul className="space-y-2">
                          {cases.slice(0, 5).map((record) => (
                            <li key={record.id} className="flex flex-wrap items-center justify-between gap-2 border border-[#0C0C0C]/15 p-2 text-sm">
                              <div className="min-w-0">
                                <span className="font-mono font-bold">{record.case_number}</span>
                                <span className="ml-2 break-words">{record.application_name}</span>
                              </div>
                              <a className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase text-[#6C1C1F] underline" href={`/record/${encodeURIComponent(record.id)}`}>
                                Open case <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                            </li>
                          ))}
                          {cases.length > 5 && <li className="text-xs text-[#6d6658]">And {cases.length - 5} more cases</li>}
                        </ul>
                      ) : <p className="text-sm text-[#6d6658]">No CMS cases are recorded for this client code.</p>}
                    </section>

                    <section className="border-t border-[#0C0C0C]/15 pt-4 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                      <h3 className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#6C1C1F]">
                        <Users className="h-4 w-4" /> Ledger account
                      </h3>
                      {ledgerClient ? (
                        <div className="border border-[#0C0C0C]/20 bg-[#F8F4EC] p-3">
                          <p className="font-bold">{ledgerClient.client_name || "Unnamed account"}</p>
                          <p className="mt-1 font-mono text-xs">Account code: {ledgerClient.client_code}</p>
                          <p className="mt-1 text-xs text-[#6d6658]">{[ledgerClient.city, ledgerClient.phone].filter(Boolean).join(" · ")}</p>
                          <p className="mt-2 border-t border-[#0C0C0C]/15 pt-2 text-xs">
                            Explicit identity link recorded on {new Date(link!.linked_at).toLocaleDateString()}.
                          </p>
                          <a
                            href={`/payments?clientId=${encodeURIComponent(ledgerClient.id)}`}
                            className="mt-3 inline-flex items-center gap-1 border border-[#0C0C0C] px-3 py-2 font-mono text-xs font-bold uppercase text-[#6C1C1F] hover:bg-white"
                          >
                            Open client Ledger <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                          {isAdmin && (unlinkingCode === code ? (
                            <div className="mt-3 space-y-2 border-t border-[#0C0C0C]/15 pt-3">
                              <textarea
                                aria-label={`Reason for ending ${code} Ledger identity link`}
                                value={unlinkReasons[code] ?? ""}
                                onChange={(event) => setUnlinkReasons((value) => ({ ...value, [code]: event.target.value }))}
                                placeholder="Explain why this identity link is being ended (minimum 8 characters)"
                                rows={2}
                                className="w-full border border-[#0C0C0C]/40 bg-white p-2 text-sm"
                              />
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={(unlinkReasons[code] ?? "").trim().length < 8 || unlinkMutation.isPending}
                                  onClick={() => {
                                    if (!window.confirm(`End the identity link between CMS client "${profile.name}" and Ledger account "${ledgerClient.client_name}"? The link will be retained in the audit history.`)) return;
                                    unlinkMutation.mutate({ linkId: link!.id, reason: unlinkReasons[code] });
                                  }}
                                  className="border-2 border-[#0C0C0C] bg-[#9B2525] px-3 py-2 font-mono text-xs font-bold uppercase text-white disabled:opacity-40"
                                >
                                  End identity link
                                </button>
                                <button type="button" onClick={() => setUnlinkingCode(null)} className="border border-[#0C0C0C]/40 px-3 py-2 font-mono text-xs font-bold uppercase">
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button type="button" onClick={() => setUnlinkingCode(code)} className="mt-2 border border-[#0C0C0C]/40 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[#6C1C1F]">
                              End identity link with audit reason
                            </button>
                          ))}
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-[#6d6658]">No Ledger account is linked. Existing account records remain unchanged.</p>
                          {previousLink && <p className="mt-2 border-l-2 border-[#B0740E] pl-2 text-xs text-[#6d6658]">Previous link ended {new Date(previousLink.unlinked_at!).toLocaleDateString()}: {previousLink.unlink_reason}</p>}
                          {isAdmin && availableLedgerClients.length > 0 && (
                            <div className="mt-3">
                              {linkingCode === code ? (
                                <div className="space-y-2">
                                  <select
                                    aria-label={`Select Ledger account for ${code}`}
                                    value={ledgerSelection[code] ?? ""}
                                    onChange={(event) => setLedgerSelection((value) => ({ ...value, [code]: event.target.value }))}
                                    className="h-10 w-full border border-[#0C0C0C]/40 bg-white px-2 font-mono text-xs"
                                  >
                                    <option value="">Choose account to link</option>
                                    {availableLedgerClients.map((item: LedgerClientIdentity) => (
                                      <option key={item.id} value={item.id}>{item.client_code} — {item.client_name || "Unnamed account"}</option>
                                    ))}
                                  </select>
                                  <textarea
                                    aria-label={`Reason for linking ${code}`}
                                    value={linkReasons[code] ?? ""}
                                    onChange={(event) => setLinkReasons((value) => ({ ...value, [code]: event.target.value }))}
                                    placeholder="Explain how you verified these are the same client (minimum 8 characters)"
                                    rows={2}
                                    className="w-full border border-[#0C0C0C]/40 bg-white p-2 text-sm"
                                  />
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      disabled={!ledgerSelection[code] || (linkReasons[code] ?? "").trim().length < 8 || linkMutation.isPending}
                                      onClick={() => {
                                        const selected = directory!.ledgerClients.find((item) => item.id === ledgerSelection[code]);
                                        if (!selected || !window.confirm(`Link CMS client "${profile.name}" (${code}) to Ledger account "${selected.client_name}" (${selected.client_code})? Both records will remain separate.`)) return;
                                        linkMutation.mutate({ clientCode: code, ledgerClientId: selected.id, reason: linkReasons[code] });
                                      }}
                                      className="inline-flex items-center gap-1 border-2 border-[#0C0C0C] bg-[#008169] px-3 py-2 font-mono text-xs font-bold uppercase text-white disabled:opacity-40"
                                    >
                                      <Link2 className="h-3.5 w-3.5" /> Confirm identity link
                                    </button>
                                    <button type="button" onClick={() => setLinkingCode(null)} className="border border-[#0C0C0C]/40 px-3 py-2 font-mono text-xs font-bold uppercase">
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setLinkingCode(code)}
                                  className="mt-2 inline-flex items-center gap-1 border border-[#0C0C0C] px-3 py-2 font-mono text-xs font-bold uppercase hover:bg-[#E8DFC7]"
                                >
                                  <Link2 className="h-3.5 w-3.5" /> Link account
                                </button>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </section>
                  </div>
                </article>
              ))}
              {visibleRows.length === 0 && <div className="border-2 border-[#0C0C0C] bg-white p-8 text-center text-sm">No matching client or case records.</div>}
            </div>
          )}
        </div>
      </div>

      {editor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6">
          <form onSubmit={submitProfile} className="max-h-full w-full max-w-3xl overflow-y-auto border-2 border-[#0C0C0C] bg-[#F0E8D0] shadow-[4px_4px_0_#0C0C0C]">
            <div className="sticky top-0 flex items-center justify-between border-b-2 border-[#0C0C0C] bg-[#0C0C0C] px-4 py-3 text-white">
              <h2 className="font-serif text-xl font-bold uppercase">{editor.code ? "Edit client profile" : "New client profile"}</h2>
              <button type="button" onClick={() => setEditor(null)} aria-label="Close client profile form"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-2">
              <ProfileField label="Client code *" value={editor.code} disabled={directory?.clients.some((item) => item.code === editor.code)} onChange={(code) => setEditor({ ...editor, code })} />
              <ProfileField label="Client name *" value={editor.name} onChange={(name) => setEditor({ ...editor, name })} />
              <ProfileField label="Client prefix" value={editor.client_prefix ?? ""} onChange={(client_prefix) => setEditor({ ...editor, client_prefix })} />
              <ProfileField label="Folder reference" value={editor.folder_reference ?? ""} onChange={(folder_reference) => setEditor({ ...editor, folder_reference })} />
              <ProfileField label="City" value={editor.city ?? ""} onChange={(city) => setEditor({ ...editor, city })} />
              <ProfileField label="Phone" value={editor.phone ?? ""} onChange={(phone) => setEditor({ ...editor, phone })} />
              <ProfileField label="Email" type="email" value={editor.email ?? ""} onChange={(email) => setEditor({ ...editor, email })} />
              <ProfileField label="Father / guardian name" value={editor.father_name ?? ""} onChange={(father_name) => setEditor({ ...editor, father_name })} />
              <ProfileField label="Trading as" value={editor.trading_as ?? ""} onChange={(trading_as) => setEditor({ ...editor, trading_as })} />
              <ProfileField label="CNIC" value={editor.cnic ?? ""} onChange={(cnic) => setEditor({ ...editor, cnic })} />
              <ProfileField label="Consultant name" value={editor.consultant_name ?? ""} onChange={(consultant_name) => setEditor({ ...editor, consultant_name })} />
              <ProfileField
                label="Google Drive folder ID or folder link"
                value={editor.drive_folder_id ?? ""}
                onChange={(drive_folder_id) => setEditor({ ...editor, drive_folder_id })}
              />
              <label className="sm:col-span-2">
                <span className="mb-1 block font-mono text-[11px] font-bold uppercase">Address</span>
                <textarea value={editor.address ?? ""} onChange={(event) => setEditor({ ...editor, address: event.target.value })} rows={2} className="w-full border border-[#0C0C0C]/40 bg-white p-2 text-sm" />
              </label>
              <label className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
                <input type="checkbox" checked={editor.is_active} onChange={(event) => setEditor({ ...editor, is_active: event.target.checked })} />
                Active client profile
              </label>
              <p className="self-center text-xs text-[#6d6658] sm:col-span-2">
                Folder IDs are stored as references only. Access is checked by the server-side document service; credentials are never saved here.
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#0C0C0C]/20 p-4">
              <button type="button" onClick={() => setEditor(null)} className="border border-[#0C0C0C] px-4 py-2 font-mono text-xs font-bold uppercase">Cancel</button>
              <button type="submit" disabled={!editor.code.trim() || !editor.name.trim() || saveMutation.isPending} className="inline-flex items-center gap-2 border-2 border-[#0C0C0C] bg-[#E14E27] px-4 py-2 font-mono text-xs font-bold uppercase text-white disabled:opacity-50">
                <Save className="h-4 w-4" /> Save profile
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return <div className="border-2 border-[#0C0C0C] bg-white p-3 shadow-[2px_2px_0_#0C0C0C]"><div className="font-mono text-[10px] font-bold uppercase text-[#6d6658]">{label}</div><div className="mt-1 font-serif text-2xl font-bold">{value}</div></div>;
}

function ProfileField({
  label,
  value,
  onChange,
  type = "text",
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <label>
      <span className="mb-1 block font-mono text-[11px] font-bold uppercase">{label}</span>
      <input type={type} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className="h-10 w-full border border-[#0C0C0C]/40 bg-white px-2 font-mono text-sm disabled:bg-[#E8DFC7]" />
    </label>
  );
}

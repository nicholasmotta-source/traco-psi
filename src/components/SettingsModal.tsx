"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Download,
  MessageSquarePlus,
  RotateCcw,
  ShieldCheck,
  Upload,
  Users,
  X,
} from "lucide-react";
import { AppData, Settings } from "@/lib/types";
import { ImportModal } from "./ImportModal";
import { getSupabaseClient } from "@/lib/supabase";
import {
  exportBackupJson,
  MAX_BACKUP_BYTES,
  validateBackupJson,
} from "@/lib/storage";
import { createSeedData } from "@/lib/seed";
import {
  listRoomShares,
  removeRoomShare,
  respondRoomShareInvite,
  RoomShare,
  sendRoomShareInvite,
} from "@/lib/roomSharing";

interface SettingsModalProps {
  data: AppData;
  userId?: string | null;
  userEmail?: string | null;
  onClose: () => void;
  onUpdateSettings: (settings: Settings) => void;
  onReplaceData: (newData: AppData, message: string) => void;
  onRefreshSharedOccupancy?: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsModal({
  data,
  userId,
  userEmail,
  onClose,
  onUpdateSettings,
  onReplaceData,
  onRefreshSharedOccupancy,
  onNotify,
}: SettingsModalProps) {
  const [form, setForm] = useState<Settings>(data.settings);
  const [partnerEmail, setPartnerEmail] = useState("");
  const [shares, setShares] = useState<RoomShare[]>([]);
  const [sharesLoading, setSharesLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [fbCategory, setFbCategory] = useState<
    "melhoria" | "suporte" | "bug" | "outro"
  >("melhoria");
  const [fbMessage, setFbMessage] = useState("");
  const [fbBusy, setFbBusy] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!userId) {
      setIsAdmin(false);
      return;
    }
    const client = getSupabaseClient();
    if (!client) return;
    client.rpc("psico_is_admin").then(({ data }) => {
      setIsAdmin(Boolean(data));
    });
  }, [userId]);

  const handleSendFeedback = async () => {
    if (!userId || fbMessage.trim().length < 3) return;
    const client = getSupabaseClient();
    if (!client) return;
    setFbBusy(true);
    try {
      const { error } = await client.from("psico_feedback").insert({
        user_id: userId,
        user_email: userEmail || null,
        category: fbCategory,
        message: fbMessage.trim(),
      });
      if (error) throw error;
      setFbMessage("");
      onNotify("Recado enviado! Obrigado por ajudar a melhorar o Traço Psi.");
    } catch {
      onNotify("Não foi possível enviar o recado agora.");
    } finally {
      setFbBusy(false);
    }
  };

  const loadShares = async () => {
    if (!userId) return;
    setSharesLoading(true);
    setShareError(null);
    try {
      const list = await listRoomShares();
      setShares(list);
    } catch {
      setShareError("Não foi possível carregar os e-mails pareados.");
    } finally {
      setSharesLoading(false);
    }
  };

  useEffect(() => {
    loadShares();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const handleSendInvite = async () => {
    if (!userId || !userEmail || !partnerEmail.trim()) return;
    setShareBusy(true);
    try {
      await sendRoomShareInvite(userId, userEmail, partnerEmail);
      setPartnerEmail("");
      await loadShares();
      onNotify("Convite de sala enviado!");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Erro ao enviar convite."
      );
    } finally {
      setShareBusy(false);
    }
  };

  const handleRespondInvite = async (
    shareId: string,
    status: "aceito" | "recusado"
  ) => {
    if (!userId) return;
    setShareBusy(true);
    try {
      await respondRoomShareInvite(shareId, userId, status);
      await loadShares();
      onRefreshSharedOccupancy?.();
      onNotify(
        status === "aceito"
          ? "Sala vinculada! Horários presenciais sincronizados."
          : "Convite recusado."
      );
    } catch {
      onNotify("Erro ao atualizar convite.");
    } finally {
      setShareBusy(false);
    }
  };

  const handleRemoveShare = async (shareId: string) => {
    setShareBusy(true);
    try {
      await removeRoomShare(shareId);
      await loadShares();
      onRefreshSharedOccupancy?.();
      onNotify("Vínculo de sala removido.");
    } catch {
      onNotify("Erro ao remover vínculo.");
    } finally {
      setShareBusy(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    onNotify("Ajustes salvos!");
    onClose();
  };

  const handleExport = () => {
    const updated = exportBackupJson({ ...data, settings: form });
    onUpdateSettings(updated.settings);
    onNotify("Backup JSON baixado!");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      onNotify("Arquivo muito grande. O limite máximo de backup é 5 MB.");
      e.target.value = "";
      return;
    }
    if (
      file.type &&
      file.type !== "application/json" &&
      !file.name.toLowerCase().endsWith(".json")
    ) {
      onNotify("Selecione um arquivo .json válido.");
      e.target.value = "";
      return;
    }
    try {
      const text = await file.text();
      const parsed = validateBackupJson(text);
      onReplaceData(parsed, "Backup restaurado com sucesso!");
      onClose();
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : "Não foi possível ler o arquivo de backup."
      );
    }
    e.target.value = "";
  };

  const handleResetDemo = () => {
    onReplaceData(createSeedData(), "Dados de exemplo restaurados.");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white bg-white p-6 shadow-2xl scrollbar-thin">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Ajustes e Backup
            </h3>
            <p className="text-xs text-slate-500">
              Seus dados ficam sincronizados na nuvem com criptografia AES-256-GCM.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Seu nome
              </label>
              <input
                value={form.practitionerName}
                onChange={(e) =>
                  setForm({ ...form, practitionerName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                CRP
              </label>
              <input
                value={form.crp}
                onChange={(e) => setForm({ ...form, crp: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Seu CPF (Receita Saúde)
              </label>
              <input
                value={form.cpf || ""}
                maxLength={14}
                onChange={(e) => setForm({ ...form, cpf: e.target.value })}
                placeholder="000.000.000-00"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Cidade (para documentos)
              </label>
              <input
                value={form.city || ""}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Ex.: Porto Alegre / RS"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Chave Pix
              </label>
              <input
                value={form.pixKey}
                onChange={(e) => setForm({ ...form, pixKey: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Valor padrão (R$)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                step="10"
                value={form.defaultFee}
                onChange={(e) =>
                  setForm({ ...form, defaultFee: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Link padrão de atendimento online (Google Meet / Zoom)
              </label>
              <div className="flex gap-2">
                <input
                  value={form.onlineLink}
                  onChange={(e) =>
                    setForm({ ...form, onlineLink: e.target.value })
                  }
                  placeholder="https://meet.google.com/..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                {form.onlineLink?.trim() && (
                  <a
                    href={form.onlineLink.trim()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    Abrir
                  </a>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Como você chama quem atende
              </label>
              <select
                value={form.clientTerm}
                onChange={(e) =>
                  setForm({
                    ...form,
                    clientTerm: e.target.value as Settings["clientTerm"],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="Paciente">Paciente</option>
                <option value="Cliente">Cliente</option>
                <option value="Analisando">Analisando</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Duração padrão (min)
              </label>
              <input
                type="number"
                min={20}
                max={120}
                value={form.sessionDuration}
                onChange={(e) =>
                  setForm({
                    ...form,
                    sessionDuration: Number(e.target.value) || 50,
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Mensagens automáticas (WhatsApp)
              </h4>
              <p className="text-[11px] text-slate-500">
                Personalize os textos copiados pelos botões. Deixe em branco para usar o padrão.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Lembrete de sessão{" "}
                <span className="font-normal text-slate-400">
                  ({`{nome}`}, {`{dia}`}, {`{horario}`}, {`{local}`})
                </span>
              </label>
              <textarea
                rows={2}
                value={form.msgReminderTemplate || ""}
                onChange={(e) =>
                  setForm({ ...form, msgReminderTemplate: e.target.value })
                }
                placeholder="Oi, {nome}! Passando para confirmar nossa sessão {dia} às {horario}, {local}. Qualquer imprevisto me avisa por aqui. Até lá!"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Horários livres{" "}
                <span className="font-normal text-slate-400">({`{horarios}`})</span>
              </label>
              <textarea
                rows={2}
                value={form.msgFreeSlotsTemplate || ""}
                onChange={(e) =>
                  setForm({ ...form, msgFreeSlotsTemplate: e.target.value })
                }
                placeholder={"Oi! Seguem meus horários livres disponíveis para atendimento:\n\n{horarios}\n\nQual fica melhor para você?"}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Cobrança mensal{" "}
                <span className="font-normal text-slate-400">
                  ({`{nome}`}, {`{mes}`}, {`{qtd}`}, {`{datas}`}, {`{valor}`}, {`{pix}`})
                </span>
              </label>
              <textarea
                rows={3}
                value={form.msgBillingTemplate || ""}
                onChange={(e) =>
                  setForm({ ...form, msgBillingTemplate: e.target.value })
                }
                placeholder={"Oi, {nome}! Segue o fechamento de {mes}:\n\n• {qtd} sessão(ões): {datas}\n• Total: {valor}\n\nChave Pix: {pix}\n\nQuando fizer, me manda o comprovante por aqui. Obrigada!"}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-b border-slate-100 pb-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Fechar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-105"
            >
              Salvar ajustes
            </button>
          </div>
        </form>

        {/* Seção Backup JSON */}
        <div className="mt-5 space-y-3 rounded-2xl border border-sky-100 bg-sky-50/40 p-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              Cópia de segurança (JSON)
            </h4>
            <p className="text-xs text-slate-500">
              {form.lastBackupAt
                ? `Baixe todos os seus dados (pacientes, agenda, sessões e financeiro) para backup ou uso em outras ferramentas. Último download: ${new Date(
                    form.lastBackupAt
                  ).toLocaleString("pt-BR")}.`
                : "Baixe todos os seus dados (pacientes, agenda, sessões e financeiro) para fazer backup ou usar em outras ferramentas."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700"
            >
              <Download className="h-3.5 w-3.5" />
              Baixar backup (.json)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Restaurar de arquivo
            </button>

            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-petroleo-200 bg-petroleo-50 px-3.5 py-2 text-xs font-semibold text-petroleo-700 hover:bg-petroleo-100"
            >
              <Upload className="h-3.5 w-3.5" />
              Importar Excel / Word / CSV
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar exemplo
            </button>
          </div>
        </div>

        {/* Sala compartilhada entre colegas (sem expor dados de pacientes) */}
        <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div>
            <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Users className="h-4 w-4 text-brand-600" />
              Sala compartilhada (presencial)
            </h4>
            <p className="mt-0.5 text-xs text-slate-600">
              Convide a colega pelo e-mail da conta dela. Após aceitar, cada uma
              vê apenas blocos <strong>&ldquo;Sala ocupada&rdquo;</strong> nos
              horários presenciais — sem expor nomes ou valores.
            </p>
          </div>

          {!userId ? (
            <p className="text-xs text-amber-700">
              Entre com sua conta do Supabase para convidar ou aceitar colegas.
            </p>
          ) : (
            <>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  value={partnerEmail}
                  onChange={(e) => setPartnerEmail(e.target.value)}
                  placeholder="email.da.colega@exemplo.com"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={shareBusy || !partnerEmail.trim()}
                  onClick={handleSendInvite}
                  className="rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  Convidar
                </button>
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  E-mails pareados e convites ({shares.length})
                </p>

                {shareError && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {shareError}
                  </p>
                )}

                {sharesLoading ? (
                  <p className="text-xs text-slate-500">
                    Carregando pareamentos...
                  </p>
                ) : shares.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 bg-white/70 px-3 py-2.5 text-xs text-slate-500">
                    Nenhum e-mail pareado ainda.
                  </p>
                ) : (
                  shares.map((s) => {
                    const isIncoming =
                      s.requester_id !== userId && s.status === "pendente";
                    const otherEmail =
                      s.requester_id === userId
                        ? s.partner_email
                        : s.requester_email;
                    return (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-slate-800">
                            {otherEmail}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              s.status === "aceito"
                                ? "bg-emerald-100 text-emerald-700"
                                : s.status === "pendente"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {s.status === "aceito" ? "Pareado" : s.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isIncoming && (
                            <>
                              <button
                                type="button"
                                disabled={shareBusy}
                                onClick={() =>
                                  handleRespondInvite(s.id, "aceito")
                                }
                                className="rounded-lg bg-brand-600 px-2.5 py-1 font-medium text-white hover:bg-brand-700"
                              >
                                Aceitar
                              </button>
                              <button
                                type="button"
                                disabled={shareBusy}
                                onClick={() =>
                                  handleRespondInvite(s.id, "recusado")
                                }
                                className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50"
                              >
                                Recusar
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={shareBusy}
                            onClick={() => handleRemoveShare(s.id)}
                            className="rounded-lg border border-rose-200 px-2.5 py-1 font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                          >
                            {s.status === "aceito"
                              ? "Cancelar pareamento"
                              : s.status === "pendente" && !isIncoming
                                ? "Cancelar convite"
                                : "Remover"}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>

        {/* Suporte e sugestões */}
        <div className="mt-5 space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <MessageSquarePlus className="h-4 w-4 text-amber-600" />
                Suporte e sugestões
              </h4>
              <p className="mt-0.5 text-xs text-slate-600">
                Envie um recado de melhoria, dúvida ou aviso de bug direto para
                quem mantém o Traço Psi.
              </p>
            </div>
            {isAdmin && (
              <Link
                href="/centrodeoperacoes"
                onClick={onClose}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Painel Admin
              </Link>
            )}
          </div>

          {!userId ? (
            <p className="text-xs text-amber-700">
              Entre com sua conta para enviar recados de suporte ou melhoria.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <select
                  value={fbCategory}
                  onChange={(e) =>
                    setFbCategory(
                      e.target.value as "melhoria" | "suporte" | "bug" | "outro"
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  <option value="melhoria">Melhoria</option>
                  <option value="suporte">Suporte</option>
                  <option value="bug">Bug / erro</option>
                  <option value="outro">Outro</option>
                </select>
                <input
                  maxLength={2000}
                  value={fbMessage}
                  onChange={(e) => setFbMessage(e.target.value)}
                  placeholder="Escreva seu recado..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={fbBusy || fbMessage.trim().length < 3}
                onClick={handleSendFeedback}
                className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
              >
                {fbBusy ? "Enviando..." : "Enviar recado"}
              </button>
            </div>
          )}
        </div>
      </div>

      {showImport && (
        <ImportModal
          data={data}
          onClose={() => setShowImport(false)}
          onImportBoth={(patients, payments) => {
            onReplaceData(
              {
                ...data,
                patients: [...patients, ...data.patients],
                payments: [...data.payments, ...payments],
              },
              `Importados ${patients.length} paciente(s) e ${payments.length} lançamento(s)!`
            );
          }}
        />
      )}
    </div>
  );
}

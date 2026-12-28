export interface ExtractedSessionRecord {
  summary: string;
  agreements: string[];
  followUps: string[];
  procedures: string[];
}

export const KEYWORD_GUIDE = {
  combinados: [
    "combinamos",
    "ficou combinado",
    "acordamos",
    "ficou de",
    "vai tentar",
    "próximo passo",
    "tarefa",
    "combinado",
  ],
  retomar: [
    "retomar",
    "perguntar",
    "rever",
    "acompanhar",
    "próxima sessão",
    "na próxima",
    "verificar",
    "checar",
    "lembrar de",
  ],
  procedimentos: [
    "escuta",
    "psicoeducação",
    "exercício",
    "respiração",
    "acolhimento",
    "validação",
    "reflexão",
    "registro",
    "técnica",
    "intervenção",
  ],
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function matchesAny(sentence: string, keywords: string[]): boolean {
  const norm = normalize(sentence);
  return keywords.some((kw) => norm.includes(normalize(kw)));
}

/**
 * Extrator determinístico 100% local (sem LLM / sem rede).
 * Separa frases do relato usando palavras-chave em português.
 */
export function extractSessionPoints(rawText: string): ExtractedSessionRecord {
  const cleaned = rawText.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return { summary: "", agreements: [], followUps: [], procedures: [] };
  }

  // Divide por pontuação final ou quebra de linha
  const sentences = rawText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

  const agreements: string[] = [];
  const followUps: string[] = [];
  const procedures: string[] = [];
  const summaryParts: string[] = [];

  for (const s of sentences) {
    const isAgreement = matchesAny(s, KEYWORD_GUIDE.combinados);
    const isFollowUp = matchesAny(s, KEYWORD_GUIDE.retomar);
    const isProcedure = matchesAny(s, KEYWORD_GUIDE.procedimentos);

    if (isAgreement) agreements.push(s);
    if (isFollowUp) followUps.push(s);
    if (isProcedure) procedures.push(s);

    // Mantém no resumo as frases que não forem apenas lembrete técnico
    if (!isAgreement && !isFollowUp) {
      summaryParts.push(s);
    }
  }

  return {
    summary:
      summaryParts.length > 0 ? summaryParts.join(" ") : cleaned,
    agreements: Array.from(new Set(agreements)),
    followUps: Array.from(new Set(followUps)),
    procedures: Array.from(new Set(procedures)),
  };
}

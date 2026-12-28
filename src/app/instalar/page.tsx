"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Share,
  Smartphone,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstalarPage() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const ua = window.navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua));

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => {
      setInstalled(true);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md animate-fade-slide rounded-3xl border border-white/80 bg-white/95 p-7 text-center shadow-xl backdrop-blur sm:p-8">
        <div className="flex flex-col items-center">
          <BrandLogo size="lg" />
          <h1 className="mt-4 font-display text-3xl font-semibold text-slate-900">
            Instalar no celular
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Tenha o ícone do <strong>Traço Psi</strong> na tela inicial para abrir
            em tela cheia entre uma sessão e outra.
          </p>
        </div>

        {installed ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-emerald-600" />
            <strong>App já instalado!</strong> Você já pode abrir direto pela
            tela inicial do seu celular.
          </div>
        ) : deferredPrompt ? (
          <button
            type="button"
            onClick={handleInstall}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 px-5 py-3.5 text-sm font-semibold text-white shadow-md transition hover:brightness-105"
          >
            <Download className="h-4 w-4" />
            Instalar app agora
          </button>
        ) : isIOS ? (
          <div className="mt-6 rounded-2xl border border-sky-100 bg-sky-50/70 p-4 text-left text-xs leading-relaxed text-slate-700">
            <p className="mb-2 flex items-center gap-1.5 font-semibold text-sky-900">
              <Share className="h-4 w-4" />
              No iPhone / iPad (Safari):
            </p>
            <ol className="list-decimal space-y-1.5 pl-4">
              <li>
                Toque no botão <strong>Compartilhar</strong> na barra inferior do
                Safari.
              </li>
              <li>
                Role e toque em <strong>Adicionar à Tela de Início</strong>.
              </li>
              <li>
                Confirme em <strong>Adicionar</strong>. Pronto!
              </li>
            </ol>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-left text-xs leading-relaxed text-slate-700">
            <p className="mb-2 flex items-center gap-1.5 font-semibold text-emerald-900">
              <Smartphone className="h-4 w-4" />
              No Android (Chrome / Edge):
            </p>
            <ol className="list-decimal space-y-1.5 pl-4">
              <li>
                Toque no menu <strong>⋮</strong> (três pontinhos) no canto
                superior direito.
              </li>
              <li>
                Toque em <strong>Instalar aplicativo</strong> ou{" "}
                <strong>Adicionar à tela inicial</strong>.
              </li>
              <li>
                Confirme e o ícone aparecerá junto dos seus outros apps!
              </li>
            </ol>
          </div>
        )}

        <Link
          href="/"
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <ExternalLink className="h-4 w-4" />
          Abrir no navegador
        </Link>
      </div>
    </main>
  );
}

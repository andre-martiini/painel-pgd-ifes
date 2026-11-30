import React, { useEffect, useMemo, useState } from 'react';
import { Check, Code2, Copy, ExternalLink, Link2, X } from 'lucide-react';

interface ShareEmbedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HEIGHT_OPTIONS = ['700px', '850px', '1000px'] as const;

export const ShareEmbedModal: React.FC<ShareEmbedModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [iframeHeight, setIframeHeight] = useState<string>('850px');
  const [copiedKey, setCopiedKey] = useState<'direct' | 'embed' | 'code' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const { directUrl, embedUrl } = useMemo(() => {
    if (typeof window === 'undefined') {
      return { directUrl: '', embedUrl: '' };
    }
    const base = new URL(window.location.href);
    base.searchParams.delete('embed');
    base.hash = '';
    const cleanDirect = base.toString();

    const embed = new URL(cleanDirect);
    embed.searchParams.set('embed', 'true');
    return {
      directUrl: cleanDirect,
      embedUrl: embed.toString(),
    };
  }, [isOpen]);

  const iframeCode = useMemo(() => {
    return `<iframe\n  src="${embedUrl}"\n  width="100%"\n  height="${iframeHeight}"\n  frameborder="0"\n  style="border-radius: 8px; border: 1px solid #e2e8f0;"\n  title="Painel de Indicadores do PGD – Ifes"\n  allowfullscreen\n></iframe>`;
  }, [embedUrl, iframeHeight]);

  const copyText = async (
    text: string,
    key: 'direct' | 'embed' | 'code'
  ) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2200);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Panel */}
      <div className="relative z-10 w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="share-modal-title"
              className="text-base sm:text-lg font-bold font-display text-slate-900"
            >
              Compartilhar / Incorporar Painel
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Publique o link direto ou incorpore o painel em páginas institucionais (portal do Ifes).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de compartilhamento"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* 1. Direct Link */}
          <div className="space-y-1.5">
            <label
              htmlFor="share-direct-url"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Link2 className="w-3.5 h-3.5 text-[#1B5E20]" />
              <span>Link direto do painel</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="share-direct-url"
                type="text"
                readOnly
                value={directUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 px-3 py-2 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B5E20]"
              />
              <button
                type="button"
                onClick={() => copyText(directUrl, 'direct')}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === 'direct' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1B5E20]" />
                    <span className="text-[#1B5E20]">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copiar link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 2. Embed Mode Link */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="share-embed-url"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#1B5E20]" />
                <span>Link para modo incorporado (?embed=true)</span>
              </label>
              <a
                href={embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-[#1B5E20] hover:underline whitespace-nowrap"
              >
                Testar visualização ↗
              </a>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="share-embed-url"
                type="text"
                readOnly
                value={embedUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 px-3 py-2 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B5E20]"
              />
              <button
                type="button"
                onClick={() => copyText(embedUrl, 'embed')}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === 'embed' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1B5E20]" />
                    <span className="text-[#1B5E20]">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copiar link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 3. Ready-to-paste HTML Iframe Code */}
          <div className="pt-3 border-t border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Code2 className="w-4 h-4 text-[#1B5E20]" />
                <span>Código HTML (&lt;iframe&gt;) para página web</span>
              </div>

              {/* Height selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  Altura do iframe:
                </span>
                <div
                  className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
                  role="group"
                  aria-label="Escolher altura do iframe"
                >
                  {HEIGHT_OPTIONS.map((h) => {
                    const active = iframeHeight === h;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setIframeHeight(h)}
                        className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white text-[#1B5E20] font-semibold shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {h}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <pre className="p-3.5 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed select-all">
              <code>{iframeCode}</code>
            </pre>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                No modo incorporado, apenas Visão Geral, Detalhamento e Exportar PDF ficam visíveis.
              </p>
              <button
                type="button"
                onClick={() => copyText(iframeCode, 'code')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === 'code' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Código copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar código</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

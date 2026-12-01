import React, { useState } from 'react';
import {
  Bug,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  HelpCircle,
  LifeBuoy,
  MessageSquare,
  Send,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { NiloAppState } from '../types/nilo';
import {
  clearErrorLogs,
  generateDiagnosticReport,
  getRecentErrors,
  getSupportTickets,
  saveSupportTicket,
  SupportTicket,
} from '../services/logger';

interface HelpViewProps {
  state: NiloAppState;
}

type HelpTab = 'faq' | 'resolver' | 'suporte' | 'diagnostico';

export const HelpView: React.FC<HelpViewProps> = ({ state }) => {
  const [activeTab, setActiveTab] = useState<HelpTab>('faq');
  const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(0);

  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketContact, setTicketContact] = useState(state.profile.email || '');
  const [supportFeedback, setSupportFeedback] = useState('');
  const [ticketsList, setTicketsList] = useState<SupportTicket[]>(() => getSupportTickets());

  const [copiedDiag, setCopiedDiag] = useState(false);
  const [recentErrors, setRecentErrors] = useState(() => getRecentErrors());

  const faqs = [
    {
      q: 'Como funciona o cálculo de Preço Justo de Graham e Preço-Teto de Bazin?',
      a: 'O Preço Justo de Graham utiliza a fórmula clássica √(22,5 × LPA × VPA) para sinalizar o valor intrínseco contábil de empresas consolidadas com lucros positivos (não indicado para bancos). O Preço-Teto de Bazin divide o dividendo anual sustentável pela taxa mínima de retorno desejada (ex: R$ 1,20 ÷ 6% = R$ 20,00). Ambos são ferramentas didáticas de controle próprio, nunca recomendação de investimento.',
    },
    {
      q: 'Meus dados financeiros e extrato saem do meu celular?',
      a: 'Não. No modo local padrão do Nilo, todos os seus dados (lançamentos, orçamentos, metas e ativos da carteira) ficam armazenados exclusivamente na memória do seu próprio aparelho (LocalStorage). O Nilo não envia seus números para terceiros.',
    },
    {
      q: 'Como funciona o Yield on Cost (YoC)?',
      a: 'O Yield on Cost mede o dividendo anual recebido em relação ao preço médio que você realmente pagou pelas ações, e não à cotação atual de mercado. Conforme a empresa aumenta seus proventos ao longo dos anos, o seu retorno sobre o capital inicial evolui.',
    },
    {
      q: 'Como fazer backup seguro das minhas informações?',
      a: 'Vá em Menu → Configurações e toque em "Exportar JSON". Um arquivo contendo todos os seus dados será baixado no seu dispositivo. Você pode guardá-lo ou importá-lo em qualquer outro aparelho para restaurar tudo instantaneamente.',
    },
    {
      q: 'O que fazer ao vender um ativo com lucro ou prejuízo?',
      a: 'Ao registrar uma operação de venda na aba Investir → Carteira, o motor do Nilo mantém o preço médio das cotas remanescentes inalterado e calcula o lucro ou prejuízo realizado líquido automaticamente.',
    },
  ];

  const handleSendTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;

    const saved = saveSupportTicket({
      subject: ticketSubject,
      message: ticketMessage,
      contact: ticketContact,
    });

    setTicketsList([saved, ...ticketsList]);
    setTicketSubject('');
    setTicketMessage('');
    setSupportFeedback(
      'Sua mensagem foi registrada com sucesso localmente no seu aparelho!'
    );
  };

  const diagnosticData = generateDiagnosticReport({
    assetsCount: state.assets.length,
    transactionsCount: state.transactions.length,
    goalsCount: state.goals.length,
  });

  const handleCopyDiagnostic = () => {
    const text = JSON.stringify(diagnosticData, null, 2);
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedDiag(true);
        setTimeout(() => setCopiedDiag(false), 2000);
      });
    }
  };

  const handleDownloadDiagnostic = () => {
    const text = JSON.stringify(diagnosticData, null, 2);
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nilo-diagnostico-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearErrors = () => {
    clearErrorLogs();
    setRecentErrors([]);
  };

  return (
    <div className="space-y-4">
      <div className="nilo-cartao p-5">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center shrink-0">
            <LifeBuoy className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-texto leading-tight">
              Central de Ajuda & Suporte
            </h2>
            <p className="text-xs text-texto-secundario mt-0.5">
              Tire dúvidas, resolva problemas comuns e exporte diagnósticos seguros.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4 overflow-x-auto no-scrollbar py-0.5">
          {(
            [
              ['faq', 'Dúvidas Frequentes', HelpCircle],
              ['resolver', 'Resolver Problema', Wrench],
              ['suporte', 'Falar com Suporte', MessageSquare],
              ['diagnostico', 'Diagnóstico Seguro', FileText],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`nilo-botao min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                activeTab === id
                  ? 'bg-petroleo text-superficie'
                  : 'bg-superficie-suave text-texto hover:bg-divisor'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'faq' && (
        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = faqOpenIndex === idx;
            return (
              <div key={idx} className="nilo-cartao overflow-hidden transition-all">
                <button
                  type="button"
                  onClick={() => setFaqOpenIndex(isOpen ? null : idx)}
                  className="nilo-botao w-full min-h-[48px] p-4 text-left flex items-center justify-between gap-3 font-semibold text-xs text-texto"
                >
                  <span className="leading-snug">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-acao shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-2 text-xs text-texto-secundario leading-relaxed border-t border-borda-sutil">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'resolver' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="nilo-cartao p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-superficie-suave border border-borda-sutil text-dourado-texto flex items-center justify-center font-bold text-xs">
                1
              </span>
              <h3 className="font-display text-sm font-bold text-texto">
                Tela Branca ou Não Carrega
              </h3>
            </div>
            <p className="text-xs text-texto-secundario leading-relaxed">
              Pode ocorrer por acúmulo de cache do navegador ou atualização recente do aplicativo.
            </p>
            <div className="space-y-1.5 text-[11px] text-texto bg-fundo p-3 rounded-xl border border-divisor">
              <p>• Pressione <strong>Ctrl + Shift + R</strong> (ou recarregue no celular).</p>
              <p>• Verifique se o JavaScript está ativo.</p>
              <p>• Seus dados salvos no aparelho não serão apagados ao recarregar.</p>
            </div>
          </div>

          <div className="nilo-cartao p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-superficie-suave border border-borda-sutil text-acao flex items-center justify-center font-bold text-xs">
                2
              </span>
              <h3 className="font-display text-sm font-bold text-texto">
                Dados ou Lançamentos Sumiram
              </h3>
            </div>
            <p className="text-xs text-texto-secundario leading-relaxed">
              Geralmente ocorre ao abrir em aba anônima ou trocar de perfil local.
            </p>
            <div className="space-y-1.5 text-[11px] text-texto bg-fundo p-3 rounded-xl border border-divisor">
              <p>• Abra Menu → Configurações e confira o perfil ativo.</p>
              <p>• Se tiver um arquivo JSON de backup, toque em &ldquo;Importar JSON&rdquo;.</p>
              <p>• Evite usar modo anônimo para manter persistência contínua.</p>
            </div>
          </div>

          <div className="nilo-cartao p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-superficie-suave border border-borda-sutil text-positivo flex items-center justify-center font-bold text-xs">
                3
              </span>
              <h3 className="font-display text-sm font-bold text-texto">
                Cotações Não Atualizam
              </h3>
            </div>
            <p className="text-xs text-texto-secundario leading-relaxed">
              A B3 opera em dias úteis das 10h às 17h. Fora desse horário ou offline, usamos o último preço salvo.
            </p>
            <div className="space-y-1.5 text-[11px] text-texto bg-fundo p-3 rounded-xl border border-divisor">
              <p>• Toque no botão de atualizar na aba Investir.</p>
              <p>• Sem internet, o app opera localmente com o cache salvo.</p>
              <p>• Você pode editar cotações manualmente na Ficha do Ativo.</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'suporte' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleSendTicket} className="lg:col-span-2 nilo-cartao p-5 space-y-3.5">
            <div>
              <h3 className="font-display text-base font-bold text-texto">
                Enviar Mensagem para o Suporte
              </h3>
              <p className="text-xs text-texto-secundario mt-0.5">
                Descreva sua dúvida ou sugestão. O registro é salvo localmente no aparelho.
              </p>
            </div>

            {supportFeedback && (
              <div className="p-3.5 rounded-xl bg-superficie-suave border border-borda-sutil text-xs text-positivo font-semibold flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{supportFeedback}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-texto">Assunto do Contato</label>
              <input
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Ex: Dúvida sobre o Preço-Teto Bazin ou sugestão"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-fundo border border-divisor text-xs font-medium text-texto outline-none focus:ring-2 focus:ring-acao"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-texto">
                E-mail ou Contato (Opcional)
              </label>
              <input
                type="text"
                value={ticketContact}
                onChange={(e) => setTicketContact(e.target.value)}
                placeholder="seuemail@exemplo.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-fundo border border-divisor text-xs font-medium text-texto outline-none focus:ring-2 focus:ring-acao"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-texto">Descrição Detalhada</label>
              <textarea
                required
                rows={4}
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Conte com detalhes o que aconteceu ou sua dúvida..."
                className="w-full p-3.5 rounded-xl bg-fundo border border-divisor text-xs font-medium text-texto outline-none focus:ring-2 focus:ring-acao"
              />
            </div>

            <button
              type="submit"
              className="nilo-botao min-h-[44px] px-5 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-xs font-bold flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Salvar e Enviar</span>
            </button>
          </form>

          <div className="nilo-cartao p-5 space-y-3">
            <h4 className="font-display text-sm font-bold text-texto">
              Mensagens Registradas ({ticketsList.length})
            </h4>
            {ticketsList.length === 0 ? (
              <p className="text-xs text-texto-secundario">
                Nenhuma solicitação enviada ainda.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {ticketsList.map((tk) => (
                  <div
                    key={tk.id}
                    className="p-3 rounded-xl bg-fundo border border-divisor text-xs space-y-1"
                  >
                    <div className="flex justify-between items-center text-[10px] text-texto-secundario">
                      <span>{tk.createdAt}</span>
                      <span className="font-bold text-acao">Salvo Local</span>
                    </div>
                    <p className="font-bold text-texto leading-tight">{tk.subject}</p>
                    <p className="text-[11px] text-texto-secundario line-clamp-2">
                      {tk.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'diagnostico' && (
        <div className="space-y-4">
          <div className="nilo-cartao p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-texto flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-positivo" />
                  <span>Relatório de Diagnóstico Seguro (LGPD)</span>
                </h3>
                <p className="text-xs text-texto-secundario mt-0.5">
                  Informações técnicas do ambiente e erros recentes, sem expor dados financeiros pessoais.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyDiagnostic}
                  className="nilo-botao min-h-[44px] px-3.5 py-1.5 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo text-xs font-bold flex items-center gap-1.5"
                >
                  <Copy className="w-4 h-4" />
                  <span>{copiedDiag ? 'Copiado!' : 'Copiar'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDiagnostic}
                  className="nilo-botao min-h-[44px] px-3.5 py-1.5 rounded-full bg-petroleo text-superficie text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar JSON</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
                <p className="text-[11px] text-texto-secundario">Versão do App</p>
                <p className="font-display text-sm font-bold text-texto mt-0.5">
                  {diagnosticData.appVersion}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
                <p className="text-[11px] text-texto-secundario">Ambiente</p>
                <p className="font-display text-sm font-bold text-texto mt-0.5 truncate">
                  {diagnosticData.platform}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
                <p className="text-[11px] text-texto-secundario">Rede / Internet</p>
                <p className="font-display text-sm font-bold text-texto mt-0.5">
                  {diagnosticData.networkOnline ? 'Online' : 'Offline'}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
                <p className="text-[11px] text-texto-secundario">Erros Registrados</p>
                <p className="font-display text-sm font-bold text-texto mt-0.5 nilo-numero">
                  {diagnosticData.storageStatus.recentErrorsCount}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-texto flex items-center gap-1.5">
                  <Bug className="w-4 h-4 text-acao" />
                  <span>Log de Erros Recentes (Últimos 10)</span>
                </h4>
                {recentErrors.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearErrors}
                    className="min-h-[44px] px-2 text-[11px] text-negativo hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Limpar logs
                  </button>
                )}
              </div>

              {recentErrors.length === 0 ? (
                <div className="p-4 rounded-2xl bg-fundo border border-divisor text-center text-xs text-texto-secundario">
                  Nenhum erro registrado no momento. Sistema funcionando normalmente.
                </div>
              ) : (
                <div className="space-y-2 max-h-[220px] overflow-y-auto">
                  {recentErrors.map((err) => (
                    <div
                      key={err.id}
                      className="p-3 rounded-xl bg-fundo border border-negativo text-xs"
                    >
                      <div className="flex justify-between items-center text-[10px] text-negativo font-semibold">
                        <span>Contexto: {err.context}</span>
                        <span>{err.timestamp}</span>
                      </div>
                      <p className="font-mono text-[11px] text-texto mt-1 break-all">
                        {err.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

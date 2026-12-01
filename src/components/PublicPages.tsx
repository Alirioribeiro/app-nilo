import React from 'react';
import { Shield, FileText, Trash2, ArrowLeft } from 'lucide-react';

interface PublicPagesProps {
  path: string;
  onBack: () => void;
}

export const PublicPages: React.FC<PublicPagesProps> = ({ path, onBack }) => {
  const isPrivacidade = path === '/privacidade';
  const isTermos = path === '/termos';
  const isExcluir = path === '/excluir-conta';

  return (
    <div className="min-h-screen bg-fundo text-texto flex flex-col">
      <header className="sticky top-0 z-30 bg-superficie border-b border-divisor px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center hover:bg-divisor transition-colors"
            aria-label="Voltar ao aplicativo"
          >
            <ArrowLeft size={22} />
          </button>
          <div>
            <span className="font-display text-lg font-bold text-petroleo">Nilo</span>
            <span className="text-xs text-texto-secundario block">Finanças e Investimentos</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[800px] w-full mx-auto p-4 sm:p-8 space-y-6">
        {isPrivacidade && (
          <div className="bg-superficie rounded-2xl p-6 sm:p-8 border border-borda-sutil shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-petroleo mb-2">
              <Shield size={28} />
              <h1 className="font-display text-2xl font-bold">Política de Privacidade</h1>
            </div>
            <p className="text-xs text-texto-secundario">Última atualização: 30 de novembro de 2026</p>

            <div className="space-y-4 text-sm text-texto leading-relaxed">
              <p>
                O aplicativo <strong>Nilo</strong> ("Nilo — Finanças e Investimentos") respeita a sua privacidade e compromete-se a proteger os dados pessoais informados por você.
              </p>
              
              <h2 className="font-display font-bold text-base text-petroleo pt-2">1. Coleta de Dados</h2>
              <p>
                O Nilo armazena localmente em seu dispositivo (via localStorage) e/ou opcionalmente em infraestrutura segura os dados de lançamentos financeiros, carteira de investimentos, metas e configurações. Nenhum dado financeiro sensível é compartilhado com terceiros para fins publicitários.
              </p>

              <h2 className="font-display font-bold text-base text-petroleo pt-2">2. Contato do Encarregado (DPO)</h2>
              <p>
                Para dúvidas, solicitações ou exercício de direitos referentes à LGPD (Lei Geral de Proteção de Dados), entre em contato com o responsável:
              </p>
              <div className="p-3 bg-superficie-suave rounded-xl border border-borda-sutil space-y-1">
                <p><strong>Responsável:</strong> [PREENCHER: Nome do responsável / DPO]</p>
                <p><strong>E-mail de contato:</strong> [PREENCHER: contato@seudominio.com.br]</p>
              </div>
            </div>
          </div>
        )}

        {isTermos && (
          <div className="bg-superficie rounded-2xl p-6 sm:p-8 border border-borda-sutil shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-petroleo mb-2">
              <FileText size={28} />
              <h1 className="font-display text-2xl font-bold">Termos de Uso</h1>
            </div>
            <p className="text-xs text-texto-secundario">Última atualização: 30 de novembro de 2026</p>

            <div className="space-y-4 text-sm text-texto leading-relaxed">
              <p>
                Ao utilizar o aplicativo <strong>Nilo</strong>, você concorda com os presentes termos. O Nilo é uma ferramenta educacional e de organização financeira pessoal.
              </p>

              <h2 className="font-display font-bold text-base text-petroleo pt-2">1. Natureza da Ferramenta</h2>
              <p className="p-3 bg-destaque-amarelo/10 border border-destaque-amarelo/30 rounded-xl text-petroleo font-medium">
                O Nilo é uma ferramenta de organização e educação financeira. Não é banco e não oferece recomendação de investimento.
              </p>

              <h2 className="font-display font-bold text-base text-petroleo pt-2">2. Suporte e Contato</h2>
              <p>
                Em caso de dúvidas sobre estes Termos de Uso, entre em contato através do e-mail:
              </p>
              <div className="p-3 bg-superficie-suave rounded-xl border border-borda-sutil space-y-1">
                <p><strong>Suporte Nilo:</strong> [PREENCHER: suporte@seudominio.com.br]</p>
              </div>
            </div>
          </div>
        )}

        {isExcluir && (
          <div className="bg-superficie rounded-2xl p-6 sm:p-8 border border-borda-sutil shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-petroleo mb-2">
              <Trash2 size={28} className="text-vermelho" />
              <h1 className="font-display text-2xl font-bold">Exclusão de Conta e Dados</h1>
            </div>
            <p className="text-xs text-texto-secundario">Orientações sobre privacidade e remoção de dados</p>

            <div className="space-y-4 text-sm text-texto leading-relaxed">
              <p>
                O Nilo permite que você exerça o direito de exclusão total de seus dados a qualquer momento diretamente pelo aplicativo ou mediante solicitação.
              </p>

              <h2 className="font-display font-bold text-base text-petroleo pt-2">Como excluir seus dados no aplicativo:</h2>
              <ol className="list-decimal pl-5 space-y-2 text-texto">
                <li>Abra o aplicativo Nilo em seu dispositivo.</li>
                <li>Vá até o <strong>Menu</strong> &gt; <strong>Configurações</strong> (ou clique no ícone do seu perfil / Entrar).</li>
                <li>Selecione a opção <strong>"Apagar todos os dados"</strong> ou <strong>"Excluir conta"</strong>.</li>
                <li>Confirme a exclusão. Todos os registros locais de transações, carteira, metas e perfil serão imediatamente apagados do armazenamento do dispositivo e da nuvem vinculada.</li>
              </ol>

              <h2 className="font-display font-bold text-base text-petroleo pt-2">Solicitação por E-mail</h2>
              <p>
                Caso encontre dificuldades para acessar o aplicativo, você pode solicitar a remoção completa enviando um e-mail para:
              </p>
              <div className="p-3 bg-superficie-suave rounded-xl border border-borda-sutil space-y-1">
                <p><strong>E-mail de exclusão:</strong> [PREENCHER: privacidade@seudominio.com.br]</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

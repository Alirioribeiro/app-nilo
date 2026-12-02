import type { AssetClass, SectorCategory } from '../types/nilo';

export interface B3CatalogEntry {
  ticker: string;
  name: string;
  assetClass: AssetClass;
  sector: SectorCategory;
  typeLabel: 'Ação ON' | 'Ação PN' | 'Unit' | 'FII' | 'FIAGRO' | 'ETF' | 'BDR';
  isBankOrInsurer?: boolean;
}

export function normalizeB3Ticker(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\.SA$/i, '')
    .replace(/[^A-Z0-9]/g, '');
}

export function inferAssetMetadataFromTicker(rawTicker: string, rawName?: string): {
  ticker: string;
  name: string;
  assetClass: AssetClass;
  sector: SectorCategory;
  typeLabel: B3CatalogEntry['typeLabel'];
  isBankOrInsurer: boolean;
} {
  const ticker = normalizeB3Ticker(rawTicker);
  const exact = B3_CATALOG.find((item) => item.ticker === ticker);
  if (exact) {
    return {
      ticker: exact.ticker,
      name: rawName?.trim() || exact.name,
      assetClass: exact.assetClass,
      sector: exact.sector,
      typeLabel: exact.typeLabel,
      isBankOrInsurer: Boolean(exact.isBankOrInsurer),
    };
  }

  const suffix = ticker.match(/\d{1,2}$/)?.[0] ?? '';
  const isBdr = suffix === '34' || suffix === '35' || suffix === '32' || suffix === '33' || suffix === '39';
  const isUnit = suffix === '11' && /^(TAEE|KLBN|SANB|ALUP|SAPR|BPAC|ENGI|BIDI|SULA|TIET|IGTI)/.test(ticker);
  const isEtf = suffix === '11' && /^(BOVA|IVVB|SMAL|DIVO|HASH|NASD|SPXI|IMAB|B5P2|MATB|PIBB|FIND|ECOO|GOLD|BOVV|BBSD|XFIX|QBTC)/.test(ticker);
  const isFiagro = suffix === '11' && /^(KNCA|VGIA|RZAG|FGAA|XPCA|RURA|BBGO|CPTR|GCRA|JGPX|LSAG|NCRA|OIAG|SNAG)/.test(ticker);
  const isFii = suffix === '11' && !isUnit && !isEtf && !isFiagro;
  const isBank = /^(ITUB|ITSA|BBDC|SANB|BBAS|BPAC|BBSE|CXSE|BRSR|ABCB|BMGB|BPAN|PSSA|WIZC|IRBR|B3SA)/.test(ticker);

  const assetClass: AssetClass = isBdr
    ? 'BDRs'
    : isUnit
    ? 'Units'
    : isEtf
    ? 'ETFs'
    : isFiagro
    ? 'FIAGROs'
    : isFii
    ? 'FIIs'
    : 'Ações';

  const typeLabel: B3CatalogEntry['typeLabel'] = isBdr
    ? 'BDR'
    : isUnit
    ? 'Unit'
    : isEtf
    ? 'ETF'
    : isFiagro
    ? 'FIAGRO'
    : isFii
    ? 'FII'
    : suffix === '4' || suffix === '5' || suffix === '6'
    ? 'Ação PN'
    : 'Ação ON';

  const sector: SectorCategory = isBdr
    ? 'BDRs / Tecnologia Global'
    : isEtf
    ? 'Índice Amplo'
    : isFiagro
    ? 'FIAGRO'
    : isFii
    ? 'FII Híbrido / Renda Urbana'
    : isBank
    ? 'Bancos e Financeiro'
    : /^(VALE|GGBR|GOAU|CSNA|USIM|CMIN|PETR|PRIO|RECV|BRAV|CSAN|RAIZ)/.test(ticker)
    ? 'Mineração e Siderurgia'
    : /^(ELET|CMIG|CPLE|CPFE|EGIE|TAEE|TRPL|ISAE|EQTL|ENEV|NEOE|ALUP|AURE|SAPR|SBSP|CSMG)/.test(ticker)
    ? 'Energia Elétrica'
    : 'Indústria e Bens de Capital';

  return {
    ticker,
    name: rawName?.trim() || ticker,
    assetClass,
    sector,
    typeLabel,
    isBankOrInsurer: isBank,
  };
}

export const B3_CATALOG: B3CatalogEntry[] = [
  // Ações ON e PN
  { ticker: 'PETR4', name: 'Petrobras PN', assetClass: 'Ações', sector: 'Mineração e Siderurgia', typeLabel: 'Ação PN' },
  { ticker: 'PETR3', name: 'Petrobras ON', assetClass: 'Ações', sector: 'Mineração e Siderurgia', typeLabel: 'Ação ON' },
  { ticker: 'VALE3', name: 'Vale ON', assetClass: 'Ações', sector: 'Mineração e Siderurgia', typeLabel: 'Ação ON' },
  { ticker: 'ITUB4', name: 'Itaú Unibanco PN', assetClass: 'Ações', sector: 'Bancos e Financeiro', typeLabel: 'Ação PN', isBankOrInsurer: true },
  { ticker: 'ITSA4', name: 'Itaúsa PN', assetClass: 'Ações', sector: 'Bancos e Financeiro', typeLabel: 'Ação PN', isBankOrInsurer: true },
  { ticker: 'BBAS3', name: 'Banco do Brasil ON', assetClass: 'Ações', sector: 'Bancos e Financeiro', typeLabel: 'Ação ON', isBankOrInsurer: true },
  { ticker: 'BBDC4', name: 'Bradesco PN', assetClass: 'Ações', sector: 'Bancos e Financeiro', typeLabel: 'Ação PN', isBankOrInsurer: true },
  { ticker: 'BBSE3', name: 'BB Seguridade ON', assetClass: 'Ações', sector: 'Bancos e Financeiro', typeLabel: 'Ação ON', isBankOrInsurer: true },
  { ticker: 'CXSE3', name: 'Caixa Seguridade ON', assetClass: 'Ações', sector: 'Bancos e Financeiro', typeLabel: 'Ação ON', isBankOrInsurer: true },
  { ticker: 'B3SA3', name: 'B3 S.A. ON', assetClass: 'Ações', sector: 'Bancos e Financeiro', typeLabel: 'Ação ON', isBankOrInsurer: true },
  { ticker: 'WEGE3', name: 'WEG ON', assetClass: 'Ações', sector: 'Indústria e Bens de Capital', typeLabel: 'Ação ON' },
  { ticker: 'EGIE3', name: 'Engie Brasil ON', assetClass: 'Ações', sector: 'Energia Elétrica', typeLabel: 'Ação ON' },
  { ticker: 'ELET3', name: 'Eletrobras ON', assetClass: 'Ações', sector: 'Energia Elétrica', typeLabel: 'Ação ON' },
  { ticker: 'ELET6', name: 'Eletrobras PNB', assetClass: 'Ações', sector: 'Energia Elétrica', typeLabel: 'Ação PN' },
  { ticker: 'CMIG4', name: 'Cemig PN', assetClass: 'Ações', sector: 'Energia Elétrica', typeLabel: 'Ação PN' },
  { ticker: 'CPLE6', name: 'Copel PNB', assetClass: 'Ações', sector: 'Energia Elétrica', typeLabel: 'Ação PN' },
  { ticker: 'EQTL3', name: 'Equatorial ON', assetClass: 'Ações', sector: 'Energia Elétrica', typeLabel: 'Ação ON' },
  { ticker: 'SBSP3', name: 'Sabesp ON', assetClass: 'Ações', sector: 'Energia Elétrica', typeLabel: 'Ação ON' },
  { ticker: 'ISAE4', name: 'ISA Energia Brasil PN', assetClass: 'Ações', sector: 'Energia Elétrica', typeLabel: 'Ação PN' },
  { ticker: 'SUZB3', name: 'Suzano ON', assetClass: 'Ações', sector: 'Indústria e Bens de Capital', typeLabel: 'Ação ON' },
  { ticker: 'PRIO3', name: 'Prio ON', assetClass: 'Ações', sector: 'Mineração e Siderurgia', typeLabel: 'Ação ON' },
  { ticker: 'GGBR4', name: 'Gerdau PN', assetClass: 'Ações', sector: 'Mineração e Siderurgia', typeLabel: 'Ação PN' },
  { ticker: 'ABEV3', name: 'Ambev ON', assetClass: 'Ações', sector: 'Indústria e Bens de Capital', typeLabel: 'Ação ON' },
  { ticker: 'VIVT3', name: 'Telefônica Brasil (Vivo) ON', assetClass: 'Ações', sector: 'Indústria e Bens de Capital', typeLabel: 'Ação ON' },
  { ticker: 'RADL3', name: 'Raia Drogasil ON', assetClass: 'Ações', sector: 'Indústria e Bens de Capital', typeLabel: 'Ação ON' },
  { ticker: 'EMBR3', name: 'Embraer ON', assetClass: 'Ações', sector: 'Indústria e Bens de Capital', typeLabel: 'Ação ON' },
  { ticker: 'RENT3', name: 'Localiza ON', assetClass: 'Ações', sector: 'Indústria e Bens de Capital', typeLabel: 'Ação ON' },

  // Units
  { ticker: 'TAEE11', name: 'Taesa Unit', assetClass: 'Units', sector: 'Energia Elétrica', typeLabel: 'Unit' },
  { ticker: 'KLBN11', name: 'Klabin Unit', assetClass: 'Units', sector: 'Indústria e Bens de Capital', typeLabel: 'Unit' },
  { ticker: 'SANB11', name: 'Santander Brasil Unit', assetClass: 'Units', sector: 'Bancos e Financeiro', typeLabel: 'Unit', isBankOrInsurer: true },
  { ticker: 'ALUP11', name: 'Alupar Unit', assetClass: 'Units', sector: 'Energia Elétrica', typeLabel: 'Unit' },
  { ticker: 'SAPR11', name: 'Sanepar Unit', assetClass: 'Units', sector: 'Energia Elétrica', typeLabel: 'Unit' },
  { ticker: 'BPAC11', name: 'BTG Pactual Unit', assetClass: 'Units', sector: 'Bancos e Financeiro', typeLabel: 'Unit', isBankOrInsurer: true },
  { ticker: 'ENGI11', name: 'Energisa Unit', assetClass: 'Units', sector: 'Energia Elétrica', typeLabel: 'Unit' },

  // FIIs
  { ticker: 'HGLG11', name: 'CSHG Logística FII', assetClass: 'FIIs', sector: 'FII Logística', typeLabel: 'FII' },
  { ticker: 'MXRF11', name: 'Maxi Renda FII', assetClass: 'FIIs', sector: 'FII Recebíveis (Papel)', typeLabel: 'FII' },
  { ticker: 'XPML11', name: 'XP Malls FII', assetClass: 'FIIs', sector: 'FII Híbrido / Renda Urbana', typeLabel: 'FII' },
  { ticker: 'KNRI11', name: 'Kinea Renda Imobiliária FII', assetClass: 'FIIs', sector: 'FII Híbrido / Renda Urbana', typeLabel: 'FII' },
  { ticker: 'BTLG11', name: 'BTG Pactual Logística FII', assetClass: 'FIIs', sector: 'FII Logística', typeLabel: 'FII' },
  { ticker: 'KNCR11', name: 'Kinea Rendimentos Imobiliários FII', assetClass: 'FIIs', sector: 'FII Recebíveis (Papel)', typeLabel: 'FII' },
  { ticker: 'VISC11', name: 'Vinci Shopping Centers FII', assetClass: 'FIIs', sector: 'FII Híbrido / Renda Urbana', typeLabel: 'FII' },
  { ticker: 'XPLG11', name: 'XP Log FII', assetClass: 'FIIs', sector: 'FII Logística', typeLabel: 'FII' },
  { ticker: 'CPTS11', name: 'Capitânia Securities II FII', assetClass: 'FIIs', sector: 'FII Recebíveis (Papel)', typeLabel: 'FII' },
  { ticker: 'TRXF11', name: 'TRX Real Estate FII', assetClass: 'FIIs', sector: 'FII Híbrido / Renda Urbana', typeLabel: 'FII' },
  { ticker: 'BRCO11', name: 'Bresco Logística FII', assetClass: 'FIIs', sector: 'FII Logística', typeLabel: 'FII' },
  { ticker: 'RECR11', name: 'REC Recebíveis Imobiliários FII', assetClass: 'FIIs', sector: 'FII Recebíveis (Papel)', typeLabel: 'FII' },
  { ticker: 'IRDM11', name: 'Iridium Recebíveis Imobiliários FII', assetClass: 'FIIs', sector: 'FII Recebíveis (Papel)', typeLabel: 'FII' },
  { ticker: 'GGRC11', name: 'GGR Covepi Renda FII', assetClass: 'FIIs', sector: 'FII Logística', typeLabel: 'FII' },

  // FIAGROs
  { ticker: 'KNCA11', name: 'Kinea Crédito Agro FIAGRO', assetClass: 'FIAGROs', sector: 'FIAGRO', typeLabel: 'FIAGRO' },
  { ticker: 'VGIA11', name: 'Valora CRA FIAGRO', assetClass: 'FIAGROs', sector: 'FIAGRO', typeLabel: 'FIAGRO' },
  { ticker: 'RZAG11', name: 'Riza Agro FIAGRO', assetClass: 'FIAGROs', sector: 'FIAGRO', typeLabel: 'FIAGRO' },
  { ticker: 'FGAA11', name: 'FG/Agro FIAGRO', assetClass: 'FIAGROs', sector: 'FIAGRO', typeLabel: 'FIAGRO' },
  { ticker: 'XPCA11', name: 'XP Crédito Agrícola FIAGRO', assetClass: 'FIAGROs', sector: 'FIAGRO', typeLabel: 'FIAGRO' },
  { ticker: 'RURA11', name: 'Itaú Asset Rural FIAGRO', assetClass: 'FIAGROs', sector: 'FIAGRO', typeLabel: 'FIAGRO' },

  // ETFs
  { ticker: 'BOVA11', name: 'iShares Ibovespa ETF', assetClass: 'ETFs', sector: 'Índice Amplo', typeLabel: 'ETF' },
  { ticker: 'IVVB11', name: 'iShares S&P 500 BRL ETF', assetClass: 'ETFs', sector: 'Índice Amplo', typeLabel: 'ETF' },
  { ticker: 'SMAL11', name: 'iShares Small Cap ETF', assetClass: 'ETFs', sector: 'Índice Amplo', typeLabel: 'ETF' },
  { ticker: 'DIVO11', name: 'It Now IDIV Dividendos ETF', assetClass: 'ETFs', sector: 'Índice Amplo', typeLabel: 'ETF' },
  { ticker: 'HASH11', name: 'Hashdex Nasdaq Crypto ETF', assetClass: 'ETFs', sector: 'Índice Amplo', typeLabel: 'ETF' },
  { ticker: 'NASD11', name: 'Trend Nasdaq 100 ETF', assetClass: 'ETFs', sector: 'Índice Amplo', typeLabel: 'ETF' },
  { ticker: 'IMAB11', name: 'It Now IMA-B Renda Fixa ETF', assetClass: 'ETFs', sector: 'Títulos Públicos', typeLabel: 'ETF' },

  // BDRs
  { ticker: 'AAPL34', name: 'Apple Inc. BDR', assetClass: 'BDRs', sector: 'BDRs / Tecnologia Global', typeLabel: 'BDR' },
  { ticker: 'MSFT34', name: 'Microsoft Corp. BDR', assetClass: 'BDRs', sector: 'BDRs / Tecnologia Global', typeLabel: 'BDR' },
  { ticker: 'NVDC34', name: 'NVIDIA Corp. BDR', assetClass: 'BDRs', sector: 'BDRs / Tecnologia Global', typeLabel: 'BDR' },
  { ticker: 'GOGL34', name: 'Alphabet Inc. (Google) BDR', assetClass: 'BDRs', sector: 'BDRs / Tecnologia Global', typeLabel: 'BDR' },
  { ticker: 'AMZO34', name: 'Amazon.com Inc. BDR', assetClass: 'BDRs', sector: 'BDRs / Tecnologia Global', typeLabel: 'BDR' },
  { ticker: 'MELI34', name: 'MercadoLibre Inc. BDR', assetClass: 'BDRs', sector: 'BDRs / Tecnologia Global', typeLabel: 'BDR' },
  { ticker: 'MUTC34', name: 'Micron Technology BDR', assetClass: 'BDRs', sector: 'BDRs / Tecnologia Global', typeLabel: 'BDR' },
];

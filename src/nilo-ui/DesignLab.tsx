import { useState } from 'react';
import { NiloCard, NiloButton, NiloStat } from './primitives';
import './champagne.css';

export function DesignLab() {
  const [count,setCount] = useState(0);
  return <main data-nilo-theme="champagne" className="nilo-container py-6 space-y-4 min-h-screen">
    <h1 className="text-2xl font-bold">Nilo Design Lab</h1>
    <p className="text-sm text-texto-secundario">Ambiente de componentes. Dados fictícios; sem acesso a contas ou API.</p>
    <NiloCard className="p-4 space-y-3">
      <NiloStat label="Patrimônio demonstrativo" value="R$ 10.501,60" />
      <NiloButton className="rounded-xl bg-acao text-superficie px-4" onClick={()=>setCount(n=>n+1)}>Testar interação</NiloButton>
      <p role="status">Toques: {count}</p>
      <NiloButton disabled className="rounded-xl bg-superficie-suave px-4 opacity-60">Indisponível</NiloButton>
    </NiloCard>
  </main>;
}

// Yahoo chartPreviousClose may refer to the start of a multi-session range,
// not to the immediately preceding trading session. Never use it as daily basis.
export function saoPauloSession(epochSeconds:number): string {
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(epochSeconds*1000));
  const part=(name:string)=>parts.find(p=>p.type===name)?.value??'';
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function dailyVariation(price:number,meta:{regularMarketChangePercent?:number;regularMarketTime?:number;previousClose?:number},timestamps:number[],closes:(number|null)[],now=Date.now()/1000):number {
  if(typeof meta.regularMarketChangePercent==='number'&&Number.isFinite(meta.regularMarketChangePercent))return meta.regularMarketChangePercent;
  const quoteDay=saoPauloSession(meta.regularMarketTime??now);
  const previous=timestamps.map((t,i)=>({t,c:closes[i]})).filter(x=>Number.isFinite(x.t)&&saoPauloSession(x.t)<quoteDay&&typeof x.c==='number'&&Number.isFinite(x.c)&&x.c>0).sort((a,b)=>b.t-a.t)[0]?.c;
  const prev=previous??meta.previousClose;
  return typeof prev==='number'&&Number.isFinite(prev)&&prev>0?(price-prev)/prev*100:0;
}

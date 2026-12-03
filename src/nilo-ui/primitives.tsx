import type { ComponentPropsWithoutRef } from 'react';

export function NiloCard({className='',...props}: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className={`nilo-cartao ${className}`} />;
}
export function NiloButton({className='',type='button',...props}: ComponentPropsWithoutRef<'button'>) {
  return <button {...props} type={type} className={`nilo-botao ${className}`} />;
}
export function NiloStat({label,value}: {label:string;value:string}) {
  return <div><p className="text-sm text-texto-secundario">{label}</p><p className="nilo-numero text-xl font-semibold text-texto">{value}</p></div>;
}

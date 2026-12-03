// Production and remote PostgreSQL connections must verify the certificate and hostname.
export function requiresDatabaseTls(host: string, env: NodeJS.ProcessEnv): boolean {
  const local = ['localhost','127.0.0.1','::1','[::1]'].includes(host.toLowerCase());
  return env.SQL_SSL === 'true' || env.NODE_ENV === 'production' || !local;
}
export function secureDatabaseUrl(raw: string, env: NodeJS.ProcessEnv): string {
  const url = new URL(raw);
  const mode = url.searchParams.get('sslmode');
  if (requiresDatabaseTls(url.hostname,env) || (mode !== null && mode !== 'disable') || url.searchParams.has('ssl')) {
    url.searchParams.delete('ssl');
    url.searchParams.delete('uselibpqcompat');
    url.searchParams.set('sslmode','verify-full');
  }
  return url.toString();
}

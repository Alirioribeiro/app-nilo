import type { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!adminAuth) {
    res.status(503).json({ error: 'Nuvem indisponível' });
    return;
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token de autenticação ausente.' });
    return;
  }

  const idToken = header.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Token de autenticação inválido.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken, true);
    if (!decoded.email_verified && req.method !== 'DELETE') { res.status(403).json({error:'Verifique seu e-mail antes de acessar a nuvem.'}); return; }
    req.user = {
      uid: decoded.uid,
      email: typeof decoded.email === 'string' ? decoded.email : '',
      name: typeof decoded.name === 'string' ? decoded.name : 'Investidor Nilo',
    };
    next();
  } catch {
    res.status(401).json({ error: 'Sessão expirada ou token inválido.' });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  if (!adminAuth) {
    next();
    return;
  }

  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const idToken = header.slice('Bearer '.length).trim();
    if (idToken) {
      try {
        const decoded = await adminAuth.verifyIdToken(idToken, true);
        req.user = {
          uid: decoded.uid,
          email: typeof decoded.email === 'string' ? decoded.email : '',
          name: typeof decoded.name === 'string' ? decoded.name : 'Investidor Nilo',
        };
      } catch {
        // Ignore invalid optional token for public read routes
      }
    }
  }
  next();
}

import { headers } from 'next/headers';
import * as z from 'zod';
import { apiUrl, ForbiddenError } from '.';

const consentDetailsSchema = z.object({
  missingOIDCScope: z.optional(z.array(z.string())),
  missingOIDCClaims: z.optional(z.array(z.string())),
  missingResourceScopes: z.optional(z.record(z.string(), z.array(z.string()))),
});
export type ConsentDetails = z.infer<typeof consentDetailsSchema>;

const oauthClientSchema = z.object({
  name: z.string().optional(),
  uri: z.string().optional(),
  logoUri: z.string().optional(),
  contacts: z.string().array().optional(),
});
export type OAuthClient = z.infer<typeof oauthClientSchema>;

const interactionDetailsSchema = z.object({
  prompt: z.union([
    z.object({
      name: z.literal('login'),
    }),
    z.object({
      name: z.literal('consent'),
      details: consentDetailsSchema,
    }),
  ]),
  params: z.object({
    client_id: z.string().optional(),
    scope: z.string().or(z.string().array()).optional(),
  }),
  client: oauthClientSchema.optional(),
});
export type InteractionDetails = z.infer<typeof interactionDetailsSchema>;

export class InteractionGoneError extends Error {}

export async function getInteractionDetails(uid: string): Promise<InteractionDetails> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl(`/oauth/${uid}/details`), {
    method: 'get',
    headers: { cookie },
  });
  // The provider answers 400 (invalid_request) for an interaction that is unknown, ended or expired.
  if (resp.status === 400) {
    throw new InteractionGoneError('interaction ended or expired');
  }
  if (!resp.ok) {
    console.error(await resp.text());
    throw new ForbiddenError('토큰 확인에 실패했습니다.');
  }

  const rawBody = await resp.json();
  const body = interactionDetailsSchema.parse(rawBody);
  return body;
}

const pendingSignOutSchema = z.object({
  xsrf: z.string(),
  client: oauthClientSchema.optional(),
});
export type PendingSignOut = z.infer<typeof pendingSignOutSchema>;

export async function getPendingSignOut(): Promise<PendingSignOut | null> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl('/oauth/end-session'), {
    method: 'get',
    headers: { cookie },
    cache: 'no-store',
  });
  // The provider answers 404 when the session holds no end-session request to confirm.
  if (resp.status === 404) {
    return null;
  }
  if (!resp.ok) {
    console.error(await resp.text());
    throw new Error('로그아웃 요청을 확인하는 데 실패했습니다.');
  }

  return pendingSignOutSchema.parse(await resp.json());
}

const signedOutDetailsSchema = z.object({
  client: oauthClientSchema.optional(),
});

export async function getSignedOutClient(clientId: string): Promise<OAuthClient | undefined> {
  const query = new URLSearchParams({ client_id: clientId });
  const resp = await fetch(apiUrl(`/oauth/end-session/success?${query}`), {
    method: 'get',
  });
  if (!resp.ok) {
    console.error(await resp.text());
    throw new Error('로그아웃한 앱을 확인하는 데 실패했습니다.');
  }

  return signedOutDetailsSchema.parse(await resp.json()).client;
}

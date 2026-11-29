'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { revalidateSession } from '@/api/session';
import Button from '@/components/Button';
import EmailAttachForm from '@/components/EmailAttachForm';
import { followRedirect } from '@/components/followRedirect';
import useLocaleDict from '@/components/LocaleDict';
import { useToast } from '@/components/NotificationContext';

export default function SignInForm() {
  const router = useRouter();
  const { dict } = useLocaleDict();
  const searchParams = useSearchParams();
  const oauthUid = searchParams.get('uid');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pendingSignIn, setPendingSignIn] = useState(false);
  const [deactivated, setDeactivated] = useState(false);
  const [interactionGone, setInteractionGone] = useState(false);
  const [attachToken, setAttachToken] = useState<string | null>(null);
  const showToast = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pendingSignIn) {
      return;
    }
    if (username === '' || password === '') {
      return;
    }

    try {
      setPendingSignIn(true);
      setDeactivated(false);
      setInteractionGone(false);
      const path = oauthUid
        ? `/oauth/${encodeURIComponent(oauthUid)}/action/login`
        : '/session/signin';
      const resp = await fetch(path, {
        method: 'post',
        body: JSON.stringify({
          username,
          password,
        }),
        credentials: 'same-origin',
        headers: {
          'content-type': 'application/json',
        },
      });

      if (!resp.ok) {
        const body: { error?: unknown; attachToken?: unknown } | null = resp.status === 403
          ? await resp.json().catch(() => null)
          : null;
        if (body?.error === 'account_deactivated') {
          setDeactivated(true);
        } else if (body?.error === 'email_required' && typeof body.attachToken === 'string') {
          setAttachToken(body.attachToken);
        } else if (oauthUid && resp.status === 400) {
          setInteractionGone(true);
        } else {
          showToast({
            type: 'error',
            message: dict.error.signIn,
          });
        }
        setPendingSignIn(false);
        return;
      }

      if (oauthUid) {
        followRedirect(router, (await resp.json()).redirectTo);
      } else {
        revalidateSession();
      }
    } catch (e) {
      console.error(e);
      showToast({
        type: 'error',
        message: dict.error.unknown,
      });
      setPendingSignIn(false);
      return;
    }
  }

  if (attachToken !== null) {
    return (
      <EmailAttachForm
        attachToken={attachToken}
        uid={oauthUid ?? undefined}
        onDone={revalidateSession}
        onCancel={() => setAttachToken(null)}
      />
    );
  }

  return (
    <form
      className="flex flex-col items-stretch space-y-1 w-full max-w-xs mx-auto"
      onSubmit={handleSubmit}
    >
      <label className="flex flex-row items-baseline">
        <div className="w-20 flex-none text-right mr-2">{dict.signIn.username}</div>
        <input
          className="min-w-0 flex-1 bg-transparent border rounded p-1"
          required
          pattern="[a-z][a-z0-9]+"
          autoComplete="username"
          value={username}
          onChange={e => setUsername(e.target.value)}
        />
      </label>
      <label className="flex flex-row items-baseline">
        <div className="w-20 flex-none text-right mr-2">{dict.signIn.password}</div>
        <input
          className="min-w-0 flex-1 bg-transparent border rounded p-1"
          type="password"
          required
          minLength={8}
          autoComplete="off"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />
      </label>
      <Button className="font-bold" type="submit" disabled={pendingSignIn}>
        {dict.signIn.signInButton}
      </Button>
      {deactivated && <p className="text-important" role="alert">{dict.signIn.deactivated}</p>}
      {interactionGone && (
        <p className="text-important" role="alert">{dict.emailAttach.errors.interactionGone}</p>
      )}
    </form>
  );
}

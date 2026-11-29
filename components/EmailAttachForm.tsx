'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import Button from '@/components/Button';
import { followRedirect } from '@/components/followRedirect';
import useLocaleDict from '@/components/LocaleDict';

type Props = {
  attachToken: string;
  uid?: string;
  onDone: () => void;
  onCancel?: () => void;
};

type Status = {
  type: 'info' | 'error';
  message: string;
};

type FocusRequest = {
  field: 'email' | 'code';
};

export default function EmailAttachForm({ attachToken, uid, onDone, onCancel }: Props) {
  const router = useRouter();
  const { dict } = useLocaleDict();
  const errors = dict.emailAttach.errors;

  const [emailLocal, setEmailLocal] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>({ field: 'email' });
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusRequest?.field === 'email') {
      emailRef.current?.focus();
    } else if (focusRequest?.field === 'code') {
      codeRef.current?.focus();
    }
  }, [focusRequest]);

  async function sendError(resp: Response): Promise<string> {
    switch (resp.status) {
      case 400:
        return errors.invalid;
      case 401:
        return errors.expired;
      case 409:
        return errors.inUse;
      case 429:
        return errors.limit;
      case 502: {
        const body: { error?: unknown } | null = await resp.json().catch(() => null);
        return body?.error === 'mail_failed' ? errors.mailFailed : errors.unknown;
      }
      default:
        return errors.unknown;
    }
  }

  function confirmError(httpStatus: number): string {
    switch (httpStatus) {
      case 400:
        return uid ? errors.interactionGone : errors.unknown;
      case 401:
        return errors.code;
      default:
        return errors.unknown;
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (pending) {
      return;
    }

    try {
      setPending(true);
      setStatus(null);
      const resp = await fetch('/session/email-attach/send', {
        method: 'post',
        body: JSON.stringify({ attachToken, emailLocal }),
        credentials: 'same-origin',
        headers: {
          'content-type': 'application/json',
        },
      });

      if (!resp.ok) {
        if (resp.status === 401) {
          setSent(false);
          setCode('');
        }
        setStatus({ type: 'error', message: await sendError(resp) });
        return;
      }

      setSent(true);
      setCode('');
      setStatus({ type: 'info', message: dict.emailAttach.sent });
      setFocusRequest({ field: 'code' });
    } catch (e) {
      console.error(e);
      setStatus({ type: 'error', message: errors.unknown });
    } finally {
      setPending(false);
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (pending) {
      return;
    }

    try {
      setPending(true);
      setStatus(null);
      const path = uid
        ? `/oauth/${encodeURIComponent(uid)}/action/email-confirm`
        : '/session/email-attach/confirm';
      const resp = await fetch(path, {
        method: 'post',
        body: JSON.stringify({ attachToken, code }),
        credentials: 'same-origin',
        headers: {
          'content-type': 'application/json',
        },
      });

      if (!resp.ok) {
        setStatus({ type: 'error', message: confirmError(resp.status) });
        setPending(false);
        return;
      }

      if (uid) {
        followRedirect(router, (await resp.json()).redirectTo);
      } else {
        onDone();
      }
    } catch (e) {
      console.error(e);
      setStatus({ type: 'error', message: errors.unknown });
      setPending(false);
    }
  }

  function handleEditAddress() {
    setSent(false);
    setCode('');
    setStatus(null);
    setFocusRequest({ field: 'email' });
  }

  return (
    <section className="flex flex-col items-stretch space-y-2 w-full max-w-sm mx-auto">
      <h2 className="text-h2">{dict.emailAttach.title}</h2>
      <p>{dict.emailAttach.hint}</p>
      <form className="flex flex-row flex-wrap items-baseline gap-2" onSubmit={handleSend}>
        <div className="flex-1 min-w-48 flex flex-row items-baseline gap-1">
          <input
            ref={emailRef}
            className="min-w-0 flex-1 bg-transparent border rounded p-1 disabled:opacity-50"
            aria-label={dict.emailAttach.emailLabel}
            required
            pattern="[A-Za-z0-9._\-]{1,64}"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            disabled={sent}
            readOnly={pending}
            value={emailLocal}
            onChange={e => setEmailLocal(e.target.value.trim().replace(/@snu\.ac\.kr$/i, ''))}
          />
          <span className="flex-none">@snu.ac.kr</span>
        </div>
        <Button
          className="flex-none px-2 font-bold"
          color="primary"
          type="submit"
          disabled={pending}
        >
          {sent ? dict.emailAttach.resendButton : dict.emailAttach.sendButton}
        </Button>
      </form>
      {sent && (
        <div className="flex flex-col items-stretch space-y-2">
          <div className="flex flex-row flex-wrap items-baseline justify-between gap-2">
            <span>{dict.emailAttach.sentTo.replace('{}', `${emailLocal}@snu.ac.kr`)}</span>
            <Button
              className="flex-none ml-auto px-2"
              type="button"
              disabled={pending}
              onClick={handleEditAddress}
            >
              {dict.emailAttach.editAddressButton}
            </Button>
          </div>
          <form className="flex flex-row flex-wrap items-baseline gap-2" onSubmit={handleConfirm}>
            <label className="flex-1 min-w-48 flex flex-row items-baseline gap-2">
              <span className="flex-none">{dict.emailAttach.codeLabel}</span>
              <input
                ref={codeRef}
                className="min-w-0 flex-1 bg-transparent border rounded p-1"
                required
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </label>
            <Button
              className="flex-none px-2 font-bold"
              color="primary"
              type="submit"
              disabled={pending}
            >
              {dict.emailAttach.confirmButton}
            </Button>
          </form>
        </div>
      )}
      <output className="block empty:hidden">
        {status?.type === 'info' ? status.message : null}
      </output>
      {status?.type === 'error' && <p className="text-important" role="alert">{status.message}</p>}
      {onCancel && (
        <Button className="self-end px-2" type="button" disabled={pending} onClick={onCancel}>
          {dict.emailAttach.cancelButton}
        </Button>
      )}
    </section>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import Button from '@/components/Button';
import InputField from '@/components/InputField';
import useLocaleDict from '@/components/LocaleDict';
import { useToast } from '@/components/NotificationContext';

type ResultBody = {
  joinedGroups?: string[];
  alreadyMemberGroups?: string[];
  message?: string;
};

export default function EnrollmentCertificateForm() {
  const { dict } = useLocaleDict();
  const d = dict.enrollmentCertificate;
  const showToast = useToast();
  const router = useRouter();

  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contactBefore, contactAfter] = d.errorContact.split('{}');

  const labels = d.groupLabels as Record<string, string>;
  function groupLabel(identifier: string): string {
    return labels[identifier] ?? identifier;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (file == null) {
      setError(d.errorNoFile);
      return;
    }

    setPending(true);
    try {
      const resp = await fetch('/user/enrollment-certificate', {
        method: 'post',
        body: file,
        headers: { 'content-type': 'application/pdf' },
      });
      const body: ResultBody = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        setError(body.message ?? d.errorUnknown);
        return;
      }

      const joined = (body.joinedGroups ?? []).map(groupLabel);
      const already = (body.alreadyMemberGroups ?? []).map(groupLabel);
      if (joined.length > 0) {
        showToast({ type: 'info', message: d.successMessage.replace('{}', joined.join(', ')) });
      } else {
        showToast({ type: 'info', message: d.alreadyMessage.replace('{}', already.join(', ')) });
      }

      setFile(null);
      if (inputRef.current != null) {
        inputRef.current.value = '';
      }
      router.refresh();
    } catch {
      setError(d.errorUnknown);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="flex flex-row flex-wrap justify-end items-end gap-2" onSubmit={handleSubmit}>
      <div className="w-full flex-none md:flex-1">
        <InputField
          ref={inputRef}
          label={d.fileLabel}
          labelClassName=""
          type="file"
          accept="application/pdf,.pdf"
          required
          disabled={pending}
          onChange={e =>
            setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      <Button
        className="flex-none w-full max-w-32 font-bold"
        color="primary"
        type="submit"
        disabled={pending}
      >
        {pending ? d.uploading : d.buttonUpload}
      </Button>
      {error != null && (
        <div role="alert" className="w-full text-important space-y-1">
          <p>{error}</p>
          <p>
            {contactBefore}
            <a className="text-link underline" href="mailto:contact@bacchus.snucse.org">
              {'contact@bacchus.snucse.org'}
            </a>
            {contactAfter}
          </p>
        </div>
      )}
    </form>
  );
}

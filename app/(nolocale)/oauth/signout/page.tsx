import { Metadata } from 'next';
import Link from 'next/link';

import { getPendingSignOut } from '@/api/oauth';
import Button from '@/components/Button';
import { getDictionary, getLocaleFromCookie } from '@/locale';

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await getLocaleFromCookie());
  return {
    title: dict.title.signOut,
  };
}

export default async function SignOutPage() {
  const dict = await getDictionary(await getLocaleFromCookie());
  const pendingSignOut = await getPendingSignOut();

  if (pendingSignOut === null) {
    return (
      <>
        <section className="border rounded p-2 mb-2">
          <p>{dict.signOut.none}</p>
        </section>
        <div className="flex flex-row-reverse">
          <Link className="text-link" href="/">{dict.links.returnToHome}</Link>
        </div>
      </>
    );
  }

  const clientName = pendingSignOut.client?.name;
  const requestNodes: React.ReactNode[] = dict.signOut.request.split('{}');
  requestNodes.splice(1, 0, <strong key="client" className="font-bold">{clientName}</strong>);

  return (
    <section className="border rounded p-2">
      <h2 className="text-h2 mb-2">{dict.title.signOut}</h2>
      {clientName && <p>{requestNodes}</p>}
      <p>{dict.signOut.question}</p>
      <form
        className="flex flex-row-reverse gap-2 mt-2"
        method="post"
        action="/o/session/end/confirm"
      >
        <input type="hidden" name="xsrf" value={pendingSignOut.xsrf} />
        <Button
          className="flex-none min-w-24 px-2 font-bold"
          color="primary"
          type="submit"
          name="logout"
          value="yes"
        >
          {dict.signOut.confirmButton}
        </Button>
        <Button className="flex-none min-w-24 px-2 font-bold" color="accent" type="submit">
          {dict.signOut.stayButton}
        </Button>
      </form>
    </section>
  );
}

import { Metadata } from 'next';
import Link from 'next/link';

import { checkSession } from '@/api';
import { getSignedOutClient } from '@/api/oauth';
import { getDictionary, getLocaleFromCookie } from '@/locale';

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await getLocaleFromCookie());
  return {
    title: dict.title.signOut,
  };
}

type Props = {
  searchParams: Promise<{ client_id?: string | string[] }>;
};

export default async function SignedOutPage(props: Props) {
  const dict = await getDictionary(await getLocaleFromCookie());
  const { client_id: clientIdParam } = await props.searchParams;
  const clientId = Array.isArray(clientIdParam) ? clientIdParam[0] : clientIdParam;

  // client_id comes from the address, which anyone can write: only the name the provider has
  // registered for it is shown, and whether the browser is still signed in is read from the session.
  const [sessionInfo, client] = await Promise.all([
    checkSession(),
    clientId ? getSignedOutClient(clientId) : undefined,
  ]);

  const clientName = client?.name;
  const clientNodes: React.ReactNode[] = dict.signOut.clientDone.split('{}');
  clientNodes.splice(1, 0, <strong key="client" className="font-bold">{clientName}</strong>);

  return (
    <>
      <section className="border rounded p-2 mb-2">
        <h2 className="text-h2 mb-2">{dict.title.signOut}</h2>
        {clientName && <p>{clientNodes}</p>}
        <p>{sessionInfo.signedIn ? dict.signOut.stillSignedIn : dict.signOut.done}</p>
      </section>
      <div className="flex flex-row-reverse">
        <Link className="text-link" href="/">{dict.links.returnToHome}</Link>
      </div>
    </>
  );
}

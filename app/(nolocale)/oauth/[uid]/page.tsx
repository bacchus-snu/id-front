import Link from 'next/link';

import { getInteractionDetails, InteractionGoneError } from '@/api/oauth';

import ClientRedirect from '@/components/ClientRedirect';
import { getDictionary, getLocaleFromCookie } from '@/locale';
import OAuthConsent from './OAuthConsent';

type Props = {
  params: Promise<{
    uid: string;
  }>;
};

export default async function OAuthPage(props: Props) {
  const params = await props.params;

  const {
    uid,
  } = params;

  const interactionDetails = await getInteractionDetails(uid).catch(e => {
    if (e instanceof InteractionGoneError) {
      return null;
    }
    throw e;
  });

  if (interactionDetails === null) {
    const dict = await getDictionary(await getLocaleFromCookie());
    return (
      <>
        <section className="border rounded p-2 mb-2">
          <p>{dict.emailAttach.errors.interactionGone}</p>
        </section>
        <div className="flex flex-row-reverse">
          <Link className="text-link" href="/">{dict.links.returnToHome}</Link>
        </div>
      </>
    );
  }

  if (interactionDetails.prompt.name === 'login') {
    return <ClientRedirect to={`/signin?uid=${encodeURIComponent(uid)}`} />;
  }

  if (interactionDetails.prompt.name === 'consent') {
    const details = interactionDetails.prompt.details;
    const client = interactionDetails.client;
    let requestedScope = interactionDetails.params.scope ?? [];
    if (typeof requestedScope === 'string') {
      requestedScope = requestedScope.split(' ').filter(x => Boolean(x));
    }
    // The provider drops from the request the scopes it cannot grant and asks consent for those the
    // client's grant lacks, so the other requested scopes were granted before.
    const missingScope = new Set([
      ...details.missingOIDCScope ?? [],
      ...Object.values(details.missingResourceScopes ?? {}).flat(),
    ]);
    const grantedScope = requestedScope.filter(scope => !missingScope.has(scope));
    return <OAuthConsent details={details} client={client} grantedScope={grantedScope} />;
  }

  return null;
}

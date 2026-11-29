import { Metadata } from 'next';

import { checkSession } from '@/api';
import ClientRedirect from '@/components/ClientRedirect';
import SignIn from '@/components/SignIn';
import { getDictionary, Locale } from '@/locale';

export async function generateMetadata(
  props: {
    params: Promise<{ locale: Locale }>;
  },
): Promise<Metadata> {
  const params = await props.params;

  const {
    locale,
  } = params;

  const dict = await getDictionary(locale);
  return {
    title: dict.title.signIn,
  };
}

export default async function Login(
  props: {
    params: Promise<{ locale: Locale }>;
    searchParams: Promise<{ uid?: string | string[] }>;
  },
) {
  const params = await props.params;

  const {
    locale,
  } = params;

  const { uid } = await props.searchParams;

  // The provider sends a browser here for an interaction exactly when it cannot use the browser's
  // session or wants a fresh login, so the form answers it whatever session exists. `uid` is read
  // as SignInForm reads it: the first value, an empty one counting as absent.
  const forInteraction = Boolean(Array.isArray(uid) ? uid[0] : uid);
  if (!forInteraction) {
    const sessionInfo = await checkSession();
    if (sessionInfo.signedIn) {
      return <ClientRedirect to={`/${locale}/`} />;
    }
  }

  return <SignIn locale={locale} />;
}

import type { useRouter } from 'next/navigation';

export function followRedirect(router: ReturnType<typeof useRouter>, redirectTo: unknown) {
  if (typeof redirectTo !== 'string') {
    throw new TypeError('redirectTo is not a string');
  }

  const redirectUrl = new URL(redirectTo, window.location.href);
  if (redirectUrl.host === window.location.host && redirectUrl.pathname.startsWith('/oauth/')) {
    router.replace(redirectUrl.href);
  } else {
    window.location.href = redirectUrl.href;
  }
}

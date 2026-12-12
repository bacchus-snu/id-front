import { checkSession } from '@/api';
import ClientRedirect from '@/components/ClientRedirect';
import { getDictionary, Locale } from '@/locale';

import Announcements from './Announcements';
import ChangePassword from './ChangePassword';
import EnrollmentCertificate from './EnrollmentCertificate';
import Groups from './Groups';
import StudentId from './StudentId';

type Props = {
  params: Promise<{ locale: Locale }>;
};

export default async function Home(props: Props) {
  const params = await props.params;

  const {
    locale,
  } = params;

  const sessionInfo = await checkSession();
  if (!sessionInfo.signedIn) {
    return <ClientRedirect to={`/${locale}/signin`} />;
  }

  const dict = await getDictionary(locale);

  return (
    <section className="space-y-4">
      <p className="text-center">{dict.welcome.replaceAll('{}', sessionInfo.name)}</p>
      <Announcements dict={dict} />
      <EnrollmentCertificate dict={dict} />
      <Groups dict={dict} />
      <StudentId dict={dict} />
      <ChangePassword dict={dict} />
    </section>
  );
}

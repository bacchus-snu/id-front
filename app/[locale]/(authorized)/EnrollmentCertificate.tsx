import { Dict } from '@/locale';

import EnrollmentCertificateForm from './EnrollmentCertificateForm';

export default function EnrollmentCertificate({ dict }: { dict: Dict }) {
  return (
    <section className="border rounded p-2">
      <h2 className="text-h2 mb-2">{dict.title.enrollmentCertificate}</h2>
      <p>{dict.enrollmentCertificate.description}</p>
      <div className="mt-2">
        <EnrollmentCertificateForm />
      </div>
    </section>
  );
}

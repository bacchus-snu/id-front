import { NextResponse } from 'next/server';

import { CertificateRejectedError, ForbiddenError, verifyEnrollmentCertificate } from '@/api';
import { Dict, getDictionary, getLocaleFromCookie } from '@/locale';

const MAX_PDF_BYTES = 5 * 1024 * 1024;

const REASON_KEYS: Record<string, keyof Dict['enrollmentCertificate']> = {
  pdf_unreadable: 'errorPdfUnreadable',
  electronic_certificate_required: 'errorElectronicCertificateRequired',
  not_enrollment_certificate: 'errorNotEnrollmentCertificate',
  pdf_too_large: 'errorTooLarge',
  issue_number_not_found: 'errorIssueNumberNotFound',
  not_found: 'errorNotFound',
  expired: 'errorExpired',
  upstream_failure: 'errorUpstream',
  original_unavailable: 'errorOriginalUnavailable',
  original_unreadable: 'errorOriginalUnreadable',
  student_number_mismatch: 'errorStudentNumberMismatch',
  name_mismatch: 'errorNameMismatch',
  no_cse_major: 'errorNoCseMajor',
  unsupported_program: 'errorUnsupportedProgram',
};

export async function POST(request: Request): Promise<Response> {
  const dict = await getDictionary(await getLocaleFromCookie());

  const declaredLength = Number(request.headers.get('content-length') ?? '0');
  if (declaredLength > MAX_PDF_BYTES) {
    return NextResponse.json(
      { message: dict.enrollmentCertificate.errorTooLarge, reason: 'pdf_too_large' },
      { status: 413 },
    );
  }

  const pdf = await request.arrayBuffer();
  if (pdf.byteLength === 0) {
    return NextResponse.json(
      { message: dict.enrollmentCertificate.errorPdfUnreadable, reason: 'pdf_unreadable' },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(await verifyEnrollmentCertificate(pdf), { status: 200 });
  } catch (e) {
    if (e instanceof ForbiddenError) {
      return NextResponse.json(
        { message: dict.enrollmentCertificate.errorNotLoggedIn, reason: 'not_logged_in' },
        { status: 401 },
      );
    }
    if (e instanceof CertificateRejectedError) {
      const key = REASON_KEYS[e.reason];
      return NextResponse.json(
        {
          message: key ? dict.enrollmentCertificate[key] : dict.enrollmentCertificate.errorUnknown,
          reason: e.reason,
        },
        { status: e.status },
      );
    }
    console.error(e);
    return NextResponse.json(
      { message: dict.enrollmentCertificate.errorUnknown, reason: 'unknown' },
      { status: 500 },
    );
  }
}

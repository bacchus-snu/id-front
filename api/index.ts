import { revalidateTag } from 'next/cache';
import { headers } from 'next/headers';
import * as z from 'zod';

import { getLocaleFromCookie } from '@/locale';

export function apiUrl(ep: string): URL {
  return new URL(ep, process.env.API_BASE);
}

const checkSessionSchema = z.object({
  username: z.string(),
  name: z.string(),
});
export type CheckSessionResult = { signedIn: false } | {
  signedIn: true;
  username: string;
  name: string;
};
export async function checkSession(): Promise<CheckSessionResult> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl('/api/check-login'), {
    headers: { cookie },
  });
  if (!resp.ok) {
    return { signedIn: false };
  }

  const body = checkSessionSchema.parse(await resp.json());
  return {
    signedIn: true,
    username: body.username,
    name: body.name,
  };
}

const groupServiceSchema = z.object({
  identifier: z.string(),
  name: z.record(z.string(), z.string()),
  url: z.string().nullable(),
  color: z.string(),
  underMaintenance: z.boolean(),
});
export type GroupService = {
  identifier: string;
  name: string;
  url: string | null;
  color: string;
  underMaintenance: boolean;
};

// rendered as href: only web links
function webUrlOrNull(url: string | null): string | null {
  return url != null && /^https?:\/\//i.test(url) ? url : null;
}

const listGroupsSchema = z.array(
  z.object({
    idx: z.number(),
    name: z.record(z.string(), z.string()),
    description: z.record(z.string(), z.string()),
    identifier: z.string(),
    displayOrder: z.number().int().nullish(),
    isPending: z.boolean(),
    isMember: z.boolean(),
    isDirectMember: z.boolean(),
    isOwner: z.boolean(),
    services: z.array(groupServiceSchema).default([]),
  }),
);
export type Group = {
  idx: number;
  name: string;
  description: string;
  pending: boolean;
  joined: boolean;
  implied: boolean;
  owner: boolean;
  identifier: string;
  displayOrder: number | null;
  services: GroupService[];
};
export async function listGroups(): Promise<Group[]> {
  const cookie = (await headers()).get('cookie') || '';
  let locale = await getLocaleFromCookie();
  if (locale !== 'ko' && locale !== 'en') {
    locale = 'en';
  }

  const resp = await fetch(apiUrl('/api/group'), {
    headers: { cookie },
  });
  if (!resp.ok) {
    throw new Error('그룹 목록을 가져오는 데 실패했습니다.');
  }

  const body = listGroupsSchema.parse(await resp.json());
  return body.map(value => ({
    idx: value.idx,
    name: value.name[locale] ?? '',
    description: value.description[locale] ?? '',
    pending: value.isPending,
    joined: value.isDirectMember,
    implied: value.isMember,
    owner: value.isOwner,
    identifier: value.identifier,
    displayOrder: value.displayOrder ?? null,
    services: value.services.map(service => ({
      identifier: service.identifier,
      name: service.name[locale] ?? '',
      url: webUrlOrNull(service.url),
      color: service.color,
      underMaintenance: service.underMaintenance,
    })),
  }));
}

const listAnnouncementsSchema = z.array(
  z.object({
    idx: z.number(),
    title: z.record(z.string(), z.string()),
    body: z.record(z.string(), z.string()),
    url: z.string().nullable(),
    groupIdx: z.number().nullable(),
  }),
);
export type Announcement = {
  idx: number;
  title: string;
  body: string;
  url: string | null;
  groupIdx: number | null;
};
export async function listAnnouncements(): Promise<Announcement[]> {
  let locale = await getLocaleFromCookie();
  if (locale !== 'ko' && locale !== 'en') {
    locale = 'en';
  }

  const resp = await fetch(apiUrl('/api/announcements'), { cache: 'no-store' });
  if (!resp.ok) {
    throw new Error('공지 목록을 가져오는 데 실패했습니다.');
  }

  const body = listAnnouncementsSchema.parse(await resp.json());
  return body.map(value => ({
    idx: value.idx,
    title: value.title[locale] ?? '',
    body: value.body[locale] ?? '',
    url: webUrlOrNull(value.url),
    groupIdx: value.groupIdx,
  }));
}

const emailSchema = z.object({
  local: z.string(),
  domain: z.string(),
});
const listUserEmailsSchema = z.object({
  emails: z.array(emailSchema),
});
export type Email = z.infer<typeof emailSchema>;
export async function listUserEmails(): Promise<Email[]> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl('/api/user/emails'), {
    headers: { cookie },
  });
  if (!resp.ok) {
    throw new Error('이메일 목록을 가져오는 데 실패했습니다.');
  }

  const body = listUserEmailsSchema.parse(await resp.json());
  return body.emails;
}

export class BadRequestError extends Error {
  constructor(message?: string) {
    super(message);
  }
}

export class ForbiddenError extends Error {
  constructor(message?: string) {
    super(message);
  }
}

export async function applyToGroup(groupIdx: string): Promise<void> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl(`/api/group/${groupIdx}/apply`), {
    method: 'post',
    headers: { cookie },
  });
  if (resp.status === 400) {
    throw new BadRequestError('잘못된 요청입니다.');
  }
  if (!resp.ok) {
    throw new Error('그룹 가입 신청에 실패했습니다.');
  }
}

export async function leaveGroup(groupIdx: string): Promise<void> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl(`/api/group/${groupIdx}/leave`), {
    method: 'post',
    headers: { cookie },
  });
  if (resp.status === 400) {
    throw new BadRequestError('잘못된 요청입니다.');
  }
  if (!resp.ok) {
    throw new Error('그룹 가입 신청에 실패했습니다.');
  }
}

const groupMemberSchema = z.object({
  uid: z.number(),
  username: z.string(),
  name: z.string(),
  studentNumbers: z.string().array(),
});
export type GroupMember = z.infer<typeof groupMemberSchema>;
export async function listGroupMembers(groupIdx: string): Promise<GroupMember[]> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl(`/api/group/${groupIdx}/members`), {
    next: {
      tags: [`group/${groupIdx}`],
    },
    headers: { cookie },
  });
  if (resp.status === 401 || resp.status === 403) {
    throw new ForbiddenError('그룹 관리자가 아닙니다.');
  }
  if (!resp.ok) {
    throw new Error('그룹 멤버 목록을 가져오는 데 실패했습니다.');
  }

  const body = z.array(groupMemberSchema).parse(await resp.json());
  return body;
}

export async function listPendingGroupMembers(groupIdx: string): Promise<GroupMember[]> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl(`/api/group/${groupIdx}/pending`), {
    next: {
      tags: [`group/${groupIdx}`],
    },
    headers: { cookie },
  });
  if (resp.status === 401 || resp.status === 403) {
    throw new ForbiddenError('그룹 관리자가 아닙니다.');
  }
  if (!resp.ok) {
    throw new Error('그룹 멤버 목록을 가져오는 데 실패했습니다.');
  }

  const body = z.array(groupMemberSchema).parse(await resp.json());
  return body;
}

export async function acceptPendingGroupMembers(groupIdx: string, uid: number[]): Promise<void> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl(`/api/group/${groupIdx}/accept`), {
    method: 'post',
    body: JSON.stringify(uid),
    headers: {
      'content-type': 'application/json',
      cookie,
    },
  });
  if (resp.status === 401 || resp.status === 403) {
    throw new ForbiddenError('그룹 관리자가 아닙니다.');
  }
  if (!resp.ok) {
    throw new Error('그룹 멤버 승인에 실패했습니다.');
  }

  revalidateTag(`group/${groupIdx}`, 'max');
}

export async function rejectPendingGroupMembers(groupIdx: string, uid: number[]): Promise<void> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl(`/api/group/${groupIdx}/reject`), {
    method: 'post',
    body: JSON.stringify(uid),
    headers: {
      'content-type': 'application/json',
      cookie,
    },
  });
  if (resp.status === 401 || resp.status === 403) {
    throw new ForbiddenError('그룹 관리자가 아닙니다.');
  }
  if (!resp.ok) {
    throw new Error('그룹 가입 신청 거절에 실패했습니다.');
  }

  revalidateTag(`group/${groupIdx}`, 'max');
}

export async function removeGroupMembers(groupIdx: string, uid: number[]): Promise<void> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl(`/api/group/${groupIdx}/remove`), {
    method: 'post',
    body: JSON.stringify(uid),
    headers: {
      'content-type': 'application/json',
      cookie,
    },
  });
  if (resp.status === 401 || resp.status === 403) {
    throw new ForbiddenError('그룹 관리자가 아닙니다.');
  }
  if (!resp.ok) {
    throw new Error('그룹 멤버 제외에 실패했습니다.');
  }

  revalidateTag(`group/${groupIdx}`, 'max');
}

export async function addGroupMember(groupIdx: string, username: string): Promise<void> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl(`/api/group/${groupIdx}/add`), {
    method: 'post',
    body: JSON.stringify([username]),
    headers: {
      'content-type': 'application/json',
      cookie,
    },
  });
  if (resp.status === 401 || resp.status === 403) {
    throw new ForbiddenError('그룹 관리자가 아닙니다.');
  }
  if (resp.status === 400) {
    throw new BadRequestError('잘못된 요청입니다.');
  }
  if (!resp.ok) {
    throw new Error('그룹 멤버 추가에 실패했습니다.');
  }

  revalidateTag(`group/${groupIdx}`, 'max');
}

const signupEmailSchema = z.object({
  emailLocal: z.string(),
  emailDomain: z.string(),
});
export type SignupEmail = z.infer<typeof signupEmailSchema>;

export async function checkEmailToken(token: string): Promise<SignupEmail> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl('/api/email/check-token'), {
    method: 'post',
    body: JSON.stringify({ token }),
    headers: {
      'content-type': 'application/json',
      cookie,
    },
  });
  if (resp.status === 401) {
    throw new ForbiddenError('토큰 확인에 실패했습니다.');
  }
  if (!resp.ok) {
    throw new Error('토큰 확인에 실패했습니다.');
  }

  const body = signupEmailSchema.parse(await resp.json());
  return body;
}

export async function checkPasswordToken(token: string): Promise<void> {
  const resp = await fetch(apiUrl('/api/user/check-password-token'), {
    method: 'post',
    body: JSON.stringify({ token }),
    headers: {
      'content-type': 'application/json',
    },
    cache: 'no-store',
  });
  if (resp.status === 401) {
    throw new ForbiddenError('토큰 확인에 실패했습니다.');
  }
  if (!resp.ok) {
    throw new Error('토큰 확인에 실패했습니다.');
  }
}

export class DuplicateError extends Error {
  constructor(message?: string) {
    super(message);
  }
}

export async function addStudentNumber(studentNumber: string): Promise<void> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl('/api/user/student-numbers'), {
    method: 'post',
    body: JSON.stringify({ studentNumber }),
    headers: {
      'content-type': 'application/json',
      cookie,
    },
  });
  if (resp.status === 401) {
    throw new ForbiddenError('Not authenticated');
  }
  if (resp.status === 409) {
    throw new DuplicateError('이미 등록된 학번입니다.');
  }
  if (resp.status === 400) {
    throw new BadRequestError('잘못된 학번 형식입니다.');
  }
  if (!resp.ok) {
    throw new Error('학번 추가에 실패했습니다.');
  }
}

const userInfoSchema = z.object({
  studentNumbers: z.array(z.string()),
});
export async function listStudentNumbers(): Promise<string[]> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl('/api/user/info'), {
    headers: { cookie },
  });
  if (!resp.ok) {
    throw new Error('Failed to fetch student numbers');
  }
  const body = userInfoSchema.parse(await resp.json());
  return body.studentNumbers;
}

export class CertificateRejectedError extends Error {
  constructor(public readonly reason: string, public readonly status: number) {
    super(reason);
  }
}

const certificateMajorSchema = z.object({
  programCode: z.string().nullable(),
  academicLevel: z.enum(['undergraduate', 'graduate']).nullable(),
  type: z.string().nullable(),
  college: z.string().nullable(),
  department: z.string().nullable(),
  major: z.string().nullable(),
});
export type CertificateMajor = z.infer<typeof certificateMajorSchema>;

const enrollmentCertificateSchema = z.object({
  studentNumber: z.string(),
  issuedDate: z.string(),
  majors: z.array(certificateMajorSchema),
  joinedGroups: z.array(z.string()),
  alreadyMemberGroups: z.array(z.string()),
});
export type EnrollmentCertificateResult = z.infer<typeof enrollmentCertificateSchema>;

export async function verifyEnrollmentCertificate(
  pdf: ArrayBuffer,
): Promise<EnrollmentCertificateResult> {
  const cookie = (await headers()).get('cookie') || '';
  const resp = await fetch(apiUrl('/api/enrollment-certificate'), {
    method: 'POST',
    body: pdf,
    headers: {
      'content-type': 'application/pdf',
      cookie,
    },
  });
  if (resp.status === 401) {
    throw new ForbiddenError('Not authenticated');
  }

  const body = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const reason = typeof body.reason === 'string' ? body.reason : 'unknown';
    throw new CertificateRejectedError(reason, resp.status);
  }

  return enrollmentCertificateSchema.parse(body);
}

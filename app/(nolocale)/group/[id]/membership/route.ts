import { NextResponse } from 'next/server';
import * as z from 'zod';

import {
  acceptPendingGroupMembers,
  addGroupMember,
  applyToGroup,
  BadRequestError,
  ForbiddenError,
  leaveGroup,
  rejectPendingGroupMembers,
  removeGroupMembers,
} from '@/api';
import { getDictionary, getLocaleFromCookie } from '@/locale';

const bodySchema = z.union([
  z.object({ action: z.enum(['add', 'remove']), self: z.literal(true) }),
  z.object({
    action: z.enum(['accept', 'reject', 'remove']),
    self: z.optional(z.literal(false)),
    uid: z.array(z.number()),
  }),
  z.object({
    action: z.literal('add'),
    self: z.optional(z.literal(false)),
    username: z.string(),
  }),
]);
type Params = { id: string };

export async function POST(
  request: Request,
  props: { params: Promise<Params> },
): Promise<Response> {
  const params = await props.params;
  let body;
  try {
    body = bodySchema.parse(await request.json());
  } catch (e) {
    if (e instanceof Error) {
      return NextResponse.json(
        { message: e.message },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { message: String(e) },
      { status: 400 },
    );
  }

  try {
    if (body.self) {
      if (body.action === 'add') {
        await applyToGroup(params.id);
      } else {
        await leaveGroup(params.id);
      }
    } else if (body.action === 'add') {
      await addGroupMember(params.id, body.username);
    } else if (body.action === 'accept') {
      await acceptPendingGroupMembers(params.id, body.uid);
    } else if (body.action === 'reject') {
      await rejectPendingGroupMembers(params.id, body.uid);
    } else {
      await removeGroupMembers(params.id, body.uid);
    }
  } catch (e) {
    const locale = await getLocaleFromCookie();
    const dict = await getDictionary(locale);

    if (e instanceof BadRequestError) {
      return NextResponse.json(
        { message: 'username' in body ? dict.groups.addMemberFailed : e.toString() },
        { status: 400 },
      );
    }
    if (e instanceof ForbiddenError) {
      return NextResponse.json(
        { message: e.toString() },
        { status: 401 },
      );
    }
    console.error(e);
    return NextResponse.json(
      { message: dict.error.unknown },
      { status: 500 },
    );
  }

  return new Response(null, { status: 204 });
}

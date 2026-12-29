'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { Announcement, Group, GroupService } from '@/api';
import Button from '@/components/Button';
import useLocaleDict from '@/components/LocaleDict';
import { useToast } from '@/components/NotificationContext';

enum MembershipState {
  None = 'none',
  Pending = 'pending',
  Joined = 'joined',
}

function membershipStateFromGroup(group: Group): MembershipState {
  if (group.joined) {
    return MembershipState.Joined;
  } else if (group.pending) {
    return MembershipState.Pending;
  } else {
    return MembershipState.None;
  }
}

const serviceColorClasses: Record<string, string> = {
  green: 'border-green-200 bg-green-100 text-green-800 '
    + 'dark:border-green-400/30 dark:bg-green-400/15 dark:text-green-200',
  sky: 'border-sky-200 bg-sky-100 text-sky-800 '
    + 'dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-200',
  red: 'border-red-200 bg-red-100 text-red-800 '
    + 'dark:border-red-400/30 dark:bg-red-400/15 dark:text-red-200',
  amber: 'border-amber-200 bg-amber-100 text-amber-800 '
    + 'dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200',
  violet: 'border-violet-200 bg-violet-100 text-violet-800 '
    + 'dark:border-violet-400/30 dark:bg-violet-400/15 dark:text-violet-200',
};
const neutralServiceClasses = 'border-slate-300 bg-slate-100 text-slate-700 '
  + 'dark:border-slate-500 dark:bg-slate-800 dark:text-slate-200';
const maintenanceServiceClasses = 'border-dashed border-slate-400 text-slate-600 '
  + 'dark:border-slate-500 dark:text-slate-300';

function ServiceTag({ service }: { service: GroupService }) {
  const { dict } = useLocaleDict();
  const shape =
    'inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ';

  if (service.underMaintenance) {
    return (
      <span className={shape + maintenanceServiceClasses}>
        <svg
          className="size-3 flex-none"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z" />
        </svg>
        {`${service.name} · ${dict.groups.serviceUnderRepair}`}
      </span>
    );
  }

  const classes = shape + (serviceColorClasses[service.color] ?? neutralServiceClasses);
  if (service.url !== null) {
    return (
      <a
        className={classes + ' hover:underline'}
        href={service.url}
        target="_blank"
        rel="noreferrer"
      >
        {service.name}
      </a>
    );
  }
  return <span className={classes}>{service.name}</span>;
}

type Props = {
  group: Group;
  promotion?: Announcement;
};
export default function GroupItem(props: Props) {
  const router = useRouter();

  const { group, promotion } = props;
  const { dict } = useLocaleDict();
  const groupsDict = dict.groups;
  const showToast = useToast();

  const [membershipState, setMembershipState] = useState(membershipStateFromGroup(group));
  const [modifyInProgress, setModifyInProgress] = useState(false);

  async function handleClickApply() {
    try {
      setModifyInProgress(true);
      setMembershipState(MembershipState.Pending);
      const resp = await fetch(`/group/${group.idx}/membership`, {
        method: 'post',
        body: JSON.stringify({ action: 'add', self: true }),
        credentials: 'same-origin',
        headers: {
          'content-type': 'application/json',
        },
      });

      if (!resp.ok) {
        const body = await resp.json();
        const message = body?.message;
        if (message) {
          showToast({
            type: 'error',
            message,
          });
        }
        setMembershipState(MembershipState.None);
        return;
      }
    } catch (e) {
      showToast({
        type: 'error',
        message: String(e),
      });
    } finally {
      setModifyInProgress(false);
    }

    router.refresh();
  }

  async function handleClickLeave() {
    try {
      setModifyInProgress(true);
      setMembershipState(MembershipState.None);
      const resp = await fetch(`/group/${group.idx}/membership`, {
        method: 'post',
        body: JSON.stringify({ action: 'remove', self: true }),
        credentials: 'same-origin',
        headers: {
          'content-type': 'application/json',
        },
      });

      if (!resp.ok) {
        const body = await resp.json();
        const message = body?.message;
        if (message) {
          showToast({
            type: 'error',
            message,
          });
        }
        setMembershipState(MembershipState.Joined);
        return;
      }
    } catch (e) {
      showToast({
        type: 'error',
        message: String(e),
      });
    } finally {
      setModifyInProgress(false);
    }
  }

  let joinState = null;
  let joinButton = null;
  switch (membershipState) {
    case MembershipState.None:
      joinButton = (
        <Button className="flex-none w-24" disabled={modifyInProgress} onClick={handleClickApply}>
          {groupsDict.buttonApply}
        </Button>
      );
      break;
    case MembershipState.Pending:
      joinState = <div className="text-dimmed">{groupsDict.statePending}</div>;
      joinButton = (
        <Button className="flex-none w-24" disabled>{groupsDict.buttonApplyPending}</Button>
      );
      break;
    case MembershipState.Joined:
      joinState = <div className="text-dimmed">{groupsDict.stateJoined}</div>;
      joinButton = (
        <Button
          className="flex-none w-24"
          color="accent"
          disabled={modifyInProgress}
          onClick={handleClickLeave}
        >
          {groupsDict.buttonLeave}
        </Button>
      );
      break;
  }

  const badge = promotion && (
    <a
      className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary-600 text-white dark:bg-primary-300 dark:text-black"
      href={promotion.url ?? undefined}
      target="_blank"
      rel="noreferrer"
    >
      {promotion.title}
    </a>
  );

  return (
    <div
      className={'rounded p-2 '
        + (promotion ? 'border-2 border-primary-600 dark:border-primary-300' : 'border')}
    >
      <div className="flex flex-row items-baseline justify-between">
        <div className="flex flex-row items-baseline gap-2">
          <h3 className="text-h3">{group.name}</h3>
          {badge}
        </div>
        {joinState}
      </div>
      <p className="text-dimmed">
        {group.description}
      </p>
      {group.services.length > 0 && (
        <ul className="flex flex-row flex-wrap gap-1.5 mt-2">
          {group.services.map(service => (
            <li key={service.identifier} className="flex">
              <ServiceTag service={service} />
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-row-reverse gap-2 mt-2">
        {joinButton}
        {group.owner && (
          <Link className="flex-none w-24" href={`/group/${group.idx}/members`}>
            <Button className="w-full">{groupsDict.buttonManage}</Button>
          </Link>
        )}
      </div>
    </div>
  );
}

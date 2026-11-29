import { t } from "@/lib/i18n";
import type {
  PermissionDecision,
  PermissionReason,
  SessionMode,
} from "@/shared/ipc";
import type { PendingPermission } from "./turns";

export type PermissionAction = PermissionDecision | "cancel";

export interface PermissionChoice {
  action: PermissionAction;
  description: string;
  disabled?: boolean;
  id: string;
  label: string;
  mode: SessionMode | null;
}

const TITLES: Record<PermissionReason, string> = {
  bash: t("Approve this command?"),
  outside: t("Approve this path outside the project?"),
  outward: t("Send this to a connected service?"),
  plan: t("Ready to build this plan?"),
  tool: t("Approve this tool call?"),
};

const AGAIN: Record<Exclude<PermissionReason, "outward" | "plan">, string> = {
  bash: t("Don’t ask again for this command until the studio quits"),
  outside: t("Don’t ask again for this path until the studio quits"),
  tool: t("Don’t ask again for this call until the studio quits"),
};

const OUTWARD_CHOICES: PermissionChoice[] = [
  {
    action: "allow",
    description: t("Send it once; the studio asks again next time"),
    id: "allow",
    label: t("Send"),
    mode: null,
  },
  {
    action: "deny",
    description: t("Send nothing and let the agent continue"),
    id: "deny",
    label: t("Decline"),
    mode: null,
  },
  {
    action: "cancel",
    description: t("Send nothing and stop the turn"),
    id: "cancel",
    label: t("Cancel turn"),
    mode: null,
  },
];

const PLAN_CHOICES: PermissionChoice[] = [
  {
    action: "allow",
    description: t("Edits go through, commands still ask"),
    id: "build",
    label: t("Approve and build"),
    mode: "acceptEdits",
  },
  {
    action: "allow",
    description: t("The agent decides what is worth asking about"),
    id: "run",
    label: t("Approve and let it run"),
    mode: "auto",
  },
  {
    action: "deny",
    description: t("Send it back and say what to change"),
    id: "keep",
    label: t("Keep planning"),
    mode: null,
  },
  {
    action: "cancel",
    description: t("Stop the current turn"),
    id: "cancel",
    label: t("Cancel turn"),
    mode: null,
  },
];

export function permissionTitle(reason: PermissionReason): string {
  return TITLES[reason];
}

export function planText(input: unknown): string | null {
  if (typeof input !== "object" || input === null) {
    return null;
  }

  const { plan } = input as Record<string, unknown>;
  return typeof plan === "string" && plan.length > 0 ? plan : null;
}

export function permissionChoices(
  reason: PermissionReason
): PermissionChoice[] {
  if (reason === "plan") {
    return PLAN_CHOICES;
  }

  if (reason === "outward") {
    return OUTWARD_CHOICES;
  }

  return [
    {
      action: "allow",
      description: t("Allow just this request"),
      id: "allow",
      label: t("Approve once"),
      mode: null,
    },
    {
      action: "always",
      description:
        AGAIN[reason as Exclude<PermissionReason, "outward" | "plan">],
      id: "always",
      label: t("Always allow until quit"),
      mode: null,
    },
    {
      action: "deny",
      description: t("Reject and let the agent continue"),
      id: "deny",
      label: t("Decline"),
      mode: null,
    },
    {
      action: "cancel",
      description: t("Stop the current turn"),
      id: "cancel",
      label: t("Cancel turn"),
      mode: null,
    },
  ];
}

type Gathered = Exclude<PermissionReason, "plan">;

const BATCH_TITLES: Record<Gathered, (count: number) => string> = {
  bash: (count) => t("Approve these {0} commands?", count),
  outside: (count) => t("Approve these {0} paths outside the project?", count),
  outward: (count) =>
    t("Send these {0} requests to a connected service?", count),
  tool: (count) => t("Approve these {0} tool calls?", count),
};

const BATCH_AGAIN: Record<Exclude<Gathered, "outward">, string> = {
  bash: t(
    "Don’t ask again for the checked commands until the studio quits; the rest are declined"
  ),
  outside: t(
    "Don’t ask again for the checked paths until the studio quits; the rest are declined"
  ),
  tool: t(
    "Don’t ask again for the checked calls until the studio quits; the rest are declined"
  ),
};

export function gatheredAsks(
  pending: readonly PendingPermission[]
): readonly PendingPermission[] {
  const [oldest] = pending;
  if (oldest === undefined) {
    return [];
  }
  if (oldest.reason === "plan") {
    return [oldest];
  }
  return pending.filter((ask) => ask.reason === oldest.reason);
}

export function batchTitle(reason: PermissionReason, count: number): string {
  return reason === "plan" ? TITLES.plan : BATCH_TITLES[reason](count);
}

function counted(verb: string, checked: number, total: number): string {
  return checked === total
    ? t("{0} all {1}", verb, total)
    : t("{0} {1} of {2}", verb, checked, total);
}

export function batchChoices(
  reason: PermissionReason,
  checked: number,
  total: number
): PermissionChoice[] {
  if (reason === "plan") {
    return PLAN_CHOICES;
  }

  const none = checked === 0;
  const outward = reason === "outward";
  const approve: PermissionChoice = {
    action: "allow",
    description: outward
      ? t("Send each checked request once; the rest are declined")
      : t("Allow each checked call once; the rest are declined"),
    disabled: none,
    id: "allow",
    label: counted(outward ? t("Send") : t("Approve"), checked, total),
    mode: null,
  };
  const decline: PermissionChoice = {
    action: "deny",
    description: outward
      ? t("Send nothing and let the agent continue")
      : t("Reject every call and let the agent continue"),
    id: "deny",
    label: t("Decline all"),
    mode: null,
  };
  const cancel: PermissionChoice = {
    action: "cancel",
    description: outward
      ? t("Send nothing and stop the turn")
      : t("Stop the current turn"),
    id: "cancel",
    label: t("Cancel turn"),
    mode: null,
  };

  if (outward) {
    return [approve, decline, cancel];
  }

  return [
    approve,
    {
      action: "always",
      description: BATCH_AGAIN[reason],
      disabled: none,
      id: "always",
      label: t("{0} until quit", counted(t("Always allow"), checked, total)),
      mode: null,
    },
    decline,
    cancel,
  ];
}

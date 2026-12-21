import { useAtomValue } from "@effect/atom-react";
import { connectionStatusTitle } from "@t3tools/client-runtime/connection";
import {
  HOST_PRESSURE_KINDS,
  type HostPressure,
  type HostPressureKind,
  resolveEnvironmentMachineKind,
  worstHostPressureLevel,
} from "@t3tools/contracts";
import { msg, T, useGT, useMessages } from "gt-react";

import { cn } from "../lib/utils";
import { type EnvironmentPresentation, useEnvironments } from "../state/environments";
import { environmentHostPressureAtom } from "../state/presentation";
import { closeMachineLoadDialog } from "../state/machineLoadDialog";
import { MachineLoadRows, useMachineLoad } from "./chat/ThreadDetailsMachineLoad";
import { EnvironmentMachineIcon } from "./EnvironmentMachineIcon";
import { HostPressureAgentList } from "./sidebar/HostPressureAgentList";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "./ui/dialog";

const STRAIN_LABELS: Record<
  HostPressureKind,
  { readonly severe: string; readonly elevated: string }
> = {
  memory: { severe: msg("Low on memory"), elevated: msg("Memory is tight") },
  disk: { severe: msg("Almost out of disk space"), elevated: msg("Running low on disk space") },
  io: { severe: msg("Disk overloaded"), elevated: msg("Disk is busy") },
  cpu: { severe: msg("CPU overloaded"), elevated: msg("CPU is busy") },
};

const STRAIN_RANK = { severe: 0, elevated: 1, none: 2 } as const;

/** Strained machines first, disconnected ones last. A calm machine may report no pressure. */
function machineRank(environment: EnvironmentPresentation, pressure: HostPressure | undefined) {
  if (environment.connection.phase !== "connected") return 3;
  return STRAIN_RANK[pressure === undefined ? "none" : worstHostPressureLevel(pressure)];
}

/** Every machine's CPU, memory and disk side by side, naming what is overloaded where. */
export function MachineLoadDialog() {
  const { environments } = useEnvironments();
  const pressures = useAtomValue(environmentHostPressureAtom);
  const machines = environments.toSorted(
    (left, right) =>
      machineRank(left, pressures.get(left.environmentId)) -
      machineRank(right, pressures.get(right.environmentId)),
  );
  const several = machines.length > 1;
  return (
    <Dialog open onOpenChange={(open) => !open && closeMachineLoadDialog()}>
      <DialogPopup className={several ? "max-w-3xl" : undefined}>
        <DialogHeader>
          <DialogTitle>
            <T>Machine load</T>
          </DialogTitle>
          <DialogDescription>
            <T>What each machine is using now, and what is slowing it down.</T>
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <ul className={cn("grid gap-3", several && "sm:grid-cols-2")}>
            {machines.map((environment) => (
              <MachineCard key={environment.environmentId} environment={environment} />
            ))}
          </ul>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

function MachineCard({ environment }: { readonly environment: EnvironmentPresentation }) {
  const gt = useGT();
  const m = useMessages();
  const { environmentId } = environment;
  const connected = environment.connection.phase === "connected";
  const { snapshot, pressure, failed } = useMachineLoad(environmentId, true);
  const strained =
    pressure === undefined ? [] : HOST_PRESSURE_KINDS.filter((kind) => pressure[kind] !== "none");
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-xl border bg-muted/30 p-3">
      <div className="flex min-w-0 items-center gap-2 px-2.5 text-sm">
        <EnvironmentMachineIcon
          aria-hidden
          kind={resolveEnvironmentMachineKind(environment.serverConfig ?? null)}
          className="size-4 shrink-0 text-muted-foreground"
        />
        <h3 className="min-w-0 flex-1 truncate font-medium">{environment.label}</h3>
        {!connected ? (
          <span className="shrink-0 text-xs text-muted-foreground">
            {connectionStatusTitle(environment.connection, m)}
          </span>
        ) : null}
      </div>
      {pressure !== undefined && strained.length > 0 ? (
        <p className="flex flex-wrap gap-x-3 gap-y-0.5 px-2.5 text-xs font-medium">
          {strained.map((kind) => {
            const level = pressure[kind] === "severe" ? "severe" : "elevated";
            return (
              <span
                key={kind}
                className={level === "severe" ? "text-error-foreground" : "text-warning-foreground"}
              >
                {m(STRAIN_LABELS[kind][level])}
              </span>
            );
          })}
        </p>
      ) : null}
      {snapshot !== null ? (
        <MachineLoadRows snapshot={snapshot} pressure={pressure} />
      ) : connected ? (
        <p className="px-2.5 text-xs text-muted-foreground">
          {failed ? gt`This machine did not report its load.` : gt`Reading load...`}
        </p>
      ) : null}
      {pressure !== undefined && pressure.heaviestAgents.length > 0 ? (
        <div className="border-t border-border/60 px-2.5 pt-2">
          <h4 className="text-2xs text-muted-foreground">
            <T>Heaviest agents</T>
          </h4>
          <HostPressureAgentList
            environmentId={environmentId}
            pressure={pressure}
            onMove={closeMachineLoadDialog}
            onOpenThread={closeMachineLoadDialog}
          />
        </div>
      ) : null}
    </li>
  );
}

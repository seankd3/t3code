import { Atom } from "effect/reactivity";

import { appAtomRegistry } from "../rpc/atomRegistry";

/** Each opening has its own id, so it can open again from another window. */
export const machineLoadDialogAtom = Atom.make<{ readonly id: number } | null>(null).pipe(
  Atom.keepAlive,
  Atom.withLabel("machine-load:dialog"),
);

let id = 0;

export function openMachineLoadDialog() {
  appAtomRegistry.set(machineLoadDialogAtom, { id: ++id });
}

export function closeMachineLoadDialog() {
  appAtomRegistry.set(machineLoadDialogAtom, null);
}

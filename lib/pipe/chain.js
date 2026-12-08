import {SUBPROCESS_OPTIONS} from '../arguments/fd-options.js';

/*
Each subprocess of a `.pipe()` chain is tracked by a "slot", in chain order.
Slots are created when `.pipe()` is called and filled when that subprocess settles.
This allows reading the whole chain's state from the pipe's result or error without awaiting subprocesses that are still running.
The chain is a new array on each `.pipe()` call, so forking a chain with `subprocess.pipe(a)` and `subprocess.pipe(b)` does not mix their slots.
*/
export const getChainState = (sourceInfo, destination) => {
	const sourceSlots = sourceInfo.chainState ?? [trackSubprocess(sourceInfo.source)];
	return destination === undefined
		? sourceSlots
		: [...sourceSlots, trackSubprocess(destination)];
};

// Only the command is known right away. `durationMs` and `exitCode` remain `undefined` while the subprocess is still running.
const trackSubprocess = subprocess => {
	const {command, escapedCommand} = SUBPROCESS_OPTIONS.get(subprocess);
	const slot = {
		command,
		escapedCommand,
		durationMs: undefined,
		exitCode: undefined,
		failed: false,
	};
	subprocess.then(({durationMs, exitCode}) => {
		slot.durationMs = durationMs;
		slot.exitCode = exitCode;
	}).catch(({durationMs, exitCode}) => {
		slot.durationMs = durationMs;
		slot.exitCode = exitCode;
		slot.failed = true;
	});
	return slot;
};

// `result.pipedChain` item: summary of one subprocess of a `subprocess.pipe()` chain
export type PipedChainResult = {
	/**
	The file and arguments that were run.
	*/
	command: string;
	/**
	Same as `command` but escaped.
	*/
	escapedCommand: string;
	/**
	Duration of the subprocess, in milliseconds.
	This is `undefined` while the subprocess is still running.
	*/
	durationMs: number | undefined;
	/**
	The subprocess' exit code.
	This is `undefined` while the subprocess is still running, or if it was terminated by a signal.
	*/
	exitCode: number | undefined;
	/**
	Whether the subprocess failed.
	*/
	failed: boolean;
};

// `result.pipedChain`
export type PipedChain = PipedChainResult[];

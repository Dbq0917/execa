import assert from 'node:assert/strict';
import test from 'node:test';
import {assertRejects} from '../helpers/assert.js';
import {execa} from '../../index.js';
import {setFixtureDirectory} from '../helpers/fixtures-directory.js';
import {foobarString} from '../helpers/input.js';

setFixtureDirectory();

const assertChainEntry = (entry, command, {failed, exitCode}) => {
	assert.equal(entry.command, command);
	assert.equal(typeof entry.escapedCommand, 'string');
	assert.equal(entry.failed, failed);
	assert.equal(entry.exitCode, exitCode);
	assert.equal(typeof entry.durationMs, 'number');
};

test('Returns pipedChain on deep success', async () => {
	const source = execa('noop.js', [foobarString]);
	const destination = execa('stdin.js');
	const secondDestination = execa('stdin.js');
	const pipePromise = source.pipe(destination);
	const secondPipePromise = pipePromise.pipe(secondDestination);

	const {pipedChain} = await secondPipePromise;
	assert.equal(pipedChain.length, 3);
	assertChainEntry(pipedChain[0], `noop.js ${foobarString}`, {failed: false, exitCode: 0});
	assertChainEntry(pipedChain[1], 'stdin.js', {failed: false, exitCode: 0});
	assertChainEntry(pipedChain[2], 'stdin.js', {failed: false, exitCode: 0});

	// `pipedFrom` keeps working as before
	const destinationResult = await destination;
	const sourceResult = await source;
	assert.deepEqual(destinationResult.pipedFrom, [sourceResult]);
	const secondDestinationResult = await secondDestination;
	assert.deepEqual(secondDestinationResult.pipedFrom, [destinationResult]);
});

test('Returns pipedChain on deep failure', async () => {
	const source = execa('noop-fail.js', ['1', foobarString]);
	const destination = execa('stdin.js');
	const secondDestination = execa('stdin.js');
	const pipePromise = source.pipe(destination);
	const secondPipePromise = pipePromise.pipe(secondDestination);

	const startTime = performance.now();
	const error = await assertRejects(secondPipePromise);
	const {pipedChain} = error;
	const readDurationMs = performance.now() - startTime;

	// The chain is attached to the error right away, without awaiting subprocesses that are still running
	assert.ok(readDurationMs < 200, `pipedChain took ${readDurationMs}ms to read`);
	assert.equal(pipedChain.length, 3);
	assertChainEntry(pipedChain[0], `noop-fail.js 1 ${foobarString}`, {failed: true, exitCode: 2});
	assertChainEntry(pipedChain[1], 'stdin.js', {failed: false, exitCode: 0});
	assertChainEntry(pipedChain[2], 'stdin.js', {failed: false, exitCode: 0});

	// `pipedFrom` keeps working as before
	const sourceError = await assertRejects(source);
	assert.equal(error, sourceError);
	const destinationResult = await destination;
	assert.deepEqual(destinationResult.pipedFrom, [sourceError]);
});

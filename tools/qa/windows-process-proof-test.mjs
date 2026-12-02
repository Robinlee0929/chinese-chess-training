import test from 'node:test';import assert from 'node:assert/strict';import {selectOwnedTree} from './windows-process-proof.mjs';
const row=(ProcessId,ParentProcessId,Created)=>({ProcessId,ParentProcessId,Created});const root=row(1,90,'2026-12-02T00:00:01Z'),child=row(2,1,'2026-12-02T00:00:02Z'),grandchild=row(3,2,'2026-12-02T00:00:03Z'),other=row(4,90,'2026-12-02T00:00:02Z');
test('W01 ownership includes actual multi-level descendants',()=>assert.deepEqual(selectOwnedTree([root,child,grandchild,other],1,root.Created),[root,child,grandchild]));
test('W02 unrelated user process excluded',()=>assert(!selectOwnedTree([root,other],1,root.Created).includes(other)));
test('W03 exited root never acquires orphaned records',()=>assert.deepEqual(selectOwnedTree([child,grandchild],1,root.Created),[]));
test('W04 root PID reuse rejected by creation identity',()=>assert.deepEqual(selectOwnedTree([row(1,90,'2026-12-02T00:00:09Z'),child],1,root.Created),[]));
test('W05 old child whose parent PID was reused excluded',()=>assert.deepEqual(selectOwnedTree([root,row(5,1,'2026-12-01T23:00:00Z')],1,root.Created),[root]));
test('W06 descendant PID reuse does not acquire older descendant',()=>assert.deepEqual(selectOwnedTree([root,row(2,1,'2026-12-02T00:00:05Z'),grandchild],1,root.Created).map(x=>x.ProcessId),[1,2]));

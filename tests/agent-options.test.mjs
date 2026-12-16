import assert from "node:assert/strict";
import test from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

const {
  buildReadableAgentOptions,
  exportAgentIds,
  resolveDirectTraegerId,
  resolveProjectId,
  resolveTraegerId,
  sortAgentOptions,
} = loadModule("src/utils/agent-options.ts");

test("sortAgentOptions sorts by title and falls back to the id while an NGO loads", () => {
  const options = sortAgentOptions([3, 1, 2], [{ id: 1, title: "Beta" }, undefined, { id: 3, title: "Alpha" }]);
  assert.deepEqual(options, [
    { id: 2, title: "2" },
    { id: 3, title: "Alpha" },
    { id: 1, title: "Beta" },
  ]);
});

test("buildReadableAgentOptions merges direct memberships and Träger agents, deduped and sorted", () => {
  const options = buildReadableAgentOptions({
    agentIds: [1],
    agentMemberships: [{ agentId: 1, agentTitle: "Einrichtung A" }],
    currentAgents: [undefined],
    organizations: [
      {
        agents: [
          { id: 1, title: "Einrichtung A", district: null },
          { id: 3, title: "Einrichtung C", district: null },
          { id: 2, title: "Einrichtung B", district: null },
        ],
      },
    ],
  });

  assert.deepEqual(options, [
    { id: 1, title: "Einrichtung A" },
    { id: 2, title: "Einrichtung B" },
    { id: 3, title: "Einrichtung C" },
  ]);
});

test("resolveTraegerId detects single Träger membership with multiple readable projects", () => {
  assert.equal(
    resolveTraegerId({
      agentIds: [1],
      readableAgentIds: [1, 2, 3],
      currentAgents: [{ organization: { id: 9, title: "Träger T" } }],
      organizationIds: [9],
    }),
    9,
  );
  assert.equal(
    resolveTraegerId({
      agentIds: [1],
      readableAgentIds: [1],
      currentAgents: [{ organization: { id: 9, title: "Träger T" } }],
      organizationIds: [9],
    }),
    undefined,
  );
  assert.equal(
    resolveTraegerId({
      agentIds: [1],
      readableAgentIds: [1, 2, 3],
      currentAgents: [{ organization: null }],
      organizationIds: [9],
    }),
    undefined,
  );
  assert.equal(
    resolveTraegerId({
      agentIds: [1, 2],
      readableAgentIds: [1, 2],
      currentAgents: [{ organization: { id: 9, title: "Träger T" } }, { organization: { id: 9, title: "Träger T" } }],
      organizationIds: [],
    }),
    9,
  );
});

const base = { requested: "2", agentIds: [1, 2], isAgent: true, isLoading: false, traegerId: 9 };

test("resolveProjectId keeps an id the Träger user belongs to", () => {
  assert.equal(resolveProjectId(base), 2);
});

test("resolveDirectTraegerId only matches multiple direct memberships sharing one Träger", () => {
  assert.equal(
    resolveDirectTraegerId(
      [1, 2],
      [{ organization: { id: 9, title: "Träger T" } }, { organization: { id: 9, title: "Träger T" } }],
    ),
    9,
  );
  assert.equal(resolveDirectTraegerId([1], [{ organization: { id: 9, title: "Träger T" } }]), undefined);
  assert.equal(
    resolveDirectTraegerId([1, 2], [{ organization: { id: 9, title: "Träger T" } }, { organization: null }]),
    undefined,
  );
});

test("resolveProjectId applies the URL id while the NGOs are still loading only when already in agentIds", () => {
  assert.equal(resolveProjectId({ ...base, isLoading: true, traegerId: undefined }), 2);
  assert.equal(
    resolveProjectId({
      requested: "3",
      agentIds: [1],
      isAgent: true,
      isLoading: true,
      traegerId: undefined,
      hasOrganizationMembership: true,
    }),
    undefined,
  );
  assert.equal(
    resolveProjectId({
      requested: "999",
      agentIds: [1, 2],
      isAgent: true,
      isLoading: true,
      traegerId: undefined,
      hasOrganizationMembership: true,
    }),
    undefined,
  );
});

test("resolveProjectId keeps picked project for multi-Träger or mixed Träger users once loaded", () => {
  assert.equal(
    resolveProjectId({
      requested: "3",
      agentIds: [1, 2, 3],
      isAgent: true,
      isLoading: false,
      traegerId: undefined,
      hasOrganizationMembership: true,
    }),
    3,
  );
  assert.equal(
    resolveProjectId({
      requested: "99",
      agentIds: [1, 2, 3],
      isAgent: true,
      isLoading: false,
      traegerId: undefined,
      hasOrganizationMembership: true,
    }),
    undefined,
  );
});

test("resolveProjectId drops the id once loaded for non-Träger users", () => {
  assert.equal(resolveProjectId({ ...base, traegerId: undefined }), undefined);
});

test("resolveProjectId ignores foreign, missing and single-NGO ids", () => {
  assert.equal(resolveProjectId({ ...base, requested: "7" }), undefined);
  assert.equal(resolveProjectId({ ...base, requested: null }), undefined);
  assert.equal(resolveProjectId({ ...base, agentIds: [2] }), undefined);
  assert.equal(resolveProjectId({ ...base, isAgent: false }), undefined);
});

test("exportAgentIds exports only direct memberships and returns empty for org-only picked projects", () => {
  assert.deepEqual(exportAgentIds(2, [1, 2], 9), [2]);
  assert.deepEqual(exportAgentIds(3, [1], undefined), []);
  assert.deepEqual(exportAgentIds(2, [], undefined), []);
  assert.deepEqual(exportAgentIds(undefined, [1, 2], 9), [1]);
  assert.deepEqual(exportAgentIds(undefined, [1, 2], undefined), [1, 2]);
  assert.deepEqual(exportAgentIds(undefined, [], undefined), []);
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  SPRINT_CATALOG,
  SPRINT_FINDER_PROMPTS,
  getSprintById,
  recommendSprintForNeed
} from "../src/lib/sprints/catalog.ts";

test("Sprints 1: All 6 required sprints exist with commercial-first outcome, scope & anchor IDs", () => {
  const expectedIds = ["discovery", "engineering", "ai", "creative", "growth", "performance"];
  assert.deepEqual(
    SPRINT_CATALOG.map((s) => s.id),
    expectedIds
  );

  for (const sprint of SPRINT_CATALOG) {
    assert.ok(sprint.outcome.length > 20, `${sprint.id} must define commercial outcome`);
    assert.ok(sprint.problem.length > 20, `${sprint.id} must define problem solved`);
    assert.ok(sprint.includes.length >= 3, `${sprint.id} must list includes`);
    assert.ok(sprint.excludes.length >= 2, `${sprint.id} must list excludes`);
    assert.ok(sprint.deliverable.length > 15, `${sprint.id} must define deliverable`);
    assert.ok(sprint.inputs.length > 15, `${sprint.id} must define client inputs`);
    assert.ok(!/SP-0[1-6]/i.test(sprint.name), `${sprint.id} must NOT contain decorative SP-0x codes`);
  }
});

test("Sprints 2: Deterministic Sprint Finder maps all 6 client needs to the exact right sprint (zero LLM)", () => {
  assert.equal(SPRINT_FINDER_PROMPTS.length, 6);
  assert.equal(recommendSprintForNeed("need-idea")?.id, "discovery");
  assert.equal(recommendSprintForNeed("need-tech")?.id, "engineering");
  assert.equal(recommendSprintForNeed("need-ai")?.id, "ai");
  assert.equal(recommendSprintForNeed("need-creative")?.id, "creative");
  assert.equal(recommendSprintForNeed("need-growth")?.id, "growth");
  assert.equal(recommendSprintForNeed("need-seo")?.id, "performance");
  assert.equal(recommendSprintForNeed("unknown"), null);
  assert.equal(getSprintById("creative")?.name, "Creative Development");
});

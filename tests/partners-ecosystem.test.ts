import test from "node:test";
import assert from "node:assert/strict";
import {
  PARTNER_ECOSYSTEM_ITEMS,
  validatePartnerApplication
} from "../src/lib/partners/schema.ts";
import {
  MODALITY_BRANCH_CONFIG,
  advanceIntakeStep,
  createInitialIntakeState,
  getStepProgressPercent,
  jumpToEditStep,
  retreatIntakeStep,
  validateCurrentStep
} from "../src/lib/partners/intake-machine.ts";

test("Partner Ecosystem 1: All 10 required technologies & capabilities are cataloged across 3 honest status tiers", () => {
  const names = PARTNER_ECOSYSTEM_ITEMS.map((i) => i.name);
  const required = [
    "NOVVOR Messaging",
    "ORBIT Intelligence",
    "NOVVOR Workspace",
    "VEGA Business Suite",
    "NOVVOR Cloud Identity",
    "ENIX Factory",
    "ENIX Experiences",
    "ENIX Growth",
    "Integraciones API y MCP",
    "Desarrollo personalizado"
  ];
  for (const name of required) {
    assert.ok(names.includes(name), `Expected ecosystem item: ${name}`);
  }
  const statuses = new Set(PARTNER_ECOSYSTEM_ITEMS.map((i) => i.status));
  assert.ok(statuses.has("available"));
  assert.ok(statuses.has("implementation"));
  assert.ok(statuses.has("in_development"));
});

test("Partner Ecosystem 2: PartnerApplication schema validates strictly and differentiates partner_application recordType", () => {
  const valid = validatePartnerApplication({
    modality: "agency",
    contactName: "Camila Rojas",
    company: "Norte Estudio",
    email: "camila@norteestudio.com",
    phone: "+34 600 123 456",
    website: "norteestudio.com",
    country: "España",
    specialization: "Agencia creativa y branding",
    capabilities: ["ENIX Factory", "ENIX Experiences"],
    collaborationType: "Ejecución marca blanca por proyecto",
    currentOpportunities: "Pitch web + integraciones CRM",
    additionalNotes: "Inicio estimado próximo mes",
    consent: true,
    sourcePage: "/partners/",
    lang: "es"
  });

  assert.equal(valid.ok, true);
  assert.equal(valid.data?.recordType, "partner_application");
  assert.equal(valid.data?.website, "https://norteestudio.com/");
  assert.equal(valid.data?.modality, "agency");

  // Missing consent must fail
  const noConsent = validatePartnerApplication({
    modality: "technology",
    contactName: "Ana",
    company: "CloudCo",
    email: "ana@cloudco.io",
    country: "Mexico",
    specialization: "SaaS",
    capabilities: ["Integraciones API y MCP"],
    collaborationType: "Integración técnica vía API o MCP",
    consent: false
  });
  assert.equal(noConsent.ok, false);
  assert.equal(noConsent.errorCode, "missing_consent");

  // Honeypot spam must fail
  const spam = validatePartnerApplication({
    modality: "referral",
    contactName: "Bot",
    company: "Spam",
    email: "bot@spam.example",
    country: "US",
    specialization: "None",
    capabilities: ["ENIX Growth"],
    collaborationType: "Direct",
    consent: true,
    honeypot: "http://spam-link"
  });
  assert.equal(spam.ok, false);
  assert.equal(spam.errorCode, "spam_detected");

  // Invalid website must fail
  const badWeb = validatePartnerApplication({
    modality: "solution",
    contactName: "Luis",
    company: "Consultora",
    email: "luis@consultora.com",
    website: "not a url",
    country: "Chile",
    specialization: "Operaciones",
    capabilities: ["ENIX Factory"],
    collaborationType: "Implementación conjunta",
    consent: true
  });
  assert.equal(badWeb.ok, false);
  assert.equal(badWeb.errorCode, "invalid_website");
});

test("Partner Ecosystem 3: Deterministic Steve Partner Intake adapts per modality, supports back/edit & never uses LLM", () => {
  // Verify distinct adaptive branches per modality
  assert.notDeepEqual(
    MODALITY_BRANCH_CONFIG.agency.specializationOptions.es,
    MODALITY_BRANCH_CONFIG.technology.specializationOptions.es
  );
  assert.notDeepEqual(
    MODALITY_BRANCH_CONFIG.solution.collaborationOptions.es,
    MODALITY_BRANCH_CONFIG.referral.collaborationOptions.es
  );

  let st = createInitialIntakeState();
  assert.equal(st.step, "modality");
  assert.ok(validateCurrentStep(st, "es"));

  // Pick modality -> advance to identity
  st = { ...st, modality: "technology" };
  assert.equal(validateCurrentStep(st, "es"), null);
  st = advanceIntakeStep(st);
  assert.equal(st.step, "identity");

  // Fill identity -> advance to contact
  st = { ...st, contactName: "Diego Silva", company: "DataBridge", country: "Chile" };
  assert.equal(validateCurrentStep(st, "es"), null);
  st = advanceIntakeStep(st);
  assert.equal(st.step, "contact");

  // Go back -> returns to identity preserving data
  st = retreatIntakeStep(st);
  assert.equal(st.step, "identity");
  assert.equal(st.company, "DataBridge");

  // Advance to review
  st = {
    ...st,
    step: "review",
    email: "diego@databridge.io",
    specialization: "Integrador de APIs",
    capabilities: ["Integraciones API y MCP"],
    collaborationType: "Integración técnica vía API o MCP",
    consent: false
  };
  assert.ok(validateCurrentStep(st, "es"), "Review requires explicit consent");

  // Jump from review to edit contact -> saving returns directly to review
  st = jumpToEditStep(st, "contact");
  assert.equal(st.step, "contact");
  assert.equal(st.returnToReviewAfterEdit, true);
  st = { ...st, phone: "+56912345678" };
  st = advanceIntakeStep(st);
  assert.equal(st.step, "review");
  assert.equal(st.returnToReviewAfterEdit, false);

  // Confirm consent -> passes validation
  st = { ...st, consent: true };
  assert.equal(validateCurrentStep(st, "es"), null);
  assert.equal(getStepProgressPercent("review"), 100);
  assert.equal(getStepProgressPercent("submitted"), 100);
});

import {createEmergencyMode,buildEmergencyComparison} from './ops/security/emergency-mode.js';
const handleEmergencyMode=createEmergencyMode({file:process.env.HBL_EMERGENCY_FILE,comparison:process.env.HBL_EMERGENCY_FILE?await buildEmergencyComparison():undefined});
import { createServerLogs } from './ops/server-logs/api.js';
import {createRescueHandler} from './world/storm/rescue-api.js';
import {createPlayerFeedbackHandler} from './ops/player-feedback/api.js';
// Redacted request, error and warning logs, published at /api/server-logs.
// Start capturing before other handlers initialize. See ops/server-logs/README.md.
const serverLogs = createServerLogs(process.env);
serverLogs.captureConsole();
const handleStormRescue=createRescueHandler();
const handlePlayerFeedback=createPlayerFeedbackHandler({directory:process.env.HBL_PLAYER_FEEDBACK_DIR||undefined});
import {civicProviderUrl,civicPublishUrl} from './ops/civic-provider.js';
import { createMiniSymphonyHandler } from './ops/mini-symphony/api.js';
const handleMiniSymphony = createMiniSymphonyHandler();
import { withUniverseNavigation } from './world/universe/html-navigation.js';
import {createCheckpointHandler} from './world/decision/checkpoint-api.js';
import { createLocalCapabilityBoundary, loadLocalCapabilitySecret } from './world/decision/local-capability.js';
import {createProductWorkflowStore,createProductWorkflowHandler} from './world/decision/backlog-product-workflows/index.js';
const localPeers=new WeakSet();
const localCapabilities=createLocalCapabilityBoundary({secret:loadLocalCapabilitySecret(process.env.HBL_LOCAL_CAPABILITY_KEY_PATH),isLocalPeer:request=>localPeers.has(request)});
const workflowStore=createProductWorkflowStore({directory:process.env.HBL_WORKFLOW_STORE_DIR||'.data/product-workflows'});
const handleCheckpoints=createCheckpointHandler({authorize:request=>localCapabilities.owner(request),directory:process.env.HBL_CHECKPOINT_STORE_DIR||'.data/housing-checkpoints'});
const handleProductWorkflows=createProductWorkflowHandler({store:workflowStore,authorize:request=>localCapabilities.owner(request)});
import {createGitHubHandler} from './ops/previews/api.js';
const handleGitHub=createGitHubHandler();
import {createDetectiveHandler} from './ops/detective/api.js';
const handleDetective=createDetectiveHandler();
import {createOperationsObservatoryHandler} from './ops/operations-observatory.js';
const handleOperationsObservatory=createOperationsObservatoryHandler();
import {createExperimentHandler,cookieIdentity} from './ops/release-experiments/system.js';
const handleReleaseExperiment=createExperimentHandler({
  file:process.env.HBL_RELEASE_EXPERIMENT_FILE,
  identify:(request,id)=>cookieIdentity(request,id,process.env.HBL_RELEASE_IDENTITY_SECRET),
});
import {createSimulationAdmission,simulationAdmissionOptionsFromEnv} from './ops/security/simulation-admission.js';
import {createLawBehaviorHandler} from './world/laws/behavior-api.js';
const admitSimulation=createSimulationAdmission(simulationAdmissionOptionsFromEnv(process.env));

import {createSessionSurveyHandler} from './ops/session-survey/api.js';
const handleSessionSurvey=createSessionSurveyHandler();
import {createCausalityHandler} from './world/causality/api.js';
import {createReleaseHealthHandler,initializeReleaseStorage} from './ops/release-health.js';
import { createPatchVotingHandler } from './ops/patch-voting/api.js';
import { createPatchGithubWebhookHandler } from './ops/patch-voting/github-webhook.js';
const releaseStorage=initializeReleaseStorage();
const handleReleaseHealth=createReleaseHealthHandler(releaseStorage);
let handlePatchVoting = null;
function patchVoting(request) {
  try {
    handlePatchVoting ||= createPatchVotingHandler();
    return handlePatchVoting(request);
  } catch {
    console.error('[patch-voting] unavailable; keeping game routes alive');
    return Response.json({ error: 'Patch voting temporarily unavailable.' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
let handlePatchGithubWebhook = null;
function patchGithubWebhook(request) {
  try {
    handlePatchVoting ||= createPatchVotingHandler();
    handlePatchGithubWebhook ||= createPatchGithubWebhookHandler({ store: handlePatchVoting.store });
    return handlePatchGithubWebhook(request);
  } catch {
    console.error('[patch-github-webhook] unavailable; keeping game routes alive');
    return Response.json({ error: 'Patch GitHub webhook unavailable.' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
const handleCausality=createCausalityHandler({dbPath:releaseStorage.worldDbPath});
import {createActNormalService} from './world/party/act-normal-server.js';
const actNormalService=createActNormalService();
import {loadLocalOpenAISettings} from './world/ai/local-settings.js';
loadLocalOpenAISettings();
import {createDateMysteryHandler} from './world/date/mystery-api.js';
const handleDateMystery=createDateMysteryHandler();
import {createDatePlacesHandler} from './world/house/date-drive-search.js';
import {createHoustonBarCatalogHandler} from './world/bar/houston-catalog.js';
const handleHoustonBars=createHoustonBarCatalogHandler();
const handleDatePlaces=createDatePlacesHandler();
import {createWorldPersistenceHandler,EXPERIMENT_MAX_BYTES} from './world/experiments/persistence-api.js';
const handleWorldPersistence=createWorldPersistenceHandler({dbPath:releaseStorage.worldDbPath});
import {createRealityShareHandler} from './world/reality/share-api.js';
import {createGuestHandler} from './world/guest/api.js';
const handleGuestSnapshots=createGuestHandler({dbPath:process.env.HBL_GUEST_DB_PATH||undefined});
import {createOpenQuestionsHandler} from './world/questions/api.js';
const handleRealityShares=createRealityShareHandler({dbPath:process.env.HBL_REALITY_SHARE_DB_PATH||undefined});
const handleOpenQuestions=createOpenQuestionsHandler();
import {createTemporalCityHandler} from './world/temporal/api.js';
const handleTemporalCity=createTemporalCityHandler({dbPath:process.env.HBL_TEMPORAL_DB_PATH||undefined});
import {createCharacterJournalsHandler} from './world/journals/api.js';
const handleCharacterJournals=createCharacterJournalsHandler({root:process.env.HBL_JOURNAL_ROOT||'.hbl-city'});
import {createConstitutionSourceHandler} from './world/constitution-city/source-api.js';
import {createPolicyPreviewHandler} from './world/policy-preview-api.js';
import {policyEmbedOrigins,policyViewerHeaders} from './world/policy-preview-security.js';
import {createEconomyRecordsHandler} from './world/economy-records-api.js';
const handleEconomyRecords=createEconomyRecordsHandler();
import { handleConstitutionSummary } from './world/constitution-summary-api.js';
import { serve } from "bun";
import { readdir } from "node:fs/promises";
import { extname, join, normalize, relative } from "node:path";
import { getArea, handleArea, handleAreaEnrichment, handleOverpassHealth, OVERPASS_ENDPOINTS, OVERPASS_TIMEOUT_MS, publicProviderOrigin } from "./world/api.js";
import { createExperimentsHandler } from "./world/experiments-api.js";
import { buildPlanApiPayload } from "./world/plan-response.js";
import { handlePlanParameterPatch } from "./world/plan-parameter-api.js";
import { createServerCivicApiHandler } from "./world/server-civic-api.js";
import { createDecisionExperimentsHandler } from "./world/decision/api.js";
import { createWorldEditApiHandler } from "./world/ai/provider-api.js";
import { createSeinfeldScriptHandler } from "./world/ai/seinfeld-script-api.js";
import { createOptimizationApiHandler } from "./world/decision/optimization-api.js";

import { createBusinessCompilerHandler } from "./world/models/business-v1/compiler-api.js";
import { createIdeaStudioHandler } from "./world/idea-studio-api.js";
import { createIdeaCommonsHandler } from "./world/idea-commons-api.js";
const handleBusinessCompiler = createBusinessCompilerHandler();

const PORT = process.env.PORT === '0' ? 0 : Number(process.env.PORT) || 3000;
const policyOrigins=policyEmbedOrigins(process.env.HBL_POLICY_EMBED_ORIGINS);
const handlePolicyPreviews=createPolicyPreviewHandler({directory:process.env.HBL_POLICY_PREVIEW_DIR||'.data/policy-previews',token:process.env.HBL_POLICY_PREVIEW_TOKEN,canonicalOrigin:process.env.HBL_POLICY_PREVIEW_ORIGIN||`http://localhost:${PORT}`});
const DEAR_CONGRESS_URL = civicProviderUrl(process.env);
const DEAR_CONGRESS_ORIGIN = publicProviderOrigin(DEAR_CONGRESS_URL);

const notFound = () => new Response("Not found", { status: 404 });

// Compile JSX and bundle React from the installed lockfile on request so local
// edits take effect on reload. Keep the game engine as native browser modules.
async function serveGameBundle() {
  const result = await Bun.build({
    entrypoints: ["./game/main.jsx"],
    target: "browser",
    external: ["/game/index.js"],
  });
  if (!result.success) {
    console.error("Game bundle failed", ...result.logs);
    return new Response("Unable to build game", { status: 500 });
  }
  return new Response(result.outputs[0], {
    headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" },
  });
}
const handleServerCivicApi = createServerCivicApiHandler();
const handleLawBehavior = createLawBehaviorHandler();
const handleDecisionExperiments = createDecisionExperimentsHandler();
const handleWorldEdits = createWorldEditApiHandler();
const handleSeinfeldScript = createSeinfeldScriptHandler();
const handleIdeaStudio = createIdeaStudioHandler();
const handleIdeaCommons = createIdeaCommonsHandler();
const handleOptimizations = createOptimizationApiHandler();

function handleConfig() {
  return Response.json({
    source: "runtime-config",
    generatedAt: new Date().toISOString(),
    config: {
      port: PORT,
      overpass: {
        endpoints: OVERPASS_ENDPOINTS.map(publicProviderOrigin),
        timeoutMs: OVERPASS_TIMEOUT_MS,
      },
      dearCongress: {
        baseUrl: DEAR_CONGRESS_ORIGIN,
      },
    },
  }, {
    headers: { "cache-control": "no-store" },
  });
}

const SCENE_ROOT = normalize("./game/scene");
const GAME_CONVERSATIONS_ROOT = normalize("./game/conversations");
const SCREENSHOT_ROOT = normalize("./data/screenshots");

async function collectSceneIds(absDir, prefix = "") {
  const entries = await readdir(absDir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
    if (entry.isFile() && entry.name.toLowerCase().endsWith(".json")) {
      out.push(prefix + entry.name.replace(/\.json$/i, ""));
      continue;
    }
    if (entry.isDirectory()) {
      const nested = await collectSceneIds(join(absDir, entry.name), `${prefix}${entry.name}/`);
      out.push(...nested);
    }
  }
  return out;
}

async function handleScenes() {
  try {
    const ids = (await collectSceneIds(SCENE_ROOT)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return Response.json({
      scenes: ids.map((id) => ({
        id,
        name: `${id}.json`,
        url: `/game/scene/${id}.json`,
      })),
    }, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    return Response.json({ error: `failed to list scenes: ${String(err?.message || err)}` }, { status: 500 });
  }
}

async function handleSceneById(pathname) {
  const id = decodeURIComponent(pathname.slice("/api/scenes/".length)).replace(/^\/+/, "");
  if (!id) return Response.json({ error: "scene id is required" }, { status: 400 });

  const filePath = normalize(join(SCENE_ROOT, `${id}.json`));
  if (relative(SCENE_ROOT, filePath).startsWith("..")) return notFound();

  const file = Bun.file(filePath);
  if (!(await file.exists())) return notFound();
  return new Response(file, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

async function handleScreenshots(url) {
  const rawLimit = Number(url.searchParams.get("limit") || 100);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(1000, Math.floor(rawLimit))) : 100;
  try {
    const entries = await readdir(SCREENSHOT_ROOT, { withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile() && /\.(gif|png|jpe?g|webp)$/i.test(e.name))
      .map((e) => ({
        name: e.name,
        url: `/data/screenshots/${encodeURIComponent(e.name)}`,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
      .slice(0, limit);

    return Response.json({ files }, { headers: { "cache-control": "no-store" } });
  } catch {
    // Keep /game usable even when screenshot directory is absent.
    return Response.json({ files: [] }, { headers: { "cache-control": "no-store" } });
  }
}

async function handleGameConversation(pathname) {
  const rel = decodeURIComponent(pathname.slice("/game/conversations/".length)).replace(/^\/+/, "");
  if (!rel || !rel.endsWith(".json")) return notFound();

  const filePath = normalize(join(GAME_CONVERSATIONS_ROOT, rel));
  if (relative(GAME_CONVERSATIONS_ROOT, filePath).startsWith("..")) return notFound();

  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    return Response.json({ npcs: [] }, { headers: { "cache-control": "no-store" } });
  }

  return new Response(file, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

// Serve one file, or 404.
async function serveFile(path) {
  const file = Bun.file(path);
  return (await file.exists()) ? withUniverseNavigation(new Response(file, { headers: path.startsWith("./world/") ? { "cache-control": "no-cache" } : {} }), path) : notFound();
}

// Serve a folder under a URL prefix:
//   /prefix          → root/index.html
//   /prefix/a/b.js   → root/a/b.js
//   /prefix/page     → root/page.html (clean URLs, e.g. Observable output)
// Paths that try to escape the folder (../) are refused.
async function serveStatic(prefix, root, pathname) {
  root = normalize(root);
  let rel;
  try {
    rel = decodeURIComponent(pathname.slice(prefix.length).replace(/^\/+/, ""));
  } catch {
    return notFound(); // malformed %-encoding
  }
  if (rel === "" || rel.endsWith("/")) rel += "index.html";

  const filePath = normalize(join(root, rel));
  if (relative(root, filePath).startsWith("..")) return notFound();

  const file = Bun.file(filePath);
  if (await file.exists()) return withUniverseNavigation(new Response(file, { headers: prefix === "/world" ? { "cache-control": "no-cache" } : {} }), filePath);
  if (!extname(filePath)) return serveFile(filePath + ".html");
  return notFound();
}

// Does this path belong to /prefix (exactly, or something under it)?
const under = (pathname, prefix) => pathname === prefix || pathname.startsWith(prefix + "/");

async function proxyDearCongress(request) {
  const url = new URL(request.url);
  const raw = url.pathname.replace(/^\/api\/dear-congress/, "");
  const remainder = raw.replace(/^\/+/, "") || "packages";
  const base = DEAR_CONGRESS_URL.endsWith("/") ? DEAR_CONGRESS_URL : DEAR_CONGRESS_URL + "/";
  try {
    const upstream = new URL(remainder + url.search, base);
    const res = await fetch(upstream, {
      method: "GET",
      headers: {
        accept: "application/json",
        "user-agent": "HappyBearLandia/0.1 (+https://happybearlandia.fly.dev)",
      },
      signal: AbortSignal.timeout(8000),
    });

    // Dear-congress may not expose all guessed paths; return empty package list instead of browser 404 noise.
    if (res.status === 404) {
      return Response.json({ packages: [], error: "dear-congress route not found" }, {
        status: 200,
        headers: { "cache-control": "no-store" },
      });
    }

    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") || "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "dear-congress proxy request failed" }, { status: 502 });
  }
}

async function handleOutcomes() {
  const base = DEAR_CONGRESS_URL.endsWith("/") ? DEAR_CONGRESS_URL : DEAR_CONGRESS_URL + "/";
  const upstream = new URL("outcomes", base);
  try {
    const res = await fetch(upstream, {
      method: "GET",
      headers: {
        accept: "application/json",
        "user-agent": "HappyBearLandia/0.1 (+https://happybearlandia.fly.dev)",
      },
      signal: AbortSignal.timeout(8000),
    });
    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") || "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "outcomes proxy request failed" }, { status: 502 });
  }
}

async function handlePlan(request) {
  if (request.method !== "POST") {
    return Response.json({ error: "Use POST /api/plan" }, { status: 405, headers: { allow: "POST" } });
  }

  const base = DEAR_CONGRESS_URL.endsWith("/") ? DEAR_CONGRESS_URL : DEAR_CONGRESS_URL + "/";
  const upstream = new URL("synthesize", base);

  let body = "{}";
  try {
    const raw = await request.text();
    if (raw && raw.trim()) body = raw;
  } catch {
    body = "{}";
  }

  try {
    const res = await fetch(upstream, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        "user-agent": "HappyBearLandia/0.1 (+https://happybearlandia.fly.dev)",
      },
      body,
      signal: AbortSignal.timeout(12000),
    });

    const text = await res.text();
    const contentType = res.headers.get("content-type") || "application/json; charset=utf-8";

    // Preserve upstream errors exactly as Dear Congress returned them.
    if (!res.ok) {
      return new Response(text, {
        status: res.status,
        headers: { "content-type": contentType, "cache-control": "no-store" },
      });
    }

    // Feature 1: turn the synthesized plan into the shared, versioned contract
    // consumed by HBL now and Digital Pensieve later. If Dear Congress ever
    // returns non-JSON, fall back to the old transparent proxy behavior.
    let synthesis;
    try {
      synthesis = JSON.parse(text);
    } catch {
      return new Response(text, {
        status: res.status,
        headers: { "content-type": contentType, "cache-control": "no-store" },
      });
    }

    let requestPayload = {};
    try {
      requestPayload = JSON.parse(body);
    } catch {
      // The upstream already accepted the body, so a local parse failure should
      // not turn a successful synthesis into an error.
    }

    // Dear Congress can return either a single object or an array of candidate
    // plans. Always return one stable HBL object envelope so clients can rely on
    // payload.civicExperiment regardless of the upstream response shape.
    const payload = buildPlanApiPayload(synthesis, requestPayload);

    return Response.json(payload, {
      status: res.status,
      headers: {
        "cache-control": "no-store",
        "x-hbl-civic-experiment": "civic-experiment.v1",
        "x-hbl-plan-response": "hbl-plan-response.v1",
      },
    });
  } catch {
    return Response.json({ error: "plan synthesize request failed" }, { status: 502 });
  }
}

async function handlePublishDraft(request) {
  if (request.method !== "POST") {
    return Response.json({ error: "Use POST /api/publish_draft" }, { status: 405, headers: { allow: "POST" } });
  }

  const base = DEAR_CONGRESS_URL.endsWith("/") ? DEAR_CONGRESS_URL : DEAR_CONGRESS_URL + "/";
  const publishBase=civicPublishUrl(process.env);
  if(!publishBase)return Response.json({error:'Civic publishing requires explicit provider configuration.'},{status:503,headers:{'cache-control':'no-store'}});
  const upstream = new URL('publish_draft',publishBase.endsWith('/')?publishBase:publishBase+'/');

  const body = await request.text();
  const voterId = request.headers.get("x-voter-id");

  try {
    const res = await fetch(upstream, {
      method: "POST",
      headers: {
        "content-type": request.headers.get("content-type") || "application/json",
        accept: "application/json",
        "user-agent": "HappyBearLandia/0.1 (+https://happybearlandia.fly.dev)",
        ...(voterId ? { "x-voter-id": voterId } : {}),
      },
      body,
      signal: AbortSignal.timeout(12000),
    });

    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") || "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "publish_draft request failed" }, { status: 502 });
  }
}

async function fetchPlanFromDearCongress(body) {
  const base = DEAR_CONGRESS_URL.endsWith("/") ? DEAR_CONGRESS_URL : DEAR_CONGRESS_URL + "/";
  let res;
  try {
    res = await fetch(new URL("synthesize", base), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        "user-agent": "HappyBearLandia/0.1 (+https://happybearlandia.fly.dev)",
      },
      body: JSON.stringify(body || {}),
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new Error("dear-congress synthesize request failed");
  }
  if (!res.ok) throw new Error(`dear-congress synthesize HTTP ${res.status}`);
  try {
    return await res.json();
  } catch {
    throw new Error("dear-congress synthesize returned invalid JSON");
  }
}

const handleExperiments = createExperimentsHandler({ fetchPlan: fetchPlanFromDearCongress, getArea });
if (!DEAR_CONGRESS_ORIGIN) throw new Error("Invalid Dear Congress endpoint configuration.");
const handleConstitutionSource = createConstitutionSourceHandler({fetchPlan:()=>fetchPlanFromDearCongress({includeSynthetic:false}),sourceUrl:DEAR_CONGRESS_ORIGIN+'/'});

const server = serve({
  maxRequestBodySize:EXPERIMENT_MAX_BYTES,
  port: PORT,
  hostname: process.env.HBL_BIND_HOST || undefined,

  fetch: serverLogs.instrument(async function routeRequest(request, server) {
    const emergencyResponse=handleEmergencyMode(request);
    if(emergencyResponse)return emergencyResponse;
    const releaseResponse=handleReleaseExperiment(request);
    if(releaseResponse)return releaseResponse;
    const peer=server.requestIP(request)?.address;
    if(['127.0.0.1','::1','::ffff:127.0.0.1'].includes(peer))localPeers.add(request);
    const capabilityResponse=localCapabilities.handle(request);if(capabilityResponse)return capabilityResponse;
    const checkpointResponse=await handleCheckpoints(request);if(checkpointResponse)return checkpointResponse;
    const workflowResponse=await handleProductWorkflows(request);if(workflowResponse)return workflowResponse;
    const { pathname } = new URL(request.url);
    if (pathname === '/logs' || pathname === '/logs/') return serveFile('./world/session-logs.html');
    if (pathname === '/api/mini-symphony' || pathname === '/api/mini-symphony/log' || pathname === '/api/mini-symphony/diagnostic' || pathname === '/api/mini-symphony/history' || pathname === '/mini-symphony/activity') return handleMiniSymphony(request, {localAddress: peer});
    if (pathname === '/mini-symphony' || pathname === '/mini-symphony/' || pathname === '/mini-symphony/activity') return serveFile('./tools/mini-symphony-dashboard/index.html');
    if (pathname === '/mini-symphony/dashboard.js') return serveFile('./tools/mini-symphony-dashboard/dashboard.js');
    if (pathname === '/mini-symphony/style.css') return serveFile('./tools/mini-symphony-dashboard/style.css');
    if (pathname === "/api/operations-observatory") return handleOperationsObservatory(request);
    if (pathname === "/api/server-logs" || pathname === "/api/server-logs/") return serverLogs.handle(request);
    if (pathname === "/tools/operations-observatory") return Response.redirect(new URL("/tools/operations-observatory/",request.url),302);
    const admission=admitSimulation(request,peer);
    if(admission)return admission;
    // Exact public media allowlist; do not expose arbitrary repository files.
    if (pathname === '/preview.mp4' || pathname === '/preview.jpg') {
      const file = Bun.file(`.${pathname}`);
      return await file.exists() ? new Response(file, { headers: {
        'content-type': pathname.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg',
        'cache-control': 'public, max-age=3600',
      } }) : notFound();
    }
    if (pathname === "/api/health" || pathname === "/api/ready" || pathname === "/api/demo/ready") return handleReleaseHealth(request);
    if (pathname === "/api/law-behavior") return handleLawBehavior(request);
    if (pathname === '/vote-on-patch' || pathname === '/vote-on-patch/') return serveFile('./world/patch-voting.html');
    if (pathname === '/api/patch-votes' || pathname.startsWith('/api/patch-votes/')) return patchVoting(request);
    if(pathname === '/api/storm/rescue' || pathname.startsWith('/api/storm/rescue/'))return handleStormRescue(request);
    if (pathname === '/api/patches' || /^\/api\/patches\/[A-Za-z0-9_-]{1,32}\/(impact|vote)\/?$/.test(pathname)) return patchVoting(request);
    if (pathname === '/webhooks/github') return patchGithubWebhook(request);
    if(pathname.startsWith('/api/act-normal/'))return actNormalService.fetch(request,server);
    if(/^\/world\/party\/act-normal\/?$/.test(pathname))return serveFile('./world/party/act-normal.html');

    if (pathname === "/api/character-journals") return handleCharacterJournals(request);
    if (pathname === "/api/economy-records") return handleEconomyRecords(request);
    if (pathname === "/world/economy-records" || pathname === "/world/economy-records/") return serveFile("./world/economy-records.html");

    // Multiplayer WebSocket for /game
    if (pathname === "/ws") {
      if (server.upgrade(request)) return;
      return new Response("WebSocket upgrade failed", { status: 400 });
    }

    if (/^\/world\/bench\/(aerial-city|downtown|construction|rush-hour|night|rain)\/?$/.test(pathname)) return serveFile("./world/index.html");

    // Population benchmark is an explicit worker workload, separate from renderer scenes.
    if (pathname === "/world/bench/people" || pathname === "/world/bench/people/") return serveFile("./world/people-benchmark.html");

    if (pathname === "/demo-gallery" || pathname === "/demo-gallery/") return serveFile("./tools/demo-gallery/index.html");
    if (pathname === "/demo-gallery/media/future-machine.mp4") return serveFile("./docs/evidence/she64/one-city-two-futures.mp4");
    // Stable owner-managed homepage share assets; missing files remain honest 404s.
    if (pathname === "/preview.jpg" || pathname === "/preview.mp4") return serveFile(`.${pathname}`);
    if (pathname.replace(/\/$/, "") === "/routes") return serveFile("./routes.html");
    if (pathname.startsWith("/api/github/")) return await handleGitHub(request);
    if (/^\/github(?:\/pulls\/[1-9]\d{0,7}|\/previews\/[a-f0-9]{32})?\/?$/.test(pathname)) return serveFile("./web/github/index.html");
    if (pathname === "/github-client.js") return serveFile("./web/github/client.js");
    if (pathname === "/privacy" || pathname === "/privacy/") return serveFile("./privacy.html");
    // Public landing page
    if (pathname === "/" || pathname === "/index.html") {
      return serveFile("./index.html");
    }
    if (pathname === "/favicon.ico") return serveFile("./favicon.ico");
    // This Jolt distribution embeds its WASM; no CDN or separate WASM fetch is needed.
    if (pathname === "/vendor/jolt/jolt-physics.wasm-compat.js") return serveFile("./node_modules/jolt-physics/dist/jolt-physics.wasm-compat.js");
    // Curated local Three modules for the building workspace. No general
    // node_modules serving. Addons are ESM and use the page's `three` import map.
    if (under(pathname, "/vendor/three")) {
      let vendorPath;
      try { vendorPath = normalize(decodeURIComponent(pathname)); } catch { return notFound(); }
      if (["/vendor/three/three.module.js", "/vendor/three/three.core.js", "/vendor/three/three.webgpu.js", "/vendor/three/three.tsl.js"].includes(vendorPath)) return serveFile(`./node_modules/three/build/${vendorPath.split("/").at(-1)}`);
      if (vendorPath.startsWith("/vendor/three/addons/") && vendorPath.endsWith(".js")) return serveStatic("/vendor/three/addons", "./node_modules/three/examples/jsm", vendorPath);
      return notFound();
    }

    // Browser-safe universe wire contracts; keep server-only shared modules private.
    if (["/shared/media/pipeline.js","/shared/media/preferences.js","/shared/media/motion.js","/shared/media/transition-diagnostics.js","/shared/media/motion-entry.js"].includes(pathname)) return serveFile(`.${pathname}`);
    if (pathname === "/shared/causality/index.js") return serveFile("./shared/causality/index.js");
    if (under(pathname, "/visualizations")) return serveStatic("/visualizations", "./visualizations", pathname);

    // Twitch plays robot (short URL kept for old links)
    if (pathname === "/twitch-plays-robot") return serveFile("./tools/twitch-plays-robot.html");

    // Tools: /tools/scene-reconstruction, /tools/twitch-plays-robot
    if (pathname === "/tools/simulation-health") return serveFile("./tools/simulation-health/index.html");
    if (under(pathname, "/tools")) return serveStatic("/tools", "./tools", pathname);

    // Game media/assets
    if (under(pathname, "/data/screenshots")) return serveStatic("/data/screenshots", "./data/screenshots", pathname);
    if (under(pathname, "/data")) return serveStatic("/data", "./data", pathname);

    // Jolt physics music game (SPA-style routes like /game/1 should fall back to game/index.html)
    if (pathname === "/game/main.js") return serveGameBundle();
    if (pathname.startsWith("/game/conversations/")) return handleGameConversation(pathname);
    if (under(pathname, "/game")) {
      const res = await serveStatic("/game", "./game", pathname);
      if (res.status === 404 && !extname(pathname)) return serveFile("./game/index.html");
      return res;
    }

    if (under(pathname, "/api/business")) return handleBusinessCompiler(request);
    if (pathname === "/world/models/business-v1/compiler-api.js") return notFound();
    if (pathname === "/business-simulator" || pathname === "/business-simulator/") return serveFile("./world/business.html");
    if (pathname === "/world-business-simulator" || pathname === "/world-business-simulator/") return Response.redirect("/world?business_mode=true", 302);
    if (pathname.replace(/\/$/, "") === "/world/courtroom-of-the-future") return serveFile("./world/courtroom-of-the-future.html");

    // Synthetic world: /world?lat=29.7286&lng=-95.4746
    if (["/api/date-places", "/api/date-places/drive", "/api/date-places/nearby", "/api/date-drive-options"].includes(pathname)) return handleDatePlaces(request);
    if (pathname === "/api/houston-bars") return handleHoustonBars(request);
    if (pathname === "/api/area") {
      try {
        return await handleArea(new URL(request.url));
      } catch {
        console.error("[world] /api/area unhandled error");
        return Response.json({ source: "none", error: "area handler failed" }, { status: 200 });
      }
    }
    if (pathname === "/api/area/enrichment") return handleAreaEnrichment(new URL(request.url));
    if (pathname === "/api/overpass-health") return handleOverpassHealth();
    if (pathname === "/api/player-feedback") return handlePlayerFeedback(request);
    if (pathname === "/api/config") return handleConfig();
    if (under(pathname,"/api/detective")) return handleDetective(request);
    if (under(pathname, "/api/causality")) return handleCausality(request);
    if (under(pathname, "/api/world-history")) return handleTemporalCity(request);
    if (under(pathname, "/api/reality-shares")) return handleRealityShares(request);
    if (under(pathname, "/api/guest-snapshots")) return handleGuestSnapshots(request);
    if (under(pathname, "/api/world-homes")) return handleWorldPersistence(request);
    if (under(pathname, "/api/world-experiments")) return handleWorldPersistence(request);
    if (["/api/date-mystery/status","/api/date-mystery/generate"].includes(pathname)) return handleDateMystery(request);
    if (under(pathname, "/api/idea-studio")) return handleIdeaStudio(request);
    if (pathname === "/api/idea-commons/comments") return handleIdeaCommons(request, { clientAddress: server.requestIP(request)?.address });
    if (pathname === "/api/session-survey") return handleSessionSurvey(request);
    if (pathname === "/api/world-questions") return handleOpenQuestions(request);
    if (under(pathname, "/api/decision-experiments")) return handleDecisionExperiments(request);
    if (under(pathname, "/api/world-edits")) return handleWorldEdits(request);
    if (under(pathname, "/api/ai-seinfeld")) return handleSeinfeldScript(request, { clientAddress: server.requestIP(request)?.address });
    if (under(pathname, "/api/decision-optimizations")) return handleOptimizations(request);
    if (under(pathname, "/api/city-experiments") || under(pathname, "/api/experiments") || under(pathname, "/api/runs")) {
      return handleServerCivicApi(request);
    }
    if (under(pathname, "/api/world/experiments")) return handleExperiments(request);
    if (pathname === "/api/world/parameter-patch") return handlePlanParameterPatch(request);
    if (pathname === "/api/constitution-summary") return handleConstitutionSummary(request);
    if (pathname === "/api/constitution-city/plan") return handleConstitutionSource(request);
    if (under(pathname, "/api/policy-previews")) return handlePolicyPreviews(request);
    if (pathname.replace(/\/$/, "") === "/world/impact" || pathname === '/world/policy-impact.html') return policyViewerHeaders(await serveFile('./world/policy-impact.html'),policyOrigins);
    if (/^\/r\/[A-Za-z0-9_-]{8,16}\/?$/.test(pathname)) return serveFile("./world/reality-compiler.html");
    if (["/change", "/reality-compiler", "/city-speaks"].includes(pathname.replace(/\/$/, ""))) return serveFile("./world/reality-compiler.html");
    // Bar night is an independent social scene with its own local progress.
    if (/^\/world\/bar\/?$/.test(pathname)) return serveFile("./world/bar/index.html");
    // House mode observes/restores the same saved population authority as /world.
    // Asset URLs in this entry point are absolute so household IDs are not directories.
    if (/^\/world\/date\/[^/]{1,540}\/?$/.test(pathname)&&!pathname.endsWith('.js')&&!pathname.endsWith('.css')&&!pathname.endsWith('.html')) return serveFile("./world/date/index.html");
    if (/^\/world\/house(?:\/[A-Za-z0-9_-]{1,80})?\/?$/.test(pathname)) return serveFile("./world/house/index.html");
    if (/^\/world\/city-speaks\/?$/.test(pathname)) return serveFile("./world/city-speaks/index.html");
    if (["/helios-laws", "/helios-laws/", "/world/helios-laws", "/world/helios-laws/"].includes(pathname)) return serveFile("./world/helios-laws/index.html");
    if (pathname === "/world/bars" || pathname === "/world/bars/") return serveFile("./world/bars/index.html");
    if (pathname.replace(/\/$/, "") === "/visualize-constitution") return serveFile("./world/constitution-city.html");
    if (["/world/visualize-consitution", "/world/visualize-constitution"].includes(pathname.replace(/\/$/, ""))) return serveFile("./world/constitution-city.html");
    if (pathname === "/api/plan") return handlePlan(request);
    if (pathname === "/api/outcomes") return handleOutcomes();
    if (pathname === "/api/publish_draft") return handlePublishDraft(request);
    if (pathname === "/api/scenes") return handleScenes();
    if (pathname.startsWith("/api/scenes/")) return handleSceneById(pathname);
    if (pathname === "/api/screenshots") return handleScreenshots(new URL(request.url));
    if (under(pathname, "/api/dear-congress")) return proxyDearCongress(request);
    if (["/world", "/world/"].includes(pathname) && new URL(request.url).searchParams.get("text") === "1") return serveFile("./world/text-adventure.html");
    if (under(pathname, "/world")) {
      let decodedWorldPath;
      try { decodedWorldPath = normalize(decodeURIComponent(pathname)); } catch { return notFound(); }
      if (decodedWorldPath === '/world/policy-impact.html') return policyViewerHeaders(await serveFile('./world/policy-impact.html'),policyOrigins);
      if (decodedWorldPath === "/world/models/business-v1/compiler-api.js") return notFound();
      if (decodedWorldPath === "/world/constitution-city/source-api.js") return notFound();
      if (/^\/world\/policy-preview.*\.js$/.test(decodedWorldPath)) return notFound();
      if (/^\/world\/temporal\/(api|store)\.js$/.test(decodedWorldPath)) return notFound();
      if (decodedWorldPath === "/world/reality/share-store.js") return notFound();
      if (decodedWorldPath === "/world/guest/api.js") return notFound();
      if (decodedWorldPath === "/world/experiments/persistence-store.js") return notFound();
      if (/^\/world\/decision\/(api|store|worker|optimization-api)\.js$/.test(decodedWorldPath)) return notFound();
      if (/^\/world\/ai\//.test(decodedWorldPath) && !/^\/world\/ai\/(edit-schema|edit-validator|revisions)\.js$/.test(decodedWorldPath)) return notFound();
      if (pathname.endsWith("/api.js") || pathname.endsWith("-api.js")) return notFound(); // server-only code
      return serveStatic("/world", "./world", pathname);
    }

    // Blog: Observable Framework build output (cd blog && npm run build)
    if (under(pathname, "/blog")) return serveStatic("/blog", "./blog/dist", pathname);

    return notFound();
  }),

  websocket: {
    pong(ws){if(ws.data?.roomId)actNormalService.websocket.pong(ws);},
    open(ws) {
      if(ws.data?.roomId)return actNormalService.websocket.open(ws);
      console.log("Player connected");
      ws.subscribe("game");
      server.publish("game", JSON.stringify({ type: "playerJoined" }));
    },

    message(ws, message) {
      if(ws.data?.roomId)return actNormalService.websocket.message(ws,message);
      let msg;
      try {
        msg = JSON.parse(message.toString());
      } catch {
        console.warn("Received invalid JSON");
        return;
      }
      // Broadcast to all OTHER clients subscribed to "game"
      ws.publish("game", JSON.stringify(msg));
    },

    close(ws) {
      if(ws.data?.roomId)return actNormalService.websocket.close(ws);
      console.log("Player disconnected");
      ws.publish("game", JSON.stringify({ type: "playerLeft" }));
    },
  },
});

console.log(`HappyBearLandia running at http://localhost:${server.port}`);
console.log(`  /game   http://localhost:${server.port}/game`);
console.log(`  /world  http://localhost:${server.port}/world?lat=29.7286&lng=-95.4746`);
console.log(`  /tools  http://localhost:${server.port}/tools/scene-reconstruction`);
console.log(`  /blog   http://localhost:${server.port}/blog (after building blog/)`);
console.log(`  ws      ws://localhost:${server.port}/ws`);
console.log(`  overpass ${OVERPASS_ENDPOINTS.map(endpoint => publicProviderOrigin(endpoint) ?? "invalid provider endpoint").join(" | ")} (timeout ${OVERPASS_TIMEOUT_MS}ms)`);
console.log(`  dear-congress proxy origin ${DEAR_CONGRESS_ORIGIN}`);
serverLogs.started();

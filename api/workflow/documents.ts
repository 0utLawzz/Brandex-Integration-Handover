import { createClient } from "@supabase/supabase-js";
import type { IncomingMessage, ServerResponse } from "node:http";
import {
  buildWorkflowGenerationPayload,
  extractGoogleDriveFileId,
  GENERATED_DOCUMENT_LABELS,
  type WorkflowClientSource,
  type WorkflowGenerationSource,
} from "../../src/lib/workflowDocuments";

type JsonBody = {
  requestId?: string;
  caseId?: string;
};

function respond(res: ServerResponse, status: number, body: Record<string, unknown>) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<JsonBody> {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > 16_384) throw new Error("Request body exceeds the allowed size.");
    chunks.push(buffer);
  }
  const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid request body.");
  return body as JsonBody;
}

function sameOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return false;
  const forwardedHost = req.headers["x-forwarded-host"];
  const requestHost = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost || req.headers.host;
  try {
    return new URL(origin).host === requestHost;
  } catch {
    return false;
  }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected server error.";
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return respond(res, 405, { error: "Method not allowed." });
  }
  if (!sameOrigin(req)) return respond(res, 403, { error: "Request origin was not accepted." });
  if (process.env.VERCEL_ENV === "production") {
    return respond(res, 403, { error: "Google Drive generation is disabled in production." });
  }
  const enabled = process.env.BRANDEX_DRIVE_ENABLED === "true"
    && (process.env.VERCEL_ENV === "preview"
      || (process.env.NODE_ENV === "development" && process.env.BRANDEX_ENABLE_LOCAL_DRIVE === "true"));
  if (!enabled) return respond(res, 503, { error: "Google Drive generation is not enabled for this preview environment." });

  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const url = process.env.VITE_SUPABASE_URL;
  const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const scriptUrl = process.env.BRANDEX_APPS_SCRIPT_URL;
  const scriptToken = process.env.BRANDEX_APPS_SCRIPT_TOKEN;
  if (!token || !url || !publishableKey || !scriptUrl || !scriptToken) {
    return respond(res, 503, { error: "Required preview environment configuration is incomplete." });
  }

  let parsedScriptUrl: URL;
  try {
    parsedScriptUrl = new URL(scriptUrl);
  } catch {
    return respond(res, 503, { error: "The configured Apps Script URL is invalid." });
  }
  if (parsedScriptUrl.protocol !== "https:" || parsedScriptUrl.hostname !== "script.google.com") {
    return respond(res, 503, { error: "The configured Apps Script URL is not an approved Google endpoint." });
  }

  let body: JsonBody;
  try {
    body = await readJson(req);
  } catch (error) {
    return respond(res, 400, { error: errorText(error) });
  }
  if (!body.caseId || body.caseId.length > 200 || !body.requestId
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.requestId)) {
    return respond(res, 400, { error: "A valid case and request identifier are required." });
  }

  const supabase = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: authData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !authData.user) return respond(res, 401, { error: "A valid staff session is required." });

  const { data: profile, error: roleError } = await supabase.from("profiles")
    .select("role")
    .eq("user_id", authData.user.id)
    .maybeSingle();
  if (roleError) return respond(res, 502, { error: "Staff permissions could not be verified." });
  if (profile?.role !== "admin") return respond(res, 403, { error: "Only an administrator can generate these documents." });

  const { data: previousEvents, error: previousError } = await supabase.from("workflow_document_events")
    .select("event_type")
    .eq("request_id", body.requestId);
  if (previousError) return respond(res, 502, { error: "Document history could not be checked." });
  if (previousEvents?.length) {
    return respond(res, 409, { error: "This request was already started. Check the document history before retrying." });
  }

  const { data: record, error: recordError } = await supabase.from("trademarks")
    .select("*")
    .eq("id", body.caseId)
    .maybeSingle();
  if (recordError || !record) return respond(res, 404, { error: "The case could not be loaded." });
  if (record.status === "STOPPED" || record.lifecycle_state !== "ACTIVE" || record.is_archived) {
    return respond(res, 409, { error: "Documents can only be generated for an active, unarchived case." });
  }

  const { data: clients, error: clientError } = await supabase.from("clients")
    .select("code,name,client_prefix,city,folder_reference,drive_folder_id")
    .eq("code", record.client_code);
  if (clientError) return respond(res, 502, { error: "The saved client identity could not be verified." });
  if (!clients || clients.length !== 1) {
    return respond(res, 409, { error: "Select one unambiguous saved client profile before generating documents." });
  }

  const client = clients[0] as WorkflowClientSource;
  const generation = buildWorkflowGenerationPayload(
    record as WorkflowGenerationSource,
    client,
    new Date().toISOString().slice(0, 10),
  );
  if (generation.missingFields.length) {
    return respond(res, 422, {
      error: `Complete the case document details first: ${generation.missingFields.join(", ")}.`,
      missingFields: generation.missingFields,
    });
  }

  const { error: startedError } = await supabase.from("workflow_document_events").insert({
    request_id: body.requestId,
    trademark_id: record.id,
    event_type: "started",
    summary: "Document generation started.",
    actor_id: authData.user.id,
  });
  if (startedError) return respond(res, 409, { error: "This request could not be reserved. Check document history before retrying." });

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);
    let upstream: Response;
    try {
      upstream = await fetch(scriptUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...generation.payload,
          action: "generateFromForm",
          accessToken: scriptToken,
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    const result = await upstream.json().catch(() => null) as {
      ok?: boolean;
      tm1Url?: string;
      tm1Name?: string;
      tm48Url?: string;
      tm48Name?: string;
    } | null;
    if (!upstream.ok || result?.ok !== true) throw new Error("The document service did not confirm successful generation.");

    const outputs = [
      { type: "TM-1" as const, url: result.tm1Url, name: result.tm1Name || GENERATED_DOCUMENT_LABELS["TM-1"] },
      { type: "TM-48" as const, url: result.tm48Url, name: result.tm48Name || GENERATED_DOCUMENT_LABELS["TM-48"] },
    ].map((output) => {
      const fileId = extractGoogleDriveFileId(output.url);
      if (!fileId || !output.url) throw new Error("The document service returned an unverified document link.");
      return {
        request_id: body.requestId,
        trademark_id: record.id,
        document_type: output.type,
        document_name: output.name,
        drive_file_id: fileId,
        drive_url: output.url,
        created_by: authData.user.id,
      };
    });
    const { error: documentError } = await supabase.from("workflow_generated_documents").insert(outputs);
    if (documentError) throw new Error("Documents were generated but their links could not be recorded.");
    const { error: completedError } = await supabase.from("workflow_document_events").insert({
      request_id: body.requestId,
      trademark_id: record.id,
      event_type: "completed",
      summary: "TM-1 and TM-48 document links recorded.",
      actor_id: authData.user.id,
    });
    if (completedError) throw new Error("Documents were generated, but completion could not be recorded.");
    return respond(res, 200, { documents: outputs.map(({ document_type, document_name, drive_url }) => ({
      documentType: document_type,
      documentName: document_name,
      url: drive_url,
    })) });
  } catch (error) {
    const { error: auditError } = await supabase.from("workflow_document_events").insert({
      request_id: body.requestId,
      trademark_id: record.id,
      event_type: "failed",
      summary: "Document generation did not complete successfully.",
      actor_id: authData.user.id,
    });
    if (auditError) console.error("Workflow document failure could not be recorded.");
    const message = error instanceof Error && error.name === "AbortError"
      ? "The document service timed out. Check the audit and Drive folder before attempting another generation."
      : errorText(error);
    return respond(res, 502, { error: message });
  }
}

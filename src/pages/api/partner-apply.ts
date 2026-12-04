import type { APIRoute } from "astro";
import { siteConfig } from "@/content/site";
import {
  sanitizeField,
  validatePartnerApplication,
  type PartnerApplication,
  type PartnerApplicationInput
} from "@/lib/partners/schema";
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  getIdempotentRef,
  isAllowedOrigin,
  jsonResponse,
  persistLeadRecord,
  saveIdempotentRef
} from "@/lib/server/lead-utils";

export const prerender = false;

const RESEND_API_URL = "https://api.resend.com/emails";

const MODALITY_LABELS: Record<PartnerApplication["modality"], string> = {
  agency: "Agency Partner (Marca blanca / Ingeniería)",
  technology: "Technology Partner (Integraciones / APIs / Software)",
  solution: "Solution Partner (Comercialización / Implementación)",
  referral: "Referral Partner (Oportunidades comerciales)"
};

const json = jsonResponse;
const checkPartnerRateLimit = (ip: string) => checkRateLimit("partner", ip, 5);
const getIdempotentPartnerRef = (key: string) => getIdempotentRef("partner", key);
const saveIdempotentPartnerRef = (key: string, referenceId: string) =>
  saveIdempotentRef("partner", key, referenceId);

async function persistPartnerApplicationRecord(
  referenceId: string,
  application: PartnerApplication,
  originHeader: string
): Promise<boolean> {
  return persistLeadRecord("partner:app", referenceId, {
    origin: originHeader || "direct",
    ...application
  });
}

export const POST: APIRoute = async ({ request }) => {
  try {
    if (!isAllowedOrigin(request)) {
      return json({ ok: false, code: "forbidden_origin", message: "Origen no autorizado." }, 403);
    }

    const ip = getClientIp(request);

    if (await checkPartnerRateLimit(ip)) {
      return json(
        {
          ok: false,
          code: "rate_limited",
          message: "Recibimos demasiados intentos seguidos. Espera un minuto e inténtalo nuevamente."
        },
        429
      );
    }

    const body = (await request.json().catch(() => null)) as PartnerApplicationInput | null;
    if (!body || typeof body !== "object") {
      return json({ ok: false, code: "invalid_payload", message: "Datos inválidos." }, 400);
    }

    const validation = validatePartnerApplication(body);
    if (!validation.ok || !validation.data) {
      return json(
        {
          ok: false,
          code: validation.errorCode || "invalid_payload",
          message: validation.errorMessage || "Revisa los campos requeridos."
        },
        400
      );
    }

    const idempotencyKey = sanitizeField(body.idempotencyKey, 80);
    if (idempotencyKey) {
      const existingRef = await getIdempotentPartnerRef(idempotencyKey);
      if (existingRef) {
        return json({
          ok: true,
          deduplicated: true,
          recordType: "partner_application",
          referenceId: existingRef,
          deliveryStatus: "accepted",
          message: `Esta solicitud de partnership ya fue recibida anteriormente (referencia ${existingRef}).`
        });
      }
    }

    const app = validation.data;
    const originHeader = sanitizeField(request.headers.get("origin"), 180);
    const resendApiKey = String(
      import.meta.env.RESEND_API_KEY || process.env.RESEND_API_KEY || ""
    ).trim();
    const toEmail = String(
      import.meta.env.CONTACT_TO_EMAIL || process.env.CONTACT_TO_EMAIL || siteConfig.contactEmail
    ).trim();
    const fromEmail = String(
      import.meta.env.CONTACT_FROM_EMAIL || process.env.CONTACT_FROM_EMAIL || "onboarding@resend.dev"
    ).trim();

    if (!resendApiKey) {
      return json(
        {
          ok: false,
          code: "missing_mail_config",
          message:
            "El canal automático de solicitudes no está configurado en este entorno. Tus respuestas siguen guardadas en pantalla; puedes reintentar más tarde o escribirnos a hello@enix.studio."
        },
        503
      );
    }

    const referenceId = `PARTNER-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const modalityLabel = MODALITY_LABELS[app.modality];

    const internalHtml = `
      <div style="font-family:Inter,Arial,sans-serif;background:#FAF8F6;padding:24px;color:#141212;">
        <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(20,18,18,0.12);border-radius:16px;padding:28px;">
          <p style="font-size:12px;color:#B92F0E;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin:0 0 8px;">
            PARTNER APPLICATION · ${escapeHtml(referenceId)}
          </p>
          <h1 style="font-size:22px;margin:0 0 16px;">Nueva solicitud de partnership — ${escapeHtml(app.company)}</h1>
          <p style="margin:6px 0;"><strong>Modalidad:</strong> ${escapeHtml(modalityLabel)}</p>
          <p style="margin:6px 0;"><strong>Contacto:</strong> ${escapeHtml(app.contactName)}</p>
          <p style="margin:6px 0;"><strong>Empresa:</strong> ${escapeHtml(app.company)}</p>
          <p style="margin:6px 0;"><strong>Correo profesional:</strong> ${escapeHtml(app.email)}</p>
          ${app.phone ? `<p style="margin:6px 0;"><strong>Teléfono:</strong> ${escapeHtml(app.phone)}</p>` : ""}
          ${app.website ? `<p style="margin:6px 0;"><strong>Sitio web:</strong> ${escapeHtml(app.website)}</p>` : ""}
          <p style="margin:6px 0;"><strong>País:</strong> ${escapeHtml(app.country)}</p>
          <p style="margin:6px 0;"><strong>Especialización:</strong> ${escapeHtml(app.specialization)}</p>
          <p style="margin:6px 0;"><strong>Capacidades de interés:</strong> ${escapeHtml(app.capabilities.join(", "))}</p>
          <p style="margin:6px 0;"><strong>Tipo de colaboración buscada:</strong> ${escapeHtml(app.collaborationType)}</p>
          ${app.currentOpportunities ? `<p style="margin:12px 0 4px;"><strong>Oportunidades actuales:</strong></p><p style="margin:0;white-space:pre-wrap;">${escapeHtml(app.currentOpportunities)}</p>` : ""}
          ${app.additionalNotes ? `<p style="margin:12px 0 4px;"><strong>Comentarios adicionales:</strong></p><p style="margin:0;white-space:pre-wrap;">${escapeHtml(app.additionalNotes)}</p>` : ""}
          <hr style="border:none;border-top:1px solid #ece7e1;margin:20px 0;" />
          <p style="font-size:12px;color:#666;margin:0;">
            Tipo de registro: <code>partner_application</code> · Origen: ${escapeHtml(app.sourcePage)} (${escapeHtml(app.lang.toUpperCase())}) · Consentimiento verificado: Sí
          </p>
        </div>
      </div>
    `;

    const mailRes = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: app.email,
        subject: `[ENIX Partner · ${app.modality.toUpperCase()}] ${app.company} (${referenceId})`,
        html: internalHtml
      })
    });

    if (!mailRes.ok) {
      return json(
        {
          ok: false,
          code: "mail_provider_error",
          message:
            "No pudimos confirmar la entrega de tu solicitud en este momento. Tus datos siguen intactos para reintentar."
        },
        502
      );
    }

    const persistedInStore = await persistPartnerApplicationRecord(referenceId, app, originHeader);
    if (idempotencyKey) {
      await saveIdempotentPartnerRef(idempotencyKey, referenceId);
    }

    return json({
      ok: true,
      recordType: "partner_application",
      referenceId,
      persistedInStore,
      deliveryStatus: "accepted_by_mail_provider",
      message:
        app.lang === "en"
          ? `Partnership application received (${referenceId}). Our team will review it and follow up directly.`
          : `Recibimos tu solicitud de colaboración (${referenceId}). Nuestro equipo la revisará y te responderá directamente.`
    });
  } catch {
    return json(
      {
        ok: false,
        code: "internal_error",
        message: "Ocurrió un error inesperado al procesar tu solicitud. Inténtalo nuevamente."
      },
      500
    );
  }
};

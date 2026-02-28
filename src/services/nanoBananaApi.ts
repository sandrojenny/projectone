/**
 * Replicate API – Nano Banana 2 Bildgenerierung
 * https://replicate.com/google/nano-banana-2
 *
 * API-Token in .env: VITE_REPLICATE_API_TOKEN
 */

/** In Dev: Proxy (umgeht CORS). In Prod: Direkt (Backend-Proxy nötig bei CORS). */
const REPLICATE_API =
    import.meta.env.DEV ? '/api/replicate/predictions' : 'https://api.replicate.com/v1/predictions';
const MODEL = 'google/nano-banana-2';

export interface GenerateImageOptions {
    prompt: string;
    /** Immer 2:3 für Card-Ansicht */
    aspectRatio?: '1:1' | '2:3' | '3:2' | '16:9' | '9:16';
    /** Immer 1K für Card */
    resolution?: '1K' | '2K';
    /** Immer png für Card */
    outputFormat?: 'jpg' | 'webp' | 'png';
}

export interface ReplicatePrediction {
    id: string;
    status: 'starting' | 'processing' | 'succeeded' | 'failed' | 'canceled';
    output?: string | string[];
    error?: string;
    logs?: string;
}

/** Fehlertyp mit zusätzlichen Debug-Infos für Ursachenanalyse */
export interface NanoBananaErrorDetails {
    message: string;
    status?: number;
    predictionId?: string;
    replicateError?: string;
    replicateLogs?: string;
    rawResponse?: string;
}

/** Fehler mit Debug-Details – prüfe err.details für Ursachenanalyse */
export class NanoBananaError extends Error {
    readonly details: NanoBananaErrorDetails;

    constructor(details: NanoBananaErrorDetails) {
        super(details.message);
        this.name = 'NanoBananaError';
        this.details = details;
    }
}

/** Bekannte Replicate-Fehlercodes mit Hinweisen */
const ERROR_CODE_HINTS: Record<string, string> = {
    E1000: 'Unbekannter Fehler – Internet prüfen, erneut versuchen.',
    E1001: 'Modell-Speicher voll – kürzeren Prompt verwenden.',
    E4875: 'Webhook-Konfiguration fehlt.',
    E6716: 'Timeout beim Start – später erneut versuchen.',
    E8367: 'Generierung wurde abgebrochen.',
    E8765: 'Modell-Health-Check fehlgeschlagen – Modell temporär nicht verfügbar.',
    E9243: 'Startfehler – Eingabeparameter prüfen.',
    E9825: 'Datei-Upload fehlgeschlagen.',
};

function getApiToken(): string | null {
    return import.meta.env.VITE_REPLICATE_API_TOKEN ?? null;
}

export function isNanoBananaAvailable(): boolean {
    return !!getApiToken();
}

export function buildSpeciesPrompt(params: {
    name: string;
    description: string;
    traits: string[];
    origin?: string;
    head?: string;
    torso?: string;
    legs?: string;
    arms?: string;
}): string {
    const parts: string[] = [];
    parts.push(`Fantasy character "${params.name}"`);
    if (params.description) parts.push(params.description);
    if (params.traits.length) parts.push(`Traits: ${params.traits.join(', ')}`);
    if (params.origin) parts.push(`Origin: ${params.origin}`);
    if (params.head) parts.push(`Head: ${params.head}`);
    if (params.torso) parts.push(`Torso: ${params.torso}`);
    if (params.legs) parts.push(`Legs: ${params.legs}`);
    if (params.arms) parts.push(`Arms: ${params.arms}`);
    parts.push(
        'Style: character illustration only, no card frame, no borders, no text, no decorative elements, no empty slots. Just the character figure on a clean suitable background. Front view, full body or portrait, fantasy art style.'
    );
    return parts.join('. ');
}

/** Prompt für Character-Karte: Species-Basis + individuelle Abweichungen (Geschlecht, Eigenschaften, Körperdetails) */
export function buildCharacterPrompt(params: {
    name: string;
    description?: string;
    gender?: string;
    traits: string[];
    origin?: string;
    head?: string;
    torso?: string;
    legs?: string;
    arms?: string;
}): string {
    const parts: string[] = [];
    parts.push(`Fantasy character "${params.name}"`);
    if (params.gender && params.gender !== 'unknown') {
        const genderMap: Record<string, string> = {
            male: 'male',
            female: 'female',
            other: 'androgynous or non-binary',
        };
        parts.push(`Gender: ${genderMap[params.gender] ?? params.gender}`);
    }
    if (params.description) parts.push(params.description);
    if (params.traits.length) parts.push(`Traits: ${params.traits.join(', ')}`);
    if (params.origin) parts.push(`Origin: ${params.origin}`);
    if (params.head) parts.push(`Head: ${params.head}`);
    if (params.torso) parts.push(`Torso: ${params.torso}`);
    if (params.legs) parts.push(`Legs: ${params.legs}`);
    if (params.arms) parts.push(`Arms: ${params.arms}`);
    parts.push(
        'Style: character illustration only, no card frame, no borders, no text, no decorative elements, no empty slots. Just the character figure on a clean suitable background. Front view, full body or portrait, fantasy art style.'
    );
    return parts.join('. ');
}

function parseReplicateError(text: string): { message: string; code?: string } {
    try {
        const json = JSON.parse(text) as { detail?: string; error?: string; message?: string };
        const msg = json.detail ?? json.error ?? json.message ?? text;
        const codeMatch = msg.match(/\bE\d{4}\b/);
        const hint = codeMatch ? ERROR_CODE_HINTS[codeMatch[0]] : undefined;
        return {
            message: hint ? `${msg} (Hinweis: ${hint})` : msg,
            code: codeMatch?.[0],
        };
    } catch {
        return { message: text };
    }
}

export async function generateImage(options: GenerateImageOptions): Promise<string | null> {
    const token = getApiToken();
    if (!token) {
        throw new NanoBananaError({
            message:
                'Replicate API-Token nicht konfiguriert. Bitte VITE_REPLICATE_API_TOKEN in .env setzen und Dev-Server neu starten.',
        });
    }

    let response: Response;
    try {
        response = await fetch(REPLICATE_API, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Token ${token}`,
                Prefer: 'wait=60',
            },
            body: JSON.stringify({
                version: MODEL,
                input: {
                    prompt: options.prompt,
                    aspect_ratio: options.aspectRatio ?? '2:3',
                    resolution: options.resolution ?? '1K',
                    output_format: options.outputFormat ?? 'png',
                },
            }),
        });
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new NanoBananaError({
            message: `Netzwerkfehler: ${msg}. (Internetverbindung prüfen, CORS oder Firewall?)`,
            rawResponse: err instanceof Error ? err.stack : undefined,
        });
    }

    const errText = await response.text();
    if (!response.ok) {
        const { message } = parseReplicateError(errText);
        throw new NanoBananaError({
            message: `Replicate API HTTP ${response.status}: ${message}`,
            status: response.status,
            rawResponse: errText.slice(0, 500),
        });
    }

    let prediction: ReplicatePrediction;
    try {
        prediction = JSON.parse(errText) as ReplicatePrediction;
    } catch {
        throw new NanoBananaError({
            message: 'Ungültige API-Antwort – kein JSON.',
            rawResponse: errText.slice(0, 500),
        });
    }

    if (prediction.status === 'succeeded') {
        const output = prediction.output;
        if (typeof output === 'string') return output;
        if (Array.isArray(output) && output[0]) return output[0];
    }

    if (prediction.status === 'failed') {
        const errMsg = prediction.error ?? 'Unbekannter Modellfehler';
        const { message } = parseReplicateError(errMsg);
        throw new NanoBananaError({
            message: `Generierung fehlgeschlagen: ${message}`,
            predictionId: prediction.id,
            replicateError: prediction.error ?? undefined,
            replicateLogs: prediction.logs ?? undefined,
        });
    }

    if (prediction.status === 'starting' || prediction.status === 'processing') {
        const url = await pollForResult(prediction.id, token);
        return url;
    }

    throw new NanoBananaError({
        message: `Keine Bild-URL erhalten. Status: ${prediction.status}`,
        predictionId: prediction.id,
    });
}

async function pollForResult(predictionId: string, token: string): Promise<string> {
    const maxAttempts = 60;
    const intervalMs = 2000;

    for (let i = 0; i < maxAttempts; i++) {
        await new Promise((r) => setTimeout(r, intervalMs));

        let res: Response;
        try {
            res = await fetch(`${REPLICATE_API}/${predictionId}`, {
                headers: { Authorization: `Token ${token}` },
            });
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            throw new NanoBananaError({
                message: `Polling-Fehler (Versuch ${i + 1}/${maxAttempts}): ${msg}`,
                predictionId,
            });
        }

        const body = await res.text();
        let prediction: ReplicatePrediction;
        try {
            prediction = JSON.parse(body) as ReplicatePrediction;
        } catch {
            throw new NanoBananaError({
                message: `Ungültige Polling-Antwort (HTTP ${res.status})`,
                status: res.status,
                predictionId,
                rawResponse: body.slice(0, 500),
            });
        }

        if (prediction.status === 'succeeded') {
            const output = prediction.output;
            if (typeof output === 'string') return output;
            if (Array.isArray(output) && output[0]) return output[0];
            throw new NanoBananaError({
                message: 'Modell lieferte keine Bild-URL.',
                predictionId,
                replicateLogs: prediction.logs ?? undefined,
            });
        }

        if (prediction.status === 'failed') {
            const errMsg = prediction.error ?? 'Unbekannter Modellfehler';
            const { message } = parseReplicateError(errMsg);
            throw new NanoBananaError({
                message: `Generierung fehlgeschlagen: ${message}`,
                predictionId,
                replicateError: prediction.error ?? undefined,
                replicateLogs: prediction.logs ?? undefined,
            });
        }

        if (prediction.status === 'canceled') {
            throw new NanoBananaError({
                message: 'Generierung wurde abgebrochen.',
                predictionId,
            });
        }
    }

    throw new NanoBananaError({
        message: `Zeitüberschreitung nach ${(maxAttempts * intervalMs) / 1000}s – Modell antwortet nicht.`,
        predictionId,
    });
}

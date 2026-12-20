import { getApiBaseUrl } from '@/shared/api/client';
import * as triageService from '@/shared/api/services/triage';

// The danger decision of the screening (BN-01/BN-02) is made on the device and works offline (BN-04). The calls below
// only record that decision and the emergency call on the backend. Every one is fire-and-forget: errors are swallowed,
// nothing here throws, blocks navigation or shows a message. Without a backend URL (mock mode) they do nothing.

// UUID of the screening session the backend returned (not the numeric screening_id).
let sessionId: string | null = null;
// The submit in flight, so a call pressed or a login finished meanwhile can wait for the session id. Never rejects.
let pending: Promise<void> | null = null;
let startedAt: string | null = null;
// Number the backend recommends (default_emergency_phone). The backend refuses to record a pressed call button without a
// phone number, and the app has no hotline number of its own yet, so this is the fallback.
let recommendedPhone: string | null = null;

/** Remembers when the screening screen opened; call it once on mount. */
export function markScreeningStarted(): void {
  startedAt = new Date().toISOString();
}

/** Sends the screening answers. Resolves when done, whatever the result. */
export function submitScreening(selectedIds: readonly string[]): Promise<void> {
  if (!getApiBaseUrl()) {
    return Promise.resolve();
  }
  const started = startedAt ?? new Date().toISOString();
  pending = (async () => {
    sessionId = null;
    recommendedPhone = null;
    try {
      let questionnaireVersion: string | undefined;
      try {
        const config = await triageService.getRedAlertConfig();
        questionnaireVersion = config.questionnaire_version;
      } catch {
        // The version is optional; send the answers without it.
      }
      const flags = {
        has_breathing_difficulty: selectedIds.includes('breathing'),
        has_dizziness_or_chest_tightness: selectedIds.includes('faint'),
        has_lip_tongue_or_throat_swelling: selectedIds.includes('swelling'),
        has_abdominal_pain_or_persistent_vomiting: selectedIds.includes('abdomen'),
      };
      const data = await triageService.submitRedAlert(
        {
          body: {
            ...(questionnaireVersion ? { questionnaire_version: questionnaireVersion } : {}),
            ...flags,
            // The design requires both fields, and null where they must stay empty: without any sign there is no call to
            // confirm, and the number is only recorded once the call button is pressed (`recordEmergencyCall`).
            confirmed_emergency_call: Object.values(flags).some(Boolean) ? false : null,
            emergency_phone_number: null,
            started_at: started,
            completed_at: new Date().toISOString(),
          },
        },
        { silentExpiry: true },
      );
      if (typeof data?.application_session_id === 'string' && data.application_session_id) {
        sessionId = data.application_session_id;
      }
      recommendedPhone = data?.recommended_emergency_phone || null;
    } catch {
      // Recording is best effort.
    }
  })();
  return pending;
}

/** Records that the patient pressed the emergency call button. */
export async function recordEmergencyCall(phoneNumber?: string): Promise<void> {
  if (!getApiBaseUrl()) {
    return;
  }
  try {
    if (pending) {
      await pending;
    }
    const phone = phoneNumber || recommendedPhone;
    // The backend needs a phone number when the button was pressed; without one the call cannot be recorded.
    if (!sessionId || !phone) {
      return;
    }
    await triageService.updateEmergencyCall(
      {
        params: { session_id: sessionId },
        body: {
          confirmed_emergency_call: true,
          emergency_call_button_pressed: true,
          emergency_call_pressed_at: new Date().toISOString(),
          emergency_phone_number: phone,
        },
      },
      { silentExpiry: true },
    );
  } catch {
    // Recording is best effort.
  }
}

/** Links the screening done before sign-in to the patient who just signed in. The token is passed in because the session is not saved yet. */
export async function attachScreeningToPatient(token: string): Promise<void> {
  if (!getApiBaseUrl()) {
    return;
  }
  try {
    if (pending) {
      await pending;
    }
    if (!sessionId) {
      return;
    }
    await triageService.attachPatient(
      { params: { session_id: sessionId } },
      { anonymous: true, silentExpiry: true, headers: { Authorization: `Bearer ${token}` } },
    );
  } catch {
    // Recording is best effort.
  } finally {
    sessionId = null;
  }
}

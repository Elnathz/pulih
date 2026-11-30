export interface paths {
    "/api/v1/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["HealthController_getHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/bootstrap": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["UsersController_bootstrap"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["UsersController_getMe"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["UsersController_updateMe"];
        trace?: never;
    };
    "/api/v1/me/consents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ConsentController_list"];
        put?: never;
        post: operations["ConsentController_record"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        BootstrapProfileDto: {
            username: string;
            /** @example Asia/Jakarta */
            timezone: string;
            /** @enum {boolean} */
            adultConsent: true;
        };
        ProfileResponseDto: {
            /** Format: uuid */
            id: string;
            username: string;
            timezone: string;
            locale: string;
            /** @enum {string} */
            status: "ACTIVE" | "SUSPENDED" | "DELETION_PENDING";
            adultConfirmed: boolean;
            roles: string[];
        };
        ProfileEnvelopeDto: {
            data: components["schemas"]["ProfileResponseDto"];
        };
        UpdateProfileDto: {
            username?: string;
            /** @example Asia/Jakarta */
            timezone?: string;
        };
        ConsentResponseDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            purpose: "terms" | "privacy" | "screening" | "intervention" | "partner_summary" | "notifications";
            version: string;
            /** Format: date-time */
            grantedAt: string;
            /** Format: date-time */
            revokedAt: string | null;
        };
        ConsentListEnvelopeDto: {
            data: components["schemas"]["ConsentResponseDto"][];
        };
        RecordConsentDto: {
            /** @enum {string} */
            purpose: "terms" | "privacy" | "screening" | "intervention" | "partner_summary" | "notifications";
            version: string;
            granted: boolean;
            /**
             * Format: uuid
             * @description Unique ID for the consent record; reuse it on retries.
             */
            consentId: string;
        };
        ConsentEnvelopeDto: {
            data: components["schemas"]["ConsentResponseDto"];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    HealthController_getHealth: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Liveness only, never touches the database. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    UsersController_bootstrap: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BootstrapProfileDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileEnvelopeDto"];
                };
            };
        };
    };
    UsersController_getMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileEnvelopeDto"];
                };
            };
        };
    };
    UsersController_updateMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateProfileDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileEnvelopeDto"];
                };
            };
        };
    };
    ConsentController_list: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConsentListEnvelopeDto"];
                };
            };
        };
    };
    ConsentController_record: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RecordConsentDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConsentEnvelopeDto"];
                };
            };
        };
    };
}

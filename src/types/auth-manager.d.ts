// RFC6749 defines the following fields:
// - access_token : REQUIRED
// - refresh_token: OPTIONNAL
// - token_type : REQUIRED
// - expires_in: RECOMENDED
// - scope: OPTIONNAL. REQUIRED if different from client's request
// - state: REQUIRED
export interface AuthDetails {
    /** The access token */
    access_token: string;

    /** The refresh token */
    refresh_token?: string;

    /** The type of access token */
    token_type: string;

    /** OAuth scopes of the access token */
    scope?: string[];

    /** Timestamp of when the token has been created */
    created_at?: number;

    /** How many seconds before the token expires */
    expires_in?: number;

    /** Timestamp of when access token expires */
    expires_at?: number;

    /** Extra fields to be compatible with Type ClientOAuth2.Data */
    [key: string]: unknown;
}
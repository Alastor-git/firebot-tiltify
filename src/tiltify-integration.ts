import firebot, {
    IntegrationEvents,
    IntegrationController,
    IntegrationData,
    IntegrationDefinition
} from "@crowbartools/firebot-types";

import { TypedEmitter } from "tiny-typed-emitter";

import * as path from "path";

import { TiltifyMilestone } from "@/types/milestone";

import { tiltifyPollService } from "@/services";
import { TiltifyDatabase } from "@shared/database";
import { logger } from "@/tiltify-logger";

import { TiltifyAuthManager } from "@/auth-manager";
import { TILTIFY_INTEGRATION_ID } from "@/constants";
import { TiltifyDonationMatchCollection } from "@/types/donation-match";
import { TiltifyPollingOptions } from "@services/pollService/tiltify-poll-service";
import { TiltifyIntegrationError } from "@shared/errors";
import { AuthDetails } from "@/types/auth-manager";

/**
 * Description placeholder
 *
 * @export
 * @typedef {TiltifySettings}
 */
export type TiltifySettings = {
    integrationSettings: {
        pollInterval: number;
        donationMatchesPollingMultiplier: number;
        milestonesPollingMultiplier: number;
        verboseMode: boolean;
    };
    campaignSettings: {
        campaignId: string;
    };
};

/**
 * Description placeholder
 *
 * @export
 * @typedef {TiltifyIntegrationEvents}
 */
export type TiltifyIntegrationEvents = IntegrationEvents & {
    "token-refreshed": (data: {integrationId: string, updatedToken: AuthDetails}) => void;
};

type LinkData = Parameters<Required<IntegrationController<TiltifySettings>>["link"]>[0];

/**
 * Description placeholder
 *
 * @export
 * @class TiltifyIntegration
 * @typedef {TiltifyIntegration}
 * @extends {TypedEmitter<TiltifyIntegrationEvents>}
 * @implements {IntegrationController<TiltifySettings>}
 */
export class TiltifyIntegration
    extends TypedEmitter<TiltifyIntegrationEvents>
    implements IntegrationController<TiltifySettings> {
    /**
     * Description placeholder
     *
     * @private
     * @static
     * @type {TiltifyIntegration}
     */
    private static _instance: TiltifyIntegration; // eslint-disable-line no-use-before-define

    /**
     * Stored the path to the integration database file
     *
     * @private
     * @readonly
     * @type {string}
     */
    private readonly dbPath!: string;

    /**
     * Is the integration currently initialized ? 
     *
     * @public
     * @type {boolean}
     */
    public initialized: boolean = false;

    /**
     * Is the integration currently linked to Tiltify ? 
     *
     * @public
     * @type {boolean}
     */
    public linked: boolean = false;

    /**
     * Is the integration currently connected to Tiltify ? 
     *
     * @public
     * @type {boolean}
     */
    public connected: boolean = false;

    /**
     * Stores the user defined settings for the integration
     *
     * @public
     * @type {TiltifySettings}
     */
    public tiltifySettings: TiltifySettings | undefined;

    /**
     * Stores the database
     *
     * @private
     * @type {TiltifyDatabase}
     */
    private db!: TiltifyDatabase;

    /**
     * Awaitable indicator to know when the database is loaded
     *
     * @public
     * @type {Promise<boolean>}
     */
    public dbLoaded: Promise<boolean> = Promise.resolve(false);

    /**
     * Stores the ID of the integration
     *
     * @public
     * @type {string}
     */
    public integrationId!: string;

    /**
     * Creates an instance of TiltifyIntegration.
     *
     * @constructor
     * @private
     * @param {string} integrationId
     */
    private constructor(integrationId: string) {
        super();
        if (TiltifyIntegration._instance) {
            return TiltifyIntegration._instance;
        }
        this.integrationId = integrationId;
        this.dbPath = path.join(firebot.storage.path, "tiltify.db");
    }

    /**
     * Returns a singleton object for the integration or creates it if need be. 
     *
     * @public
     * @static
     * @param {?string} [integrationId]
     * @returns {TiltifyIntegration}
     * @throws {Error} if missing Id upon first instantiation
     */
    public static instance(integrationId?: string): TiltifyIntegration {
        if (!(TiltifyIntegration._instance || integrationId)) {
            throw Error("Integration Id required upon first instantiation");
        } else if (integrationId) {
            TiltifyIntegration._instance = new TiltifyIntegration(
                integrationId
            );
        }
        return TiltifyIntegration._instance;
    }

    /**
     * Called by Firebot when the integration is loaded. 
     *
     * @public
     * @param {boolean} linked
     * @param {IntegrationData<TiltifySettings>} integrationData
     */
    public init(linked: boolean, integrationData: IntegrationData<TiltifySettings>): void {
        logger.info(`Initializing integration...`);

        this.linked = linked;
        this.tiltifySettings = integrationData.userSettings;

        // Connect to the database
        try {
            this.db = new TiltifyDatabase(this.dbPath);
            this.dbLoaded = this.db.loaded;
        } catch (error) {
            let message: string = '';
            if (error instanceof TiltifyIntegrationError || error instanceof Error) {
                message = error.message;
            } else {
                message = JSON.stringify(error);
            }
            logger.error(message);
            this.stop();
            return;
        }

        // If a token is provided, store it if newer than what we have. 
        if ('oauth' in integrationData && integrationData.oauth !== undefined) {
            this.saveIntegrationAuthIfUpdated(TiltifyAuthManager.getAuthDetails(integrationData.oauth));
        }

        this.on("token-refreshed", ({ integrationId }) => {
            if (integrationId === this.integrationId) {
                logger.debug("Token refreshed");
            }
        });

        this.initialized = true;
        logger.info("Integration initialized");
    }


    /**
     * Called by Firebot when the integration link is established with linking data. 
     *
     * @public
     * @param {LinkData} linkData
     */
    public link(linkData: LinkData): void {
        if (!this.initialized) {
            logger.warn(`Integration has stopped due to a critical error and couldn't be linked. `);
            firebot.frontendCommunicator.send('unlinkIntegration', TILTIFY_INTEGRATION_ID);
            return;
        }

        // Link is when we have received the token for the first time.
        // Once Linked, we're allowed to connect
        if (linkData && "auth" in linkData && linkData.auth !== undefined) {
            this.linked = true;
            // Saving the new token provided while linking no matter what
            this.saveIntegrationAuth(TiltifyAuthManager.getAuthDetails(linkData.auth as RawTiltifyToken))

            logger.info("Integration linked.");
        } else {
            logger.warn(`Link data missing or incorrect. `);
            firebot.frontendCommunicator.send('unlinkIntegration', TILTIFY_INTEGRATION_ID);
        }
    }

    /**
     * Called by Firebot when user wants to unlink the integration. 
     *
     * @public
     */
    public unlink(): void {
        this.disconnect();
        this.linked = false;
        // Delete the token data from the database
        this.deleteIntegrationAuth();
        logger.info("Integration unlinked.");
    }

    /**
     * Called by Firebot when the user wants to connect the integration. 
     *
     * @public
     * @async
     * @param {IntegrationData<TiltifySettings>} integrationData
     * @returns {Promise<void>}
     */
    public async connect(integrationData: IntegrationData<TiltifySettings>): Promise<void> {
        if (!this.initialized) {
            logger.warn(`Integration has stopped due to a critical error and couldn't be connected. `);
            this.disconnect();
            return;
        }

        // Wait for the database to be loaded if required
        if(!(await this.dbLoaded)) {
            logger.warn(`Integration database failed to load. `);
            this.disconnect();
            return;
        }

        // Save the token provided by Firebot if we don't already have a better one
        if ('oauth' in integrationData && integrationData.oauth !== undefined) {
            const token = this.saveIntegrationAuthIfUpdated(TiltifyAuthManager.getAuthDetails(integrationData.oauth));
            if (token === null) {
                logger.warn(`No token data. `);
                this.disconnect();
                return;
            }
        }

        // disconnect if we don't have a good auth token
        if (!await TiltifyAuthManager.isTokenValid()) {
            this.disconnect();
            return;
        }

        // Disconnect if the settings for the integration aren't valid.
        if (
            integrationData.userSettings == null ||
            integrationData.userSettings.campaignSettings == null
        ) {
            logger.debug("Integration settings invalid. ");
            this.disconnect();
            return;
        }
        this.tiltifySettings = integrationData.userSettings;

        // Checking the campaign Id is present.
        const campaignId: string = this.tiltifySettings.campaignSettings
            .campaignId as string;
        if (campaignId == null || campaignId === "") {
            logger.debug("No campaign Id. ");
            this.disconnect();
            return;
        }

        const integrationSettings = this.tiltifySettings.integrationSettings;
        const pollingOptions: Partial<TiltifyPollingOptions> = {
            pollingInterval: integrationSettings.pollInterval * 1000,
            donationMatchesPollingMultiplier: integrationSettings.donationMatchesPollingMultiplier,
            milestonesPollingMultiplier: integrationSettings.milestonesPollingMultiplier,
            verboseMode: integrationSettings.verboseMode
        };

        // This is the loop that updates. We register it now, but it's gonna update asynchronously
        await tiltifyPollService().start(campaignId, pollingOptions);

        // Check if we failed starting the polling service
        if (!tiltifyPollService().isStarted(campaignId)) {
            logger.debug("Failed to start the polling. ");
            this.disconnect();
            return;
        }

        // TODO: We should now connect to the poller service events

        // We are now connected
        this.emit("connected", TILTIFY_INTEGRATION_ID);
        this.connected = true;
    }

    /**
     * Called by Firebot when we need to disconnect the Integration.
     *
     * @public
     */
    public disconnect(): void {
        // Disconnect
        this.connected = false;

        tiltifyPollService().stopAll();
        logger.info("Disconnecting Tiltify.");
        this.emit("disconnected", TILTIFY_INTEGRATION_ID);
    }

    /**
     * Called by Firebot when the user settings have been updated. 
     *
     * @public
     * @param {IntegrationData<TiltifySettings>} integrationData
     */
    public onUserSettingsUpdate(integrationData: IntegrationData<TiltifySettings>): void {
        const wasConnected: boolean = this.connected;
        // If we're connected, disconnect
        if (this.connected) {
            this.disconnect();
        }
        // Store the new settings
        this.tiltifySettings = integrationData.userSettings;

        // Save the token provided by Firebot if we don't already have a better one
        if ('oauth' in integrationData && integrationData.oauth !== undefined) {
            const token = this.saveIntegrationAuthIfUpdated(TiltifyAuthManager.getAuthDetails(integrationData.oauth));
            if (token === null) {
                logger.warn(`No token data. `);
                return;
            }
        }

        // Reconnect if we were connected
        if (wasConnected) {
            this.connect(integrationData);
        }
    }

    /**
     * Called when the integration needs to be unloaded. 
     *
     * @public
     */
    public stop(): void {
        this.connected = false;
        logger.info('Stopping integration services.');

        tiltifyPollService().stopAll();

        // Disconnect
        logger.debug("Disconnecting Tiltify.");

        logger.info('Integration services stopped.');
        this.linked = false;
        this.initialized = false;
        logger.info('Integration uninitialized.');
    }

    /**
     * Loads the tiltify authentication token from the database
     *
     * @public
     * @async
     * @return {Promise<AuthDetails | null>} Updated Token or null if no token was saved
     */
    public async loadIntegrationAuth(): Promise<AuthDetails | null> {
        let savedToken: AuthDetails | null | undefined;
        try {
            savedToken = (await this.db.get(
                `/token`
            )) as AuthDetails;
        } catch {
            savedToken = null;
            logger.debug(
                `No tiltify token saved. `
            );
        }
        return savedToken;
    }

    /**
     * Saves the tiltify authentication token to the database
     *
     * @public
     * @param {AuthDetails} updatedToken
     * @returns {AuthDetails | null} Returns the saved token if it was saved. Null if an error occured. 
     */
    public saveIntegrationAuth(updatedToken: AuthDetails): AuthDetails | null {
        try {
            this.db.set(`/token`, updatedToken);
            return updatedToken;
        } catch (error) {
            if (error instanceof TiltifyIntegrationError || error instanceof Error) {
                logger.warn(error.message);
            } else {
                logger.warn(JSON.stringify(error));
            }
            this.disconnect();
            return null;
        }
    }

    /**
     * Saves the tiltify token only if it is newer than the one in memory. 
     * Used to validate the tokens provided by Firebot that might be outdated. 
     *
     * @public
     * @async
     * @param {AuthDetails} token
     * @returns {Promise<AuthDetails | null>} Returns whichever token was saved if possible. Null if an error occured. 
     */
    public async saveIntegrationAuthIfUpdated(token: AuthDetails): Promise<AuthDetails | null> {
        let savedToken: AuthDetails | null = await this.loadIntegrationAuth();
        // If no token was saved, attempt to save the one provided. 
        if (savedToken === null) {
            savedToken = this.saveIntegrationAuth(token);
            logger.debug(`Firebot provided a token when we had none.`);
            return savedToken;
        }
        // Attempt to save the new token if it was created more recently than the previous one.
        if ((savedToken?.created_at ?? 0) < (token?.created_at ?? 0)) {
            savedToken = this.saveIntegrationAuth(token);
            logger.debug(`Firebot provided a more recently created token.`);
        // Attempt to save the new token if it expires later than the existing one. 
        } else if ((savedToken?.expires_at ?? 0) < (token?.expires_at ?? 0)) {
            savedToken = this.saveIntegrationAuth(token);
            logger.debug(`Firebot provided a more durable token.`);
        }
        // Otherwise keep the existing token. 
        return savedToken;
    }

    /**
     * Deletes the tiltify authentication token from the database
     *
     * @public
     */
    public deleteIntegrationAuth(): void {
        try {
            this.db.delete(`/token`);
        } catch (error) {
            if (error instanceof TiltifyIntegrationError || error instanceof Error) {
                logger.warn(error.message);
            } else {
                logger.warn(JSON.stringify(error));
            }
            this.disconnect();
        }
    }

    /**
     * Loads the Milestones for the camaign from the database
     *
     * @public
     * @async
     * @param {string} campaignId
     * @returns {Promise<TiltifyMilestone[]>}
     */
    public async loadSavedMilestones(campaignId: string): Promise<TiltifyMilestone[]> {
        let savedMilestones: TiltifyMilestone[] | undefined;
        try {
            savedMilestones = (await this.db.get(
                `/tiltify/${campaignId}/milestones`
            )) as TiltifyMilestone[];
        } catch {
            logger.debug(
                `No milestones saved for campaign ${campaignId}. Initializing database. `
            );
            try {
                this.db.set(`/tiltify/${campaignId}/milestones`, []);
            } catch (error) {
                if (error instanceof TiltifyIntegrationError || error instanceof Error) {
                    logger.warn(error.message);
                } else {
                    logger.warn(JSON.stringify(error));
                }
                this.disconnect();
                savedMilestones = [];
            }
        }
        if (!savedMilestones) {
            savedMilestones = [];
        }
        return savedMilestones;
    }

    /**
     * Saves the Milestones of the campaign to the database
     *
     * @public
     * @param {string} campaignId
     * @param {TiltifyMilestone[]} milestones
     */
    public saveMilestones(campaignId: string, milestones: TiltifyMilestone[]): void {
        try {
            this.db.set(`/tiltify/${campaignId}/milestones`, milestones);
        } catch (error) {
            if (error instanceof TiltifyIntegrationError || error instanceof Error) {
                logger.warn(error.message);
            } else {
                logger.warn(JSON.stringify(error));
            }
            this.disconnect();
        }
    }

    /**
     * Loads the donation ids for the campaign from the database
     *
     * @public
     * @async
     * @param {string} campaignId
     * @returns {Promise<{ lastDonationDate: string; ids: string[] }>}
     */
    public async loadSavedDonations(
        campaignId: string
    ): Promise<{ lastDonationDate: string; ids: string[] }> {
        let lastDonationDate: string;
        try {
            lastDonationDate = (await this.db.get(
                `/tiltify/${campaignId}/lastDonationDate`
            )) as string;
        } catch {
            logger.debug(
                `Couldn't find the last donation date in campaign ${campaignId}. `
            );
            lastDonationDate = "";
        }

        // Loading the IDs of known donations for this campaign
        let ids: string[] | undefined;
        try {
            ids = (await this.db.get(`/tiltify/${campaignId}/ids`)) as string[];
        } catch {
            logger.debug(
                `No donations saved for campaign ${campaignId}. Initializing database. `
            );
            try {
                this.db.set(`/tiltify/${campaignId}/ids`, []);
            } catch (error) {
                if (error instanceof TiltifyIntegrationError || error instanceof Error) {
                    logger.warn(error.message);
                } else {
                    logger.warn(JSON.stringify(error));
                }
                this.disconnect();
            }
        }
        if (!ids) {
            ids = [];
        }
        return { lastDonationDate: lastDonationDate, ids: ids };
    }

    /**
     * Saves the donation ids of the campaign in the database
     *
     * @public
     * @param {string} campaignId
     * @param {{ lastDonationDate: string; ids: string[] }} param0
     * @param {string} param0.lastDonationDate
     * @param {{}} param0.ids
     */
    public saveDonations(
        campaignId: string,
        { lastDonationDate, ids }: { lastDonationDate: string; ids: string[] }
    ): void {
        try {
            this.db.set(`/tiltify/${campaignId}/ids`, ids);
            this.db.set(
                `/tiltify/${campaignId}/lastDonationDate`,
                lastDonationDate
            );
        } catch (error) {
            if (error instanceof TiltifyIntegrationError || error instanceof Error) {
                logger.warn(error.message);
            } else {
                logger.warn(JSON.stringify(error));
            }
            this.disconnect();
        }
    }

    /**
     * Loads the donation Matches for this campaign saved in the database
     *
     * @public
     * @async
     * @param {string} campaignId
     * @returns {Promise<{ lastDonationMatchUpdate: string; savedDonationMatches: TiltifyDonationMatchCollection }>}
     */
    async loadSavedDonationMatches(campaignId: string): Promise<{ lastDonationMatchUpdate: string, savedDonationMatches: TiltifyDonationMatchCollection }> {
        let lastDonationMatchUpdate: string;
        try {
            lastDonationMatchUpdate = (await this.db.get(
                `/tiltify/${campaignId}/lastDonationMatchUpdate`
            )) as string;
        } catch {
            logger.debug(
                `Couldn't find the last donation match update date in campaign ${campaignId}. `
            );
            lastDonationMatchUpdate = "";
        }

        // Loading the IDs of known donations for this campaign
        let savedDonationMatches: TiltifyDonationMatchCollection | undefined;
        try {
            savedDonationMatches = (await this.db.get(`/tiltify/${campaignId}/donationMatches`)) as TiltifyDonationMatchCollection;
        } catch {
            logger.debug(
                `No donation matches saved for campaign ${campaignId}. Initializing database. `
            );
            try {
                this.db.set(`/tiltify/${campaignId}/donationMatches`, {});
            } catch (error) {
                if (error instanceof TiltifyIntegrationError || error instanceof Error) {
                    logger.warn(error.message);
                } else {
                    logger.warn(JSON.stringify(error));
                }
                this.disconnect();
            }
        }
        if (!savedDonationMatches) {
            savedDonationMatches = {};
        }
        return { lastDonationMatchUpdate: lastDonationMatchUpdate, savedDonationMatches: savedDonationMatches };
    }

    /**
     * Saves the donation matches of the campaign in the database
     *
     * @public
     * @param {string} campaignId
     * @param {{ lastDonationMatchUpdate: string; donationMatches: TiltifyDonationMatchCollection }} param0
     * @param {string} param0.lastDonationMatchUpdate
     * @param {TiltifyDonationMatchCollection} param0.donationMatches
     */
    public saveDonationMatches(
        campaignId: string,
        { lastDonationMatchUpdate, donationMatches }: { lastDonationMatchUpdate: string; donationMatches: TiltifyDonationMatchCollection }
    ): void {
        try {
            this.db.set(`/tiltify/${campaignId}/donationMatches`, donationMatches);
            this.db.set(
                `/tiltify/${campaignId}/lastDonationMatchUpdate`,
                lastDonationMatchUpdate
            );
        } catch (error) {
            if (error instanceof TiltifyIntegrationError || error instanceof Error) {
                logger.warn(error.message);
            } else {
                logger.warn(JSON.stringify(error));
            }
            this.disconnect();
        }
    }
}



/**
 * Description placeholder
 *
 * @type {IntegrationDefinition<TiltifySettings>}
 */
export const integrationDefinition: IntegrationDefinition<TiltifySettings> = {
    id: TILTIFY_INTEGRATION_ID,
    name: "Tiltify",
    description: "Tiltify donation events",
    connectionToggle: true,
    configurable: true,
    settingCategories: {
        integrationSettings: {
            title: "Integration Settings",
            settings: {
                pollInterval: {
                    title: "Poll Interval",
                    type: "number",
                    default: 5,
                    description:
                        "How often to poll Tiltify for new donations (in seconds)."
                },
                donationMatchesPollingMultiplier: {
                    title: "Donation Matches Polling Multiplier",
                    type: "number",
                    default: 3,
                    description:
                        "Every how many cycles do we check for new donation Matches ? "
                },
                milestonesPollingMultiplier: {
                    title: "Milestones Polling Multiplier",
                    type: "number",
                    default: 10,
                    description:
                        "Every how many cycles do we check for new milestones ? "
                },
                verboseMode: {
                    title: "Verbose mode",
                    type: "boolean",
                    default: false,
                    description:
                        "Log extra data (for development purposes)"
                }
            }
        },
        campaignSettings: {
            title: "Campaign Settings",
            settings: {
                campaignId: {
                    title: "Campaign ID",
                    type: "string",
                    description:
                        "ID of the running campaign to fetch donations for.",
                    default: ""
                }
            }
        }
    },
    linkType: "auth",
    authProviderDetails: {
        id: "tiltify",
        name: "Tiltify",
        redirectUriHost: "localhost",
        client: {
            id: // hidestream
            "1f7f15a3b8fb41641964c027b8e8b8fb3e1549801566c7bf89294ded3801fa45",
            secret: // hidestream
            "548784f0846cd1894bc15c2e35227d1a9788562e8ab64da6d8ab0ab9f2f82231"
        },
        auth: {
            // @ts-ignore
            type: "code",
            tokenHost: "https://v5api.tiltify.com", // Move to authorizeHost ? tokenHost is used as default
            authorizePath: "/oauth/authorize",
            tokenPath: "/oauth/token" // To be removed when removing token flow
        },
        autoRefreshToken: false,
        scopes: "public"
    }
};

/**
 * Description placeholder
 *
 * @type {typeof TiltifyIntegration.instance}
 */
export const tiltifyIntegration: typeof TiltifyIntegration.instance =
    TiltifyIntegration.instance.bind(TiltifyIntegration);

import { TILTIFY_INTEGRATION_ID } from "@/constants";
import { tiltifyIntegration, TiltifyIntegration, TiltifySettings } from "@/tiltify-integration";
import firebot, { IntegrationData } from "@crowbartools/firebot-types";
import { isExistingFile, readFileJSON, writeFileJSON } from "./helpers/tempDb";
import { testDatabaseData, testDatabaseEmpty, testIntegrationData } from "./helpers/testData";

const logger = firebot.logger;

test("Integration constructs properly", async () => {
    const integration: TiltifyIntegration = tiltifyIntegration(TILTIFY_INTEGRATION_ID);

    expect(integration.integrationId).toBe(TILTIFY_INTEGRATION_ID);
    expect(integration.initialized).toBe(false);
    expect(integration.linked).toBe(false);
    expect(integration.connected).toBe(false);
    await expect(integration.dbLoaded).resolves.toBe(false);
});

test("Integration initializes properly - NO Database", async () => {
    const integration: TiltifyIntegration = tiltifyIntegration(TILTIFY_INTEGRATION_ID);
    const integrationData: IntegrationData<TiltifySettings> = testIntegrationData;

    integration.init(false, integrationData);
    expect(integration.initialized).toBe(true);
    expect(integration.linked).toBe(false);
    expect(integration.connected).toBe(false);
    expect(integration.tiltifySettings).toBe(integrationData.userSettings);
    await expect(integration.dbLoaded).resolves.toBe(true);
    expect(logger.info).toHaveBeenCalledWith('Tiltify: Initializing integration...');
    expect(logger.debug).toHaveBeenCalledTimes(1);
    expect(logger.info).toHaveBeenCalledWith('Tiltify: Integration initialized');
    expect(isExistingFile(firebot.storage.path,'tiltify.db')).toBe(true);
    expect(readFileJSON(firebot.storage.path,'tiltify.db')).toMatchObject(testDatabaseEmpty);
});

test("Integration initializes properly - WITH Database", async () => {
    writeFileJSON(firebot.storage.path,'tiltify.db', testDatabaseData);
    const integration: TiltifyIntegration = tiltifyIntegration(TILTIFY_INTEGRATION_ID);
    const integrationData: IntegrationData<TiltifySettings> = testIntegrationData;

    integration.init(false, integrationData);
    expect(integration.initialized).toBe(true);
    expect(integration.linked).toBe(false);
    expect(integration.connected).toBe(false);
    expect(integration.tiltifySettings).toBe(integrationData.userSettings);
    await expect(integration.dbLoaded).resolves.toBe(true);
    expect(logger.info).toHaveBeenCalledWith('Tiltify: Initializing integration...');
    expect(logger.debug).toHaveBeenCalledTimes(1);
    expect(logger.info).toHaveBeenCalledWith('Tiltify: Integration initialized');
    expect(isExistingFile(firebot.storage.path,'tiltify.db')).toBe(true);
    expect(readFileJSON(firebot.storage.path,'tiltify.db')).toMatchObject(testDatabaseData);
});

import { TILTIFY_INTEGRATION_ID } from "@/constants";
import plugin from "@/main";
import { TiltifyIntegration, TiltifySettings } from "@/tiltify-integration";
import firebot, { Integration, IntegrationDefinition } from "@crowbartools/firebot-types";

const logger = firebot.logger;

test("Validate the plugin definition", () => {
    expect(plugin).not.toBeUndefined();
    expect(plugin.manifest).not.toBeUndefined();
    expect(plugin.onLoad).not.toBeUndefined();
    expect(plugin.onUnload).not.toBeUndefined();
});

//FIXME: Check the right registers
test("registers register the right things", () => {
    expect(plugin.registers).not.toBeUndefined();
    expect(plugin.registers?.eventSources).not.toBeUndefined();
    expect(plugin.registers?.eventSources?.length).toBe(1);
    expect(plugin.registers?.variables).not.toBeUndefined();
    expect(plugin.registers?.variables?.length).toBe(42);
    expect(plugin.registers?.filters).not.toBeUndefined();
    expect(plugin.registers?.filters?.length).toBe(1);
    expect(plugin.registers?.integrations).not.toBeUndefined();
    expect(plugin.registers?.integrations?.length).toBe(1);
});

test("Validate manifest structure", () => {
    const scriptManifest = plugin.manifest;
    expect(scriptManifest).not.toBeUndefined();
    expect(scriptManifest).toHaveProperty('name', 'Tiltify Integration');
    expect(scriptManifest).toHaveProperty('icon');
    expect(scriptManifest).toHaveProperty('description');
    expect(scriptManifest).toHaveProperty('author');
    expect(scriptManifest).toHaveProperty('version');
    expect(scriptManifest).toHaveProperty('tags');
    expect(scriptManifest).toHaveProperty('repo', 'https://github.com/Alastor-git/firebot-tiltify');
});

test("onLoad logs the configured messages", () => {
    plugin.onLoad?.({
        parameters: { },
    } as Parameters<NonNullable<typeof plugin.onLoad>>[0]);

    expect(logger.info).toHaveBeenCalledWith("Tiltify: Loading Integration...");
    expect(logger.info).toHaveBeenCalledWith("Tiltify: Integration loaded");

    expect(logger.debug).not.toHaveBeenCalled();
    expect(logger.info).toHaveBeenCalledTimes(2);
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.error).not.toHaveBeenCalled();
});

test("onUnload logs the configured messages", () => {
    plugin.onUnload?.({
        parameters: { },
    } as Parameters<NonNullable<typeof plugin.onUnload>>[0]);

    expect(logger.info).toHaveBeenCalledWith("Tiltify: Unloading Integration...");
    expect(logger.info).toHaveBeenCalledWith("Tiltify: Stopping integration services.");
    expect(logger.debug).toHaveBeenCalledWith("Tiltify: Stopping polling for all Tiltify campaigns.");
    expect(logger.debug).toHaveBeenCalledWith("Tiltify: Disconnecting Tiltify.");
    expect(logger.info).toHaveBeenCalledWith("Tiltify: Integration services stopped.");
    expect(logger.info).toHaveBeenCalledWith("Tiltify: Integration unloaded");
    expect(logger.info).toHaveBeenCalledWith("Tiltify: Integration uninitialized.");

    expect(logger.debug).toHaveBeenCalledTimes(2);
    expect(logger.info).toHaveBeenCalledTimes(5);
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.error).not.toHaveBeenCalled();
});

test("plugin contains the integration object", () => {
    const integration = plugin.registers?.integrations?.[0] as {
        definition: IntegrationDefinition<TiltifySettings>,
        integration: TiltifyIntegration
    };

    expect(integration.integration.integrationId).toBe(TILTIFY_INTEGRATION_ID);
});
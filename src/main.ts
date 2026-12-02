import { Plugin } from "@crowbartools/firebot-types";

import { integrationDefinition } from "./tiltify-integration";
import { logger } from "./tiltify-logger";

import { tiltifyIntegration } from "./services";

import * as packageInfo from "../package.json";
import { TILTIFY_INTEGRATION_ID } from "./constants";
import { TiltifyEventSource } from "@events/tiltify-event-source";
import tiltifyVariables from "@/variables";
import tiltifyFilters from "@/filters";

type Params = {
};

const plugin: Plugin<Params> = {
    manifest: {
        name: "Tiltify Integration",
        description: packageInfo.description,
        icon: {
        type: "custom",
        url: "https://site-assets.tiltify.com/frontend-users/favicon.ico",
        backgroundColor: "#a106de",
        },
        author: packageInfo.author,
        version: packageInfo.version,
        minimumFirebotVersion: {major: 5, minor: 67},
        tags: [], 
        repo: "https://github.com/Alastor-git/firebot-tiltify",
    },
    registers: {
        eventSources: [TiltifyEventSource],
        variables: [...tiltifyVariables],
        filters: [...tiltifyFilters],
        integrations: [{
            definition: integrationDefinition,
            integration: tiltifyIntegration(TILTIFY_INTEGRATION_ID)
        }]
    },
    onLoad: (context) => {
        logger.info("Loading Integration...");

        logger.info("Integration loaded");
    },
    onUnload: (context) => {
        logger.info("Unloading Integration...");

        tiltifyIntegration().stop();

        logger.info("Integration unloaded");
    }
};

export default plugin;

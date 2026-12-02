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
        url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADIAAAAyCAMAAAAp4XiDAAAAOVBMVEVHcEwiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQiIyQYhrNOAAAAEnRSTlMA+vRJGs14A+tYbdqLvTEMrZ3NwaVxAAABTElEQVRIx+2WSZaFIAxFQ+illf0vtvR/UVCw0GnVG3q8EELIC8AmRq0zCkm6iKAyzlIGtZjgmG6FXJSQ1DwNiGu5EwLTkFDITJA0KLIxGtOwUH9OztMD8TUHIj2SGNlEWS1MuQ2tTqKMOueCrOH7nUEKtgSEZ17P9a26AFX4FlxB0KN21P41fvKqjyXAVCfLCn6Khhw5KoIxcCynfFV2gW0hzkwGXfwGR9zmXKs5RBNdcToEcodsIaoqg3DKZkvSxzLzcC6GpkLsIInT0GHKC4fT05utpkxeEN9FvpyhF2RKt0giGaFCexbkci1mFJnWLXmMddH9hjT0j/xphDxFCOBTBEE9RVTZ+sYQUzbYXbnVNH3EVW08a/4+/tBabmnjFHv21vbQxSyaloSWejqTnvO1jQ8V6RrfG3t9YeJvRoUXA8mbsefNcPVshPsBF0KC1Pm+xo8AAAAASUVORK5CYII=",
        backgroundColor: "#a106de",
        },
        author: packageInfo.author,
        version: packageInfo.version,
        minimumFirebotVersion: {major: 5, minor: 67},
        tags: [
            "donation",
            "donations",
            "alerts",
            "tiltify",
            "fundraising",
            "charity"
        ],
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

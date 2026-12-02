import firebot, { FirebotPluginApi } from "@crowbartools/firebot-types";

const firebotLogger = firebot.logger;
const prefix: string = "Tiltify: ";

export const logger: FirebotPluginApi["logger"] = {
    debug: (message: string, ...meta: unknown[]) => firebotLogger.debug(`${prefix}${message}`, ...meta),
    info : (message: string, ...meta: unknown[]) => firebotLogger.info( `${prefix}${message}`, ...meta),
    warn : (message: string, ...meta: unknown[]) => firebotLogger.warn( `${prefix}${message}`, ...meta),
    error: (message: string, ...meta: unknown[]) => firebotLogger.error(`${prefix}${message}`, ...meta)
};
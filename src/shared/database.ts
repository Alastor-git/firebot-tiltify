import { JsonDB, Config } from "node-json-db";
import { logger } from "@/tiltify-logger";
import { tiltifyIntegration } from "@/services";
import { unlink } from "fs/promises";

/**
 * Class to manage the Tiltify Database
 *
 * @export
 * @class TiltifyDatabase
 * @typedef {TiltifyDatabase}
 */
export class TiltifyDatabase {
    /**
     * internal storage for the database
     *
     * @private
     * @type {(JsonDB | null)}
     */
    private db: JsonDB | null = null;

    /**
     * Awaitable indicator to know when the database is loaded
     *
     * @public
     * @type {Promise<boolean>}
     */
    public loaded: Promise<boolean> = Promise.resolve(false);

    /**
     * Creates an instance of TiltifyDatabase.
     *
     * @constructor
     * @param {string} path
     * @throws {Error} if the database couldn't be loaded
     */
    constructor(path: string) {
        this.loaded = this.load(path).catch((error): Promise<never> => {
            throw error;
        });
    }

    /**
     * Loads the database to memory and initializes
     *
     * @async
     * @param {string} path
     * @returns {Promise<boolean>} Whether the database was loaded successfully
     * @throws {Error} if the database couldn't be loaded
     */
    async load(path: string): Promise<boolean> {
        logger.debug(`Loading Tiltify database at APPDATA${path.split("AppData")[1]}`);
        this.db = new JsonDB(new Config(path, true, false, "/"));
        // Merge Push an empty database to initialize the database if necessary
        try {
            await this.db.push(`/`, { tiltify: {} }, false);
        } catch {
            try {
                logger.warn(
                    "Tiltify database corrupted. Attempting to reset it"
                );
                await unlink(path);
                await this.db.push(`/`, { tiltify: {} }, false);
            } catch {
                logger.warn("Tiltify database could not be reset. ");
                logger.warn("Database not loaded.");
                this.db = null;
                throw Error("Database not loaded.");
            }
        }
        return true;
    }

    /**
     * Gets the value from a given path. 
     *
     * @async
     * @param {string} path
     * @returns {Promise<unknown>}
     * @throws {Error} if the database isn't initialized
     */
    async get(path: string): Promise<unknown> {
        if (this.db === null) {
            logger.warn(
                `Database not loaded. ${path} could not be retrieved. `
            );
            logger.debug("Disconnecting Tiltify.");
            tiltifyIntegration().disconnect();
            throw Error("Database not initialized");
        }
        // ensure the database loaded
        try {
            await this.loaded;
        } catch (err) {
            logger.warn(`Database failed to load. Data couldn't be retrieved`);
            throw err;
        }
        return await this.db.getData(path);
    }

    /**
     * Stores a value to a given path
     *
     * @param {string} path
     * @param {unknown} object
     * @throws {Error} if the database does not exist
     * @throws {DataError} if database can't be written
     */
    set(path: string, object: unknown): void {
        if (this.db === null) {
            logger.warn(
                `Database not loaded. ${path} could not be saved. `
            );
            logger.debug("Disconnecting Tiltify.");
            tiltifyIntegration().disconnect();
            throw Error("Database not initialized");
        }
        this.db.push(path, object);
    }

    /**
     * Deletes a given path
     *
     * @param {string} path
     * @throws {Error} if the database does not exist
     * @throws {DataError} if database can't be written
     */
    delete(path: string): void {
        if (this.db === null) {
            logger.warn(
                `Database not loaded. ${path} could not be deleted. `
            );
            logger.debug("Disconnecting Tiltify.");
            tiltifyIntegration().disconnect();
            throw Error("Database not initialized");
        }
        this.db.delete(path);
    }
}

import firebot from "@crowbartools/firebot-types";
import { TiltifyDatabase } from "@/shared/database";
import { isExistingFile, readFileJSON, writeFileContent } from "@tests/helpers/tempDb";
import { testDatabaseEmpty } from "@tests/helpers/testData";
import path from "node:path";

const logger = firebot.logger;

test("Load a database - Does not exist", async () => {
    const database: TiltifyDatabase = new TiltifyDatabase(path.join(firebot.storage.path, 'tiltify.db'));

    await expect(database.loaded).resolves.toBe(true);
    expect(isExistingFile(firebot.storage.path,'tiltify.db')).toBe(true);
    expect(readFileJSON(firebot.storage.path,'tiltify.db')).toMatchObject(testDatabaseEmpty);
});

test("Load a database - File Corrupted", async () => {
    writeFileContent(firebot.storage.path,'tiltify.db', 'corrupted data');

    const database: TiltifyDatabase = new TiltifyDatabase(path.join(firebot.storage.path, 'tiltify.db'));

    await expect(database.loaded).resolves.toBe(true);
    expect(isExistingFile(firebot.storage.path,'tiltify.db')).toBe(true);
    expect(readFileJSON(firebot.storage.path,'tiltify.db')).toMatchObject(testDatabaseEmpty);
    expect(logger.warn).toHaveBeenCalledWith("Tiltify: Tiltify database corrupted. Attempting to reset it");
});
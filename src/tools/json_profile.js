import fs from 'fs';
import path from 'path';
import os from 'os';
import { ExportCvJsonInputSchema, ImportCvJsonInputSchema } from '../schema.js';
import { sanitizeData, assertPayloadSize } from '../sanitize.js';

const PROFILE_DIR = path.join(os.homedir(), '.cvmaker-profiles');

/** Only allow *.cv.json under homedir/tmpdir after symlink resolution. */
export function assertSafeProfilePath(filePath) {
    const resolved = path.resolve(filePath);
    if (!resolved.endsWith('.cv.json')) {
        throw new Error('Import path must end with .cv.json');
    }
    let real;
    try {
        real = fs.realpathSync(resolved);
    } catch {
        throw new Error(`File not found: ${resolved}`);
    }
    if (!real.endsWith('.cv.json')) {
        throw new Error('Import path must end with .cv.json');
    }
    const home = fs.realpathSync(os.homedir()) + path.sep;
    const tmp = fs.realpathSync(os.tmpdir()) + path.sep;
    if (!real.startsWith(home) && !real.startsWith(tmp)) {
        throw new Error('Import path must be under home or temp directory');
    }
    return real;
}

export function registerJsonProfileTools(server) {
    // EXPORT CV
    server.tool(
        'export_cv_json',
        `Save a generated CV to a local JSON file. This acts as a 'profile' you can reload later.`,
        ExportCvJsonInputSchema.shape,
        async ({ cv, output_filename }) => {
            try {
                assertPayloadSize(cv);
                const sanitizedCv = sanitizeData(cv);
                const nameSlug = (output_filename || sanitizedCv.personal.fullName || 'cv')
                    .replace(/[^a-z0-9_\-]/gi, '_')
                    .slice(0, 100);

                if (!fs.existsSync(PROFILE_DIR)) {
                    fs.mkdirSync(PROFILE_DIR, { recursive: true });
                }

                const filepath = path.join(PROFILE_DIR, `${nameSlug}.cv.json`);
                fs.writeFileSync(filepath, JSON.stringify(sanitizedCv, null, 2), 'utf-8');

                return {
                    content: [
                        { type: 'text', text: `✅ CV Profile saved successfully!\n📄 Location: ${filepath}\nUse import_cv_json to load this profile later.` }
                    ]
                };
            } catch (err) {
                return { isError: true, content: [{ type: 'text', text: `Failed to export CV JSON: ${err.message}` }] };
            }
        }
    );

    // IMPORT CV
    server.tool(
        'import_cv_json',
        `Load a previously saved CV JSON profile from your hard drive structure into the context.`,
        ImportCvJsonInputSchema.shape,
        async ({ file_path }) => {
            try {
                const resolved = assertSafeProfilePath(file_path);
                const data = fs.readFileSync(resolved, 'utf-8');
                const parsed = JSON.parse(data);
                assertPayloadSize(parsed);
                const sanitized = sanitizeData(parsed);

                return {
                    content: [
                        { type: 'text', text: `✅ CV Profile loaded successfully:\n\n${JSON.stringify(sanitized, null, 2)}` }
                    ]
                };
            } catch (err) {
                return { isError: true, content: [{ type: 'text', text: `Failed to import CV JSON: ${err.message}` }] };
            }
        }
    );
}

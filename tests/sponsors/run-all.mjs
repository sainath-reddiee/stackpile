/**
 * Entry point so `node --test tests/sponsors` (directory form) loads the
 * whole suite on Node versions that resolve a directory via package.json
 * "main" instead of globbing it. The glob form
 *   node --test "tests/sponsors/*.test.mjs"
 * runs the same files directly and does not double-run this file.
 */
import "./core-contract.test.mjs";
import "./validation.test.mjs";
import "./dates.test.mjs";
import "./webhook.test.mjs";
import "./lifecycle.test.mjs";
import "./frontend-static.test.mjs";
import "./edge-matrix.test.mjs";
import "./inventory.test.mjs";

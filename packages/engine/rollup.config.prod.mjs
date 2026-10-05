import fs from "fs-extra";
import { resolve } from "node:path";
import devConfig from "./rollup.config.dev.mjs";

fs.removeSync(resolve("dist"));

export default devConfig;

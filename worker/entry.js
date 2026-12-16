import canonicals from "../src/generated/markdown-canonicals.json";
import { createWorker } from "./index.js";

export default createWorker(canonicals);

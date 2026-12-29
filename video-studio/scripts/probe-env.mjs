import { checkEnvironment } from '../services/media-service.mjs';

const env = await checkEnvironment();
console.log(JSON.stringify(env, null, 2));

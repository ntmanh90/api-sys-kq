import { createApp } from './app/createApp';
import { loadEnv } from './app/env';
import { docsRoutes } from './routes/docs.routes';
import { router } from './routes/router';

loadEnv();

const app = createApp();

app.route('/', docsRoutes);
app.route('/v1', router);

export default app;

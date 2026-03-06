import { Hono } from 'hono';
import { swaggerUI } from '@hono/swagger-ui';
import { openApiYamlDocument } from './openapi.document';

export const docsRoutes = new Hono();

docsRoutes.get('/docs/openapi.yaml', (c) => {
  return c.text(openApiYamlDocument, 200, {
    'Content-Type': 'application/yaml; charset=utf-8',
  });
});

docsRoutes.get('/docs', swaggerUI({ url: '/docs/openapi.yaml' }));

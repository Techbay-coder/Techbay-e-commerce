import { Router } from 'express';
import { dirname, join } from 'node:path';
import { openapi } from './openapi';

const swagger = Router();
const assets = dirname(require.resolve('swagger-ui-dist'));

swagger.get('/openapi.json', (_req, res) => res.json(openapi));

for (const asset of ['swagger-ui.css', 'swagger-ui-bundle.js']) {
  swagger.get(`/docs/${asset}`, (_req, res) => res.sendFile(join(assets, asset)));
}

swagger.get('/docs', (_req, res) => res.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Techbay API</title>
    <link rel="stylesheet" href="/docs/swagger-ui.css">
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui', validatorUrl: null });
    </script>
  </body>
</html>`));

export default swagger;

import type { OpenAPIObject } from '@nestjs/swagger';
import { createPostmanCollection } from './postman-collection.js';

const responses = { '200': { description: 'OK' } };
const bearer = { bearer: [] };

function exportCollection(document: OpenAPIObject) {
  return createPostmanCollection(document);
}

const document = {
  openapi: '3.0.0',
  info: { title: 'Pulih API', version: 'v1' },
  components: {
    securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } },
    schemas: {
      UpdateDto: {
        type: 'object',
        required: ['revision'],
        properties: { revision: { type: 'integer', example: 123456 } },
      },
    },
  },
  paths: {
    '/api/v1/files/{id}': {
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      patch: {
        tags: ['files'],
        parameters: [
          { in: 'header', name: 'Idempotency-Key', required: true },
          { in: 'query', name: 'mode', required: false },
        ],
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateDto' } } } },
        security: [bearer],
        responses,
      },
    },
    '/api/v1/files': {
      post: {
        tags: ['files'],
        requestBody: { content: { 'multipart/form-data': { schema: {
          type: 'object', required: ['file'],
          properties: { file: { type: 'string', format: 'binary' } },
        } } } },
        security: [bearer],
        responses,
      },
    },
    '/api/v1/reports/{id}': {
      get: {
        tags: ['reports'],
        security: [bearer, {}],
        parameters: [{ in: 'header', name: 'X-Report-Token', required: false }],
        responses,
      },
    },
    '/api/v1/health': {
      get: { tags: ['health'], responses },
    },
  },
} satisfies OpenAPIObject;

describe('Postman export', () => {
  it('groups routes by tag and includes the headers, URL parameters and request body from OpenAPI', () => {
    const collection = exportCollection(document);
    expect(collection.item.map(({ name }) => name)).toEqual(['files', 'health', 'reports']);
    const { request } = collection.item[0].item[1];
    expect(request.header).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: 'Authorization', value: 'Bearer {{accessToken}}' }),
      expect.objectContaining({ key: 'Idempotency-Key', value: '{{$guid}}' }),
    ]));
    expect(request.url).toMatchObject({
      raw: '{{baseUrl}}/files/:id',
      path: ['files', ':id'],
      variable: [{ key: 'id', value: '' }],
      query: [{ key: 'mode', value: '', disabled: true }],
    });
    expect(request.body).toMatchObject({ mode: 'raw', raw: '{\n  "revision": null\n}' });
  });

  it('keeps health public and lets guests use the tracking header without sending an empty token', () => {
    const collection = exportCollection(document);
    expect(collection.item[1].item[0].request.header).toEqual([]);
    expect(collection.item[2].item[0].request.header).toEqual([
      expect.objectContaining({ key: 'Authorization', disabled: true }),
      expect.objectContaining({ key: 'X-Report-Token', value: '', disabled: true }),
    ]);
    expect(collection.variable).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: 'baseUrl', value: 'http://localhost:3001/api/v1' }),
      expect.objectContaining({ key: 'accessToken', value: '' }),
    ]));
  });

  it('leaves multipart files for the caller to select', () => {
    const { request } = exportCollection(document).item[0].item[0];
    expect(request.body).toEqual({
      mode: 'formdata',
      formdata: [{ key: 'file', type: 'file', src: null }],
    });
  });
});

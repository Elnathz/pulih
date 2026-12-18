import type { OpenAPIObject } from '@nestjs/swagger';
import { API_PREFIX } from '../app.setup.js';

const basePath = `/${API_PREFIX}`;
const methods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace'] as const;

type Path = OpenAPIObject['paths'][string];
type Operation = NonNullable<Path['get']>;
type Parameter = NonNullable<Operation['parameters']>[number];
type Schema = NonNullable<NonNullable<OpenAPIObject['components']>['schemas']>[string];

function resolveSchema(document: OpenAPIObject, schema: Schema | undefined) {
  if (schema && '$ref' in schema) {
    const name = schema.$ref.split('/').at(-1);
    const component = name ? document.components?.schemas?.[name] : undefined;
    return component && !('$ref' in component) ? component : undefined;
  }
  return schema;
}

function requestBody(document: OpenAPIObject, operation: Operation) {
  const body = operation.requestBody;
  if (!body || '$ref' in body) return undefined;

  const json = body.content['application/json'];
  if (json) {
    const schema = resolveSchema(document, json.schema);
    // Copy field names, not DTO examples or defaults, so the caller supplies every value.
    const fields = Object.fromEntries((schema?.required ?? []).map((name) => [name, null]));
    return {
      mode: 'raw',
      raw: JSON.stringify(fields, null, 2),
      options: { raw: { language: 'json' } },
    };
  }

  const multipart = body.content['multipart/form-data'];
  if (multipart) {
    const schema = resolveSchema(document, multipart.schema);
    const formdata = Object.entries(schema?.properties ?? {}).map(([key, property]) =>
      resolveSchema(document, property)?.format === 'binary'
        ? { key, type: 'file', src: null }
        : { key, type: 'text', value: '', disabled: !schema?.required?.includes(key) },
    );
    return { mode: 'formdata', formdata };
  }

  return undefined;
}

function parameterFields(parameters: Parameter[], location: 'header' | 'query') {
  return parameters.flatMap((parameter) => {
    if ('$ref' in parameter || parameter.in !== location) return [];
    return [{
      key: parameter.name,
      value: parameter.name.toLowerCase() === 'idempotency-key' && location === 'header' ? '{{$guid}}' : '',
      description: parameter.description,
      disabled: !parameter.required,
    }];
  });
}

function createRequest(
  document: OpenAPIObject,
  method: typeof methods[number],
  route: string,
  path: Path,
  operation: Operation,
) {
  const relativePath = route.slice(basePath.length);
  const pathVariables = [...relativePath.matchAll(/\{([^}]+)\}/g)]
    .map(([, key]) => ({ key, value: '' }));
  const urlPath = relativePath.replace(/\{([^}]+)\}/g, ':$1');
  const parameters = [...(path.parameters ?? []), ...(operation.parameters ?? [])];
  const query = parameterFields(parameters, 'query');
  const requiredQuery = new URLSearchParams(
    query.filter(({ disabled }) => !disabled).map(({ key, value }) => [key, value]),
  ).toString();
  const header = parameterFields(parameters, 'header');

  const security = operation.security ?? document.security ?? [];
  const hasBearer = security.some((requirement) =>
    Object.keys(requirement).some((name) => {
      const scheme = document.components?.securitySchemes?.[name];
      return scheme && !('$ref' in scheme) && scheme.type === 'http' && scheme.scheme?.toLowerCase() === 'bearer';
    }),
  );
  if (hasBearer) {
    header.unshift({
      key: 'Authorization',
      value: 'Bearer {{accessToken}}',
      description: 'Gunakan access token dari sesi Supabase pada lingkungan yang sama.',
      disabled: security.some((requirement) => Object.keys(requirement).length === 0),
    });
  }

  return {
    method: method.toUpperCase(),
    description: operation.description,
    header,
    url: {
      raw: `{{baseUrl}}${urlPath}${requiredQuery ? `?${requiredQuery}` : ''}`,
      host: ['{{baseUrl}}'],
      path: urlPath.split('/').filter(Boolean),
      query,
      variable: pathVariables,
    },
    body: requestBody(document, operation),
  };
}

export function createPostmanCollection(document: OpenAPIObject) {
  const groups = new Map<string, { name: string; request: ReturnType<typeof createRequest> }[]>();

  for (const route of Object.keys(document.paths).sort()) {
    if (!route.startsWith(`${basePath}/`)) {
      throw new Error(`Unexpected OpenAPI route outside ${basePath}: ${route}`);
    }
    const path = document.paths[route];
    for (const method of methods) {
      const operation = path[method];
      if (!operation) continue;
      const tag = operation.tags?.[0] ?? 'other';
      const requests = groups.get(tag) ?? [];
      const request = createRequest(document, method, route, path, operation);
      requests.push({ name: operation.summary || `${request.method} ${route}`, request });
      groups.set(tag, requests);
    }
  }

  return {
    info: {
      name: document.info.title,
      description: 'Dihasilkan dari OpenAPI Pulih. Isi parameter, ganti nilai null pada JSON, dan pilih berkas uji sebelum mengirim permintaan.',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    variable: [
      {
        key: 'baseUrl',
        value: `http://localhost:3001${basePath}`,
        description: `Lokal secara bawaan. Staging: https://api-dev.mulaipulih.my.id${basePath}. Produksi: https://api.mulaipulih.my.id${basePath}.`,
      },
      {
        key: 'accessToken',
        value: '',
        description: 'Atur di lingkungan Postman pribadi. Gunakan token Supabase dari lingkungan yang sama.',
      },
    ],
    item: [...groups.keys()].sort().map((name) => ({ name, item: groups.get(name)! })),
  };
}

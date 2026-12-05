// Generated TypeScript/Zod types from contracts.
// Auto-generated scaffolding for mw-blueprint contracts (OpenAPI 3.1, AsyncAPI 3, JSON Schema).
// Do not edit by hand; regenerate via `npm run contracts:generate`.

import { z } from "zod";

/* ============================================================================
 * OpenAPI 3.1 Contracts (HTTP APIs)
 * ========================================================================== */

export interface OpenAPI31Info {
  title: string;
  version: string;
  description?: string;
  termsOfService?: string;
  contact?: OpenAPI31Contact;
  license?: OpenAPI31License;
}

export interface OpenAPI31Contact {
  name?: string;
  url?: string;
  email?: string;
}

export interface OpenAPI31License {
  name: string;
  url?: string;
}

export interface OpenAPI31Server {
  url: string;
  description?: string;
  variables?: Record<string, OpenAPI31ServerVariable>;
}

export interface OpenAPI31ServerVariable {
  enum?: string[];
  default: string;
  description?: string;
}

export interface OpenAPI31PathItem {
  $ref?: string;
  summary?: string;
  description?: string;
  get?: OpenAPI31Operation;
  put?: OpenAPI31Operation;
  post?: OpenAPI31Operation;
  delete?: OpenAPI31Operation;
  options?: OpenAPI31Operation;
  head?: OpenAPI31Operation;
  patch?: OpenAPI31Operation;
  trace?: OpenAPI31Operation;
  servers?: OpenAPI31Server[];
  parameters?: OpenAPI31Parameter[];
}

export interface OpenAPI31Operation {
  tags?: string[];
  summary?: string;
  description?: string;
  externalDocs?: OpenAPI31ExternalDocumentation;
  operationId: string;
  parameters?: OpenAPI31Parameter[];
  requestBody?: OpenAPI31RequestBody;
  responses: Record<string, OpenAPI31Response | OpenAPI31ResponseReference>;
  callbacks?: Record<string, OpenAPI31Callback>;
  deprecated?: boolean;
  security?: OpenAPI31SecurityRequirement[];
  servers?: OpenAPI31Server[];
}

export interface OpenAPI31Parameter {
  name: string;
  in: "query" | "header" | "path" | "cookie";
  description?: string;
  required?: boolean;
  deprecated?: boolean;
  schema?: OpenAPI31Schema;
  example?: unknown;
  examples?: Record<string, OpenAPI31Example>;
}

export interface OpenAPI31RequestBody {
  description?: string;
  content: Record<string, OpenAPI31MediaType>;
  required?: boolean;
}

export interface OpenAPI31Response {
  description: string;
  headers?: Record<string, OpenAPI31Header>;
  content?: Record<string, OpenAPI31MediaType>;
  links?: Record<string, OpenAPI31Link>;
}

export interface OpenAPI31ResponseReference {
  $ref: string;
}

export interface OpenAPI31MediaType {
  schema?: OpenAPI31Schema;
  example?: unknown;
  examples?: Record<string, OpenAPI31Example>;
  encoding?: Record<string, OpenAPI31Encoding>;
}

export interface OpenAPI31Header {
  description?: string;
  required?: boolean;
  deprecated?: boolean;
  schema?: OpenAPI31Schema;
}

export interface OpenAPI31Link {
  operationRef?: string;
  operationId?: string;
  parameters?: Record<string, unknown>;
  requestBody?: unknown;
  header?: Record<string, unknown>;
}

export interface OpenAPI31Callback {
  [expression: string]: OpenAPI31PathItem;
}

export interface OpenAPI31ExternalDocumentation {
  description?: string;
  url: string;
}

export interface OpenAPI31Example {
  summary?: string;
  description?: string;
  value?: unknown;
  externalValue?: string;
}

export interface OpenAPI31Encoding {
  contentType?: string;
  headers?: Record<string, OpenAPI31Header>;
  style?: string;
  explode?: boolean;
  allowReserved?: boolean;
}

export interface OpenAPI31SecurityRequirement {
  [name: string]: string[];
}

export type OpenAPI31SchemaType =
  | "string"
  | "number"
  | "integer"
  | "boolean"
  | "object"
  | "array"
  | "null";

export interface OpenAPI31SchemaBase {
  type?: OpenAPI31SchemaType | OpenAPI31SchemaType[];
  title?: string;
  description?: string;
  default?: unknown;
  examples?: unknown[];
  deprecated?: boolean;
  readOnly?: boolean;
  writeOnly?: boolean;
  nullable?: boolean;
}

export interface OpenAPI31SchemaString extends OpenAPI31SchemaBase {
  type: "string";
  format?: string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  enum?: string[];
}

export interface OpenAPI31SchemaNumber extends OpenAPI31SchemaBase {
  type: "number" | "integer";
  format?: string;
  minimum?: number;
  maximum?: number;
  enum?: number[];
}

export interface OpenAPI31SchemaBoolean extends OpenAPI31SchemaBase {
  type: "boolean";
}

export interface OpenAPI31SchemaObject extends OpenAPI31SchemaBase {
  type: "object";
  properties?: Record<string, OpenAPI31Schema>;
  required?: string[];
  additionalProperties?: boolean | OpenAPI31Schema;
}

export interface OpenAPI31SchemaArray extends OpenAPI31SchemaBase {
  type: "array";
  items: OpenAPI31Schema;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
}

export type OpenAPI31Schema =
  | OpenAPI31SchemaBase
  | OpenAPI31SchemaString
  | OpenAPI31SchemaNumber
  | OpenAPI31SchemaBoolean
  | OpenAPI31SchemaObject
  | OpenAPI31SchemaArray;

export interface OpenAPI31Document {
  openapi: string;
  info: OpenAPI31Info;
  jsonSchemaDialect?: string;
  servers?: OpenAPI31Server[];
  paths: Record<string, OpenAPI31PathItem>;
  webhooks?: Record<string, OpenAPI31PathItem>;
  components?: OpenAPI31Components;
  security?: OpenAPI31SecurityRequirement[];
  tags?: OpenAPI31Tag[];
  externalDocs?: OpenAPI31ExternalDocumentation;
}

export interface OpenAPI31Components {
  schemas?: Record<string, OpenAPI31Schema>;
  responses?: Record<string, OpenAPI31Response | OpenAPI31ResponseReference>;
  parameters?: Record<string, OpenAPI31Parameter>;
  requestBodies?: Record<string, OpenAPI31RequestBody>;
  headers?: Record<string, OpenAPI31Header>;
  securitySchemes?: Record<string, OpenAPI31SecurityScheme>;
  callbacks?: Record<string, OpenAPI31Callback>;
  pathItems?: Record<string, OpenAPI31PathItem>;
}

export interface OpenAPI31SecurityScheme {
  type: "apiKey" | "http" | "oauth2" | "openIdConnect";
  name?: string;
  in?: "query" | "header" | "cookie";
  scheme?: string;
  bearerFormat?: string;
  flows?: OpenAPI31OAuthFlows;
  openIdConnectUrl?: string;
}

export interface OpenAPI31OAuthFlows {
  implicit?: OpenAPI31OAuthFlow;
  password?: OpenAPI31OAuthFlow;
  clientCredentials?: OpenAPI31OAuthFlow;
  authorizationCode?: OpenAPI31OAuthFlow;
}

export interface OpenAPI31OAuthFlow {
  authorizationUrl?: string;
  tokenUrl?: string;
  refreshUrl?: string;
  scopes: Record<string, string>;
}

export interface OpenAPI31Tag {
  name: string;
  description?: string;
  externalDocs?: OpenAPI31ExternalDocumentation;
}

/* ============================================================================
 * AsyncAPI 3 Contracts (Messaging / Streaming APIs)
 * ========================================================================== */

export interface AsyncAPI3Document {
  asyncapi: string;
  id?: string;
  info: AsyncAPI3Info;
  servers: Record<string, AsyncAPI3Server>;
  defaultContentType?: string;
  channels: Record<string, AsyncAPI3Channel>;
  components?: AsyncAPI3Components;
  tags?: AsyncAPI3Tag[];
  externalDocs?: AsyncAPI3ExternalDocumentation;
}

export interface AsyncAPI3Info {
  title: string;
  version: string;
  description?: string;
  contact?: AsyncAPI3Contact;
  license?: AsyncAPI3License;
}

export interface AsyncAPI3Contact {
  name?: string;
  url?: string;
  email?: string;
}

export interface AsyncAPI3License {
  name: string;
  url?: string;
}

export interface AsyncAPI3Server {
  url: string;
  protocol: string;
  protocolVersion?: string;
  description?: string;
  variables?: Record<string, AsyncAPI3ServerVariable>;
  security?: AsyncAPI3SecurityScheme[];
}

export interface AsyncAPI3ServerVariable {
  enum?: string[];
  default: string;
  description?: string;
}

export interface AsyncAPI3Channel {
  publish?: AsyncAPI3Operation;
  subscribe?: AsyncAPI3Operation;
  parameters?: Record<string, AsyncAPI3Parameter>;
}

export interface AsyncAPI3Operation {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: AsyncAPI3Tag[];
  externalDocs?: AsyncAPI3ExternalDocumentation;
  bindings?: Record<string, unknown>;
  traits?: AsyncAPI3Trait[];
  message?: AsyncAPI3Message | AsyncAPI3MessageReference;
}

export interface AsyncAPI3Trait {
  $ref?: string;
  [key: string]: unknown;
}

export interface AsyncAPI3Message {
  messageId?: string;
  name?: string;
  title?: string;
  summary?: string;
  description?: string;
  contentType?: string;
  headers?: AsyncAPI3MessageHeader;
  payload?: unknown;
  correlationId?: AsyncAPI3CorrelationId;
  schemaFormat?: string;
  examples?: AsyncAPI3Example[];
  tags?: AsyncAPI3Tag[];
  externalDocs?: AsyncAPI3ExternalDocumentation;
  bindings?: Record<string, unknown>;
}

export interface AsyncAPI3MessageReference {
  $ref: string;
}

export interface AsyncAPI3MessageHeader {
  schemaFormat?: string;
  [key: string]: unknown;
}

export interface AsyncAPI3CorrelationId {
  location?: string;
}

export interface AsyncAPI3Example {
  name?: string;
  summary?: string;
  payload?: unknown;
  headers?: Record<string, unknown>;
}

export interface AsyncAPI3Components {
  schemas?: Record<string, AsyncAPI3Schema>;
  messages?: Record<string, AsyncAPI3Message | AsyncAPI3MessageReference>;
  securitySchemes?: Record<string, AsyncAPI3SecurityScheme>;
  parameters?: Record<string, AsyncAPI3Parameter>;
  operationTraits?: Record<string, AsyncAPI3Trait>;
  messageTraits?: Record<string, AsyncAPI3Trait>;
  serverBindings?: Record<string, unknown>;
  channelBindings?: Record<string, unknown>;
  operationBindings?: Record<string, unknown>;
  messageBindings?: Record<string, unknown>;
}

export interface AsyncAPI3Parameter {
  $ref?: string;
  description?: string;
  schema?: AsyncAPI3Schema;
  example?: unknown;
  examples?: Record<string, AsyncAPI3Example>;
}

export interface AsyncAPI3SecurityScheme {
  type: "userPassword" | "apiKey" | "X509" | "symmetricEncryption" | "asymmetricEncryption" | "httpApiKey" | "http";
  description?: string;
  [key: string]: unknown;
}

export interface AsyncAPI3Tag {
  name: string;
  description?: string;
  externalDocs?: AsyncAPI3ExternalDocumentation;
}

export interface AsyncAPI3Schema {
  type?: string;
  format?: string;
  title?: string;
  description?: string;
  default?: unknown;
  examples?: unknown[];
  enum?: unknown[];
  [key: string]: unknown;
}

export interface AsyncAPI3ExternalDocumentation {
  description?: string;
  url: string;
}

/* ============================================================================
 * JSON Schema Contracts (Reusable validation schemas)
 * ========================================================================== */

export interface JSONSchema {
  $schema?: string;
  $id?: string;
  $vocabulary?: Record<string, boolean>;
  $defs?: Record<string, JSONSchema>;
  type?: string | string[];
  title?: string;
  description?: string;
  default?: unknown;
  examples?: unknown[];
  const?: unknown;
  enum?: unknown[];
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number | boolean;
  exclusiveMaximum?: number | boolean;
  multipleOf?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  minProperties?: number;
  maxProperties?: number;
  required?: string[];
  properties?: Record<string, JSONSchema>;
  additionalProperties?: boolean | JSONSchema;
  items?: JSONSchema | JSONSchema[];
  contains?: JSONSchema;
  propertyNames?: JSONSchema;
  if?: JSONSchema;
  then?: JSONSchema;
  else?: JSONSchema;
  allOf?: JSONSchema[];
  anyOf?: JSONSchema[];
  oneOf?: JSONSchema[];
  not?: JSONSchema;
}

/* ============================================================================
 * Generated Zod schemas for runtime validation
 * ========================================================================== */

export const OpenAPI31SchemaString = z.object({
  type: z.literal("string"),
  title: z.string().optional(),
  description: z.string().optional(),
  format: z.string().optional(),
  minLength: z.number().optional(),
  maxLength: z.number().optional(),
  pattern: z.string().optional(),
  enum: z.array(z.string()).optional(),
});

export const OpenAPI31SchemaNumber = z.object({
  type: z.union([z.literal("number"), z.literal("integer")]),
  title: z.string().optional(),
  description: z.string().optional(),
  format: z.string().optional(),
  minimum: z.number().optional(),
  maximum: z.number().optional(),
  enum: z.array(z.number()).optional(),
});

export const OpenAPI31SchemaObject: z.ZodTypeAny = z.object({
  type: z.literal("object"),
  title: z.string().optional(),
  description: z.string().optional(),
  properties: z.record(z.lazy((): z.ZodTypeAny => OpenAPI31SchemaObject)).optional(),
  required: z.array(z.string()).optional(),
  additionalProperties: z.union([z.boolean(), z.lazy((): z.ZodTypeAny => OpenAPI31SchemaObject)]).optional(),
});

export const OpenAPI31SchemaArray = z.object({
  type: z.literal("array"),
  title: z.string().optional(),
  description: z.string().optional(),
  items: z.lazy((): z.ZodTypeAny => OpenAPI31SchemaObject),
  minItems: z.number().optional(),
  maxItems: z.number().optional(),
  uniqueItems: z.boolean().optional(),
});

export const OpenAPI31Schema = z.union([
  OpenAPI31SchemaString,
  OpenAPI31SchemaNumber,
  OpenAPI31SchemaObject,
  OpenAPI31SchemaArray,
]);

export const OpenAPI31Document = z.object({
  openapi: z.string(),
  info: z.object({
    title: z.string(),
    version: z.string(),
    description: z.string().optional(),
  }),
  paths: z.record(
    z.object({
      get: z.record(z.string(), z.unknown()).optional(),
      post: z.record(z.string(), z.unknown()).optional(),
      put: z.record(z.string(), z.unknown()).optional(),
      delete: z.record(z.string(), z.unknown()).optional(),
      patch: z.record(z.string(), z.unknown()).optional(),
    })
  ),
});

export const JSONSchema: z.ZodTypeAny = z.object({
  $schema: z.string().optional(),
  $id: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  type: z.union([z.string(), z.array(z.string())]).optional(),
  properties: z.record(z.lazy((): z.ZodTypeAny => JSONSchema)).optional(),
  required: z.array(z.string()).optional(),
  additionalProperties: z.union([z.boolean(), z.lazy((): z.ZodTypeAny => JSONSchema)]).optional(),
});

/* ============================================================================
 * Exported type helpers and generated contract registry
 * ========================================================================== */

export type GeneratedOpenAPIDocument = OpenAPI31Document;
export type GeneratedAsyncAPIDocument = AsyncAPI3Document;
export type GeneratedJSONSchema = JSONSchema;

export interface GeneratedContractRegistry {
  openapi: GeneratedOpenAPIDocument[];
  asyncapi: GeneratedAsyncAPIDocument[];
  jsonSchema: GeneratedJSONSchema[];
}

export const generatedContractRegistry: GeneratedContractRegistry = {
  openapi: [],
  asyncapi: [],
  jsonSchema: [],
};

export function registerOpenAPIDocument(doc: GeneratedOpenAPIDocument): void {
  generatedContractRegistry.openapi.push(doc);
}

export function registerAsyncAPIDocument(doc: GeneratedAsyncAPIDocument): void {
  generatedContractRegistry.asyncapi.push(doc);
}

export function registerJSONSchema(schema: GeneratedJSONSchema): void {
  generatedContractRegistry.jsonSchema.push(schema);
}

/* ============================================================================
 * Re-exported Zod for consumers
 * ========================================================================== */

export { z };

import type { NestApplicationOptions } from '@nestjs/common';

export const API_PREFIX = 'api';
export const API_VERSION = '1';
export const API_ROOT = `/${API_PREFIX}/v${API_VERSION}`;
export const CACHE_CONTROL_HEADER = 'Cache-Control';
export const NO_STORE = 'no-store';

export const APP_OPTIONS = { bodyParser: false } satisfies NestApplicationOptions;

export const API_TITLE = 'Mini OTOQI API';
export const DOCS_PATH = `${API_PREFIX}/docs`;
export const DOCS_JSON_PATH = `${DOCS_PATH}-json`;

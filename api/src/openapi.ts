import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_TITLE, API_VERSION, DOCS_JSON_PATH, DOCS_PATH } from './app.constants.js';
import { REFRESH_COOKIE } from './modules/auth/auth.constants.js';

export function setupOpenApi(app: NestExpressApplication): void {
  const config = new DocumentBuilder()
    .setTitle(API_TITLE)
    .setDescription("OTOQI's transport list, behind an authenticated API.")
    .setVersion(API_VERSION)
    .addBearerAuth()
    .addCookieAuth(REFRESH_COOKIE.name)
    .build();
  SwaggerModule.setup(DOCS_PATH, app, () => SwaggerModule.createDocument(app, config), {
    jsonDocumentUrl: DOCS_JSON_PATH,
    raw: ['json'],
  });
}

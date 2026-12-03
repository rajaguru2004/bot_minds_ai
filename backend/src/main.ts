/**
 * API entry point. Loads backend/.env, serves every route under /api on
 * port 4000 and allows the web app (port 3001) to call it from the browser.
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

try {
  process.loadEnvFile(); // Node's built-in .env loader
} catch {
  // No .env file: rely on real environment variables.
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3001' });
  await app.listen(process.env.PORT ?? 4000);
}
void bootstrap();

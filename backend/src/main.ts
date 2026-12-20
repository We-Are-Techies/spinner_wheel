import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe());
  app.enableCors();
  app.enableShutdownHooks();
  const port = process.env.PORT ?? 3000;
  await app.listen(port, '0.0.0.0');
}

bootstrap().catch((error: unknown) => {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === 'EADDRINUSE') {
    const port = process.env.PORT ?? 3000;
    console.error(
      `Port ${port} is already in use: another backend instance is already running. ` +
        'Stop that instance first, or start this one with a free PORT value.',
    );
  } else {
    console.error('Failed to start the application.', error);
  }
  process.exit(1);
});

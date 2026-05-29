import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/transform.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: ['http://localhost:9002', 'http://localhost:3000'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  });
  app.useGlobalInterceptors(new TransformInterceptor());
  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`OrderFlow backend running on http://localhost:${port}`);
}
bootstrap();
